import { Chess } from 'chess.js';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/User';
import { Game } from '../models/Game';
import { GameMove } from '../models/GameMove';
import { MatchHistory } from '../models/Achievement';
import { Transaction } from '../models/Transaction';
import { calculateCoinReward, calculateEloChange, getRankTitle } from '../chess/elo';
import { checkAndAwardAchievements } from '../services/achievementService';

interface RoomPlayer {
  socketId: string;
  userId: string;
  username: string;
  elo: number;
  avatar: string;
  isGuest: boolean;
  connected: boolean;
  disconnectTimer?: NodeJS.Timeout;
}

interface OnlineRoom {
  roomCode: string;
  chess: Chess;
  white?: RoomPlayer;
  black?: RoomPlayer;
  timeControl: { minutes: number; increment: number };
  whiteTimeMs: number;
  blackTimeMs: number;
  lastMoveAt: number;
  status: 'waiting' | 'active' | 'completed';
  moves: string[];
  drawOfferBy?: 'w' | 'b';
  rematchBy: Set<'w' | 'b'>;
  dbGameId?: string;
  clockInterval?: NodeJS.Timeout;
}

const rooms = new Map<string, OnlineRoom>();
const matchmakingQueues = new Map<string, RoomPlayer[]>();
const socketToRoom = new Map<string, string>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? generateRoomCode() : code;
}

function sanitizeRoomState(room: OnlineRoom) {
  return {
    roomCode: room.roomCode,
    fen: room.chess.fen(),
    turn: room.chess.turn(),
    moves: room.moves,
    status: room.status,
    timeControl: room.timeControl,
    whiteTimeMs: Math.max(0, Math.round(room.whiteTimeMs)),
    blackTimeMs: Math.max(0, Math.round(room.blackTimeMs)),
    inCheck: room.chess.isCheck(),
    drawOfferBy: room.drawOfferBy || null,
    white: room.white
      ? {
          userId: room.white.userId,
          username: room.white.username,
          elo: room.white.elo,
          avatar: room.white.avatar,
          connected: room.white.connected,
        }
      : null,
    black: room.black
      ? {
          userId: room.black.userId,
          username: room.black.username,
          elo: room.black.elo,
          avatar: room.black.avatar,
          connected: room.black.connected,
        }
      : null,
  };
}

async function finalizeRoomGame(
  io: Server,
  room: OnlineRoom,
  result: '1-0' | '0-1' | '1/2-1/2',
  reason: string
) {
  if (room.status === 'completed') return;
  room.status = 'completed';
  if (room.clockInterval) {
    clearInterval(room.clockInterval);
    room.clockInterval = undefined;
  }

  let whiteEloChange = 0;
  let blackEloChange = 0;
  let whiteCoins = 0;
  let blackCoins = 0;

  if (room.white && room.black) {
    const wScore: 1 | 0.5 | 0 = result === '1-0' ? 1 : result === '1/2-1/2' ? 0.5 : 0;
    const bScore: 1 | 0.5 | 0 = result === '0-1' ? 1 : result === '1/2-1/2' ? 0.5 : 0;
    whiteEloChange = calculateEloChange(room.white.elo, room.black.elo, wScore, 28);
    blackEloChange = calculateEloChange(room.black.elo, room.white.elo, bScore, 28);

    whiteCoins = calculateCoinReward(
      wScore === 1 ? 'win' : wScore === 0.5 ? 'draw' : 'loss',
      'online'
    );
    blackCoins = calculateCoinReward(
      bScore === 1 ? 'win' : bScore === 0.5 ? 'draw' : 'loss',
      'online'
    );

    // Persist to MongoDB for non-guest players
    try {
      const dbGame = await Game.findByIdAndUpdate(
        room.dbGameId,
        {
          currentFen: room.chess.fen(),
          pgn: room.chess.pgn(),
          moveHistory: room.moves,
          result,
          endReason: reason,
          whiteEloChange,
          blackEloChange,
          whiteCoinsEarned: whiteCoins,
          blackCoinsEarned: blackCoins,
          status: 'completed',
          endedAt: new Date(),
        },
        { new: true }
      );

      for (const [color, player, opponent, delta, coins, score] of [
        ['w', room.white, room.black, whiteEloChange, whiteCoins, wScore],
        ['b', room.black, room.white, blackEloChange, blackCoins, bScore],
      ] as const) {
        if (player.isGuest) continue;
        const userDoc = await User.findById(player.userId);
        if (!userDoc) continue;

        userDoc.elo = Math.max(400, userDoc.elo + delta);
        if (userDoc.elo > userDoc.highestElo) userDoc.highestElo = userDoc.elo;
        userDoc.title = getRankTitle(userDoc.elo);
        userDoc.royalCoins += coins;
        if (score === 1) {
          userDoc.wins += 1;
          userDoc.currentStreak += 1;
          if (userDoc.currentStreak > userDoc.bestStreak) userDoc.bestStreak = userDoc.currentStreak;
        } else if (score === 0) {
          userDoc.losses += 1;
          userDoc.currentStreak = 0;
        } else {
          userDoc.draws += 1;
        }
        await userDoc.save();

        await Transaction.create({
          userId: userDoc._id,
          type: score === 0.5 ? 'draw_reward' : 'victory_reward',
          amount: coins,
          balanceAfter: userDoc.royalCoins,
          description: `Online Match vs ${opponent.username} (${score === 1 ? 'WIN' : score === 0.5 ? 'DRAW' : 'LOSS'})`,
        });

        if (dbGame) {
          await MatchHistory.create({
            userId: userDoc._id,
            gameId: dbGame._id,
            opponentName: opponent.username,
            opponentElo: opponent.elo,
            playerColor: color,
            result: score === 1 ? 'win' : score === 0.5 ? 'draw' : 'loss',
            eloChange: delta,
            coinsEarned: coins,
            gameType: 'online',
            movesCount: room.moves.length,
            endReason: reason,
          });
        }
        await checkAndAwardAchievements(userDoc);
      }
    } catch (err) {
      console.error('[Socket] Persist online result error:', err);
    }
  }

  io.to(room.roomCode).emit('game:over', {
    result,
    reason,
    whiteEloChange,
    blackEloChange,
    whiteCoins,
    blackCoins,
    state: sanitizeRoomState(room),
  });
}

function startRoomClock(io: Server, room: OnlineRoom) {
  room.lastMoveAt = Date.now();
  if (room.clockInterval) clearInterval(room.clockInterval);

  room.clockInterval = setInterval(() => {
    if (room.status !== 'active') {
      if (room.clockInterval) clearInterval(room.clockInterval);
      return;
    }
    const now = Date.now();
    const elapsed = now - room.lastMoveAt;
    room.lastMoveAt = now;

    if (room.chess.turn() === 'w') {
      room.whiteTimeMs -= elapsed;
      if (room.whiteTimeMs <= 0) {
        room.whiteTimeMs = 0;
        finalizeRoomGame(io, room, '0-1', 'White ran out of time');
        return;
      }
    } else {
      room.blackTimeMs -= elapsed;
      if (room.blackTimeMs <= 0) {
        room.blackTimeMs = 0;
        finalizeRoomGame(io, room, '1-0', 'Black ran out of time');
        return;
      }
    }

    io.to(room.roomCode).emit('game:clock', {
      whiteTimeMs: Math.max(0, Math.round(room.whiteTimeMs)),
      blackTimeMs: Math.max(0, Math.round(room.blackTimeMs)),
    });
  }, 1000);
}

async function createDbGameForRoom(room: OnlineRoom) {
  if (!room.white || !room.black) return;
  try {
    const dbGame = await Game.create({
      roomCode: room.roomCode,
      whitePlayer: {
        userId: room.white.isGuest ? undefined : room.white.userId,
        username: room.white.username,
        elo: room.white.elo,
        avatar: room.white.avatar,
      },
      blackPlayer: {
        userId: room.black.isGuest ? undefined : room.black.userId,
        username: room.black.username,
        elo: room.black.elo,
        avatar: room.black.avatar,
      },
      gameType: 'online',
      timeControl: room.timeControl,
      status: 'active',
    });
    room.dbGameId = dbGame._id.toString();
  } catch (err) {
    console.error('[Socket] Create DB game error:', err);
  }
}

async function resolveSocketPlayer(socket: Socket): Promise<RoomPlayer> {
  const token = socket.handshake.auth?.token;
  if (token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret) as { sub: string };
      const user = await User.findById(payload.sub);
      if (user) {
        return {
          socketId: socket.id,
          userId: user._id.toString(),
          username: user.username,
          elo: user.elo,
          avatar: user.avatar,
          isGuest: false,
          connected: true,
        };
      }
    } catch {
      // fall back to error
    }
  }
  const guestName =
    String(socket.handshake.auth?.guestName || '').trim().slice(0, 18) ||
    `Guest_${socket.id.slice(0, 4)}`;
  return {
    socketId: socket.id,
    userId: `guest_${socket.id}`,
    username: guestName,
    elo: 1200,
    avatar: 'maharaja',
    isGuest: true,
    connected: true,
  };
}

export function initializeSockets(io: Server): void {
  io.on('connection', async (socket: Socket) => {
    const player = await resolveSocketPlayer(socket);
    socket.data.player = player;

    const getRoomForSocket = (): { room: OnlineRoom; color: 'w' | 'b' } | null => {
      const code = socketToRoom.get(socket.id);
      if (!code) return null;
      const room = rooms.get(code);
      if (!room) return null;
      if (room.white?.socketId === socket.id) return { room, color: 'w' };
      if (room.black?.socketId === socket.id) return { room, color: 'b' };
      return null;
    };

    socket.on('room:create', (payload: { minutes?: number; increment?: number; preferredColor?: 'w' | 'b' | 'random' }) => {
      const minutes = Math.min(60, Math.max(1, Number(payload?.minutes || 10)));
      const increment = Math.min(30, Math.max(0, Number(payload?.increment || 0)));
      const roomCode = generateRoomCode();
      const totalMs = minutes * 60 * 1000;

      const assignWhite =
        payload?.preferredColor === 'w'
          ? true
          : payload?.preferredColor === 'b'
          ? false
          : Math.random() < 0.5;

      const room: OnlineRoom = {
        roomCode,
        chess: new Chess(),
        white: assignWhite ? { ...player } : undefined,
        black: assignWhite ? undefined : { ...player },
        timeControl: { minutes, increment },
        whiteTimeMs: totalMs,
        blackTimeMs: totalMs,
        lastMoveAt: Date.now(),
        status: 'waiting',
        moves: [],
        rematchBy: new Set(),
      };

      rooms.set(roomCode, room);
      socketToRoom.set(socket.id, roomCode);
      socket.join(roomCode);
      socket.emit('room:created', {
        roomCode,
        color: assignWhite ? 'w' : 'b',
        state: sanitizeRoomState(room),
      });
    });

    socket.on('room:join', async (payload: { roomCode: string }) => {
      const code = String(payload?.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        socket.emit('room:error', { error: `Royal room "${code}" not found.` });
        return;
      }

      // Check reconnection for existing userId
      if (room.white?.userId === player.userId) {
        if (room.white.disconnectTimer) clearTimeout(room.white.disconnectTimer);
        room.white.socketId = socket.id;
        room.white.connected = true;
        socketToRoom.set(socket.id, code);
        socket.join(code);
        io.to(code).emit('room:state', { state: sanitizeRoomState(room), reconnected: player.username });
        socket.emit('room:joined', { roomCode: code, color: 'w', state: sanitizeRoomState(room) });
        return;
      }
      if (room.black?.userId === player.userId) {
        if (room.black.disconnectTimer) clearTimeout(room.black.disconnectTimer);
        room.black.socketId = socket.id;
        room.black.connected = true;
        socketToRoom.set(socket.id, code);
        socket.join(code);
        io.to(code).emit('room:state', { state: sanitizeRoomState(room), reconnected: player.username });
        socket.emit('room:joined', { roomCode: code, color: 'b', state: sanitizeRoomState(room) });
        return;
      }

      if (room.status !== 'waiting' || (room.white && room.black)) {
        socket.emit('room:error', { error: 'This royal chamber is already full.' });
        return;
      }

      let color: 'w' | 'b';
      if (!room.white) {
        room.white = { ...player };
        color = 'w';
      } else {
        room.black = { ...player };
        color = 'b';
      }

      room.status = 'active';
      socketToRoom.set(socket.id, code);
      socket.join(code);

      await createDbGameForRoom(room);
      startRoomClock(io, room);

      socket.emit('room:joined', { roomCode: code, color, state: sanitizeRoomState(room) });
      io.to(code).emit('game:started', { state: sanitizeRoomState(room) });
    });

    socket.on('matchmaking:join', async (payload: { minutes?: number; increment?: number }) => {
      const minutes = Math.min(60, Math.max(1, Number(payload?.minutes || 10)));
      const increment = Math.min(30, Math.max(0, Number(payload?.increment || 0)));
      const key = `${minutes}+${increment}`;
      const queue = matchmakingQueues.get(key) || [];

      const existingIdx = queue.findIndex((p) => p.socketId === socket.id || p.userId === player.userId);
      if (existingIdx >= 0) queue.splice(existingIdx, 1);

      // Clean disconnected sockets
      const liveQueue = queue.filter((p) => io.sockets.sockets.has(p.socketId));
      if (liveQueue.length > 0) {
        const opponent = liveQueue.shift()!;
        matchmakingQueues.set(key, liveQueue);

        const roomCode = generateRoomCode();
        const totalMs = minutes * 60 * 1000;
        const playerIsWhite = Math.random() < 0.5;
        const room: OnlineRoom = {
          roomCode,
          chess: new Chess(),
          white: playerIsWhite ? { ...player } : { ...opponent },
          black: playerIsWhite ? { ...opponent } : { ...player },
          timeControl: { minutes, increment },
          whiteTimeMs: totalMs,
          blackTimeMs: totalMs,
          lastMoveAt: Date.now(),
          status: 'active',
          moves: [],
          rematchBy: new Set(),
        };
        rooms.set(roomCode, room);

        socketToRoom.set(socket.id, roomCode);
        socketToRoom.set(opponent.socketId, roomCode);
        socket.join(roomCode);
        const oppSocket = io.sockets.sockets.get(opponent.socketId);
        oppSocket?.join(roomCode);

        await createDbGameForRoom(room);
        startRoomClock(io, room);

        socket.emit('matchmaking:found', {
          roomCode,
          color: playerIsWhite ? 'w' : 'b',
          state: sanitizeRoomState(room),
        });
        oppSocket?.emit('matchmaking:found', {
          roomCode,
          color: playerIsWhite ? 'b' : 'w',
          state: sanitizeRoomState(room),
        });
        io.to(roomCode).emit('game:started', { state: sanitizeRoomState(room) });
      } else {
        liveQueue.push({ ...player });
        matchmakingQueues.set(key, liveQueue);
        socket.emit('matchmaking:waiting', { timeControl: key, position: liveQueue.length });
      }
    });

    socket.on('matchmaking:leave', () => {
      for (const [k, q] of matchmakingQueues.entries()) {
        matchmakingQueues.set(
          k,
          q.filter((p) => p.socketId !== socket.id)
        );
      }
    });

    socket.on('game:move', async (payload: { from: string; to: string; promotion?: string }) => {
      const ctx = getRoomForSocket();
      if (!ctx) return;
      const { room, color } = ctx;

      if (room.status !== 'active') {
        socket.emit('game:error', { error: 'Game is not currently active.' });
        return;
      }
      if (room.chess.turn() !== color) {
        socket.emit('game:error', { error: 'It is not your turn.' });
        return;
      }

      // Deduct elapsed clock before applying move
      const now = Date.now();
      const elapsed = now - room.lastMoveAt;
      room.lastMoveAt = now;
      if (color === 'w') {
        room.whiteTimeMs -= elapsed;
        if (room.whiteTimeMs <= 0) {
          room.whiteTimeMs = 0;
          await finalizeRoomGame(io, room, '0-1', 'White ran out of time');
          return;
        }
      } else {
        room.blackTimeMs -= elapsed;
        if (room.blackTimeMs <= 0) {
          room.blackTimeMs = 0;
          await finalizeRoomGame(io, room, '1-0', 'Black ran out of time');
          return;
        }
      }

      try {
        const move = room.chess.move({
          from: payload.from,
          to: payload.to,
          promotion: payload.promotion || 'q',
        });
        if (!move) {
          socket.emit('game:error', { error: 'Illegal chess move.' });
          return;
        }

        // Apply increment
        if (color === 'w') {
          room.whiteTimeMs += room.timeControl.increment * 1000;
        } else {
          room.blackTimeMs += room.timeControl.increment * 1000;
        }

        room.moves.push(move.san);
        room.drawOfferBy = undefined;

        if (room.dbGameId) {
          GameMove.create({
            gameId: room.dbGameId,
            moveNumber: Math.ceil(room.moves.length / 2),
            color,
            san: move.san,
            uci: `${move.from}${move.to}${move.promotion || ''}`,
            fenAfter: room.chess.fen(),
          }).catch(() => {});
        }

        io.to(room.roomCode).emit('game:moved', {
          move: {
            from: move.from,
            to: move.to,
            san: move.san,
            captured: move.captured,
            flags: move.flags,
          },
          state: sanitizeRoomState(room),
        });

        if (room.chess.isCheckmate()) {
          await finalizeRoomGame(io, room, color === 'w' ? '1-0' : '0-1', 'Checkmate');
        } else if (room.chess.isStalemate()) {
          await finalizeRoomGame(io, room, '1/2-1/2', 'Stalemate');
        } else if (room.chess.isDraw()) {
          await finalizeRoomGame(io, room, '1/2-1/2', 'Draw');
        }
      } catch {
        socket.emit('game:error', { error: 'Illegal move rejected by server.' });
      }
    });

    socket.on('game:resign', async () => {
      const ctx = getRoomForSocket();
      if (!ctx || ctx.room.status !== 'active') return;
      const result = ctx.color === 'w' ? '0-1' : '1-0';
      await finalizeRoomGame(io, ctx.room, result, 'Resignation');
    });

    socket.on('game:draw-offer', () => {
      const ctx = getRoomForSocket();
      if (!ctx || ctx.room.status !== 'active') return;
      ctx.room.drawOfferBy = ctx.color;
      io.to(ctx.room.roomCode).emit('game:draw-offered', { by: ctx.color });
    });

    socket.on('game:draw-respond', async (payload: { accept: boolean }) => {
      const ctx = getRoomForSocket();
      if (!ctx || ctx.room.status !== 'active' || !ctx.room.drawOfferBy) return;
      if (ctx.room.drawOfferBy === ctx.color) return;
      if (payload.accept) {
        await finalizeRoomGame(io, ctx.room, '1/2-1/2', 'Draw by agreement');
      } else {
        ctx.room.drawOfferBy = undefined;
        io.to(ctx.room.roomCode).emit('game:draw-declined');
      }
    });

    socket.on('game:rematch', async () => {
      const ctx = getRoomForSocket();
      if (!ctx || ctx.room.status !== 'completed') return;
      ctx.room.rematchBy.add(ctx.color);
      if (ctx.room.rematchBy.size === 2 && ctx.room.white && ctx.room.black) {
        // Swap colors
        const prevWhite = ctx.room.white;
        ctx.room.white = ctx.room.black;
        ctx.room.black = prevWhite;
        ctx.room.chess = new Chess();
        ctx.room.moves = [];
        ctx.room.drawOfferBy = undefined;
        ctx.room.rematchBy.clear();
        const totalMs = ctx.room.timeControl.minutes * 60 * 1000;
        ctx.room.whiteTimeMs = totalMs;
        ctx.room.blackTimeMs = totalMs;
        ctx.room.status = 'active';
        await createDbGameForRoom(ctx.room);
        startRoomClock(io, ctx.room);
        io.to(ctx.room.roomCode).emit('game:started', {
          state: sanitizeRoomState(ctx.room),
          rematch: true,
        });
      } else {
        io.to(ctx.room.roomCode).emit('game:rematch-requested', { by: ctx.color });
      }
    });

    socket.on('disconnect', () => {
      for (const [k, q] of matchmakingQueues.entries()) {
        matchmakingQueues.set(
          k,
          q.filter((p) => p.socketId !== socket.id)
        );
      }

      const ctx = getRoomForSocket();
      if (!ctx) return;
      const { room, color } = ctx;
      const roomPlayer = color === 'w' ? room.white : room.black;
      if (!roomPlayer) return;
      roomPlayer.connected = false;
      socketToRoom.delete(socket.id);

      io.to(room.roomCode).emit('room:state', { state: sanitizeRoomState(room) });

      if (room.status === 'active') {
        roomPlayer.disconnectTimer = setTimeout(() => {
          if (!roomPlayer.connected && room.status === 'active') {
            finalizeRoomGame(
              io,
              room,
              color === 'w' ? '0-1' : '1-0',
              `${roomPlayer.username} disconnected`
            );
          }
        }, 30000);
      }
    });
  });
}
