import { Response } from 'express';
import { Chess } from 'chess.js';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { Game } from '../models/Game';
import { MatchHistory } from '../models/Achievement';
import { Transaction } from '../models/Transaction';
import {
  AI_DIFFICULTY_ELO,
  calculateCoinReward,
  calculateEloChange,
  getRankTitle,
} from '../chess/elo';
import { checkAndAwardAchievements } from '../services/achievementService';

const recordGameSchema = z.object({
  gameType: z.enum(['computer', 'two-player']),
  playerColor: z.enum(['w', 'b']).default('w'),
  opponentName: z.string().max(40).default('Stockfish Engine'),
  aiDifficulty: z
    .enum(['beginner', 'easy', 'medium', 'hard', 'expert', 'grandmaster'])
    .optional(),
  timeControl: z.object({
    minutes: z.number().min(1).max(180),
    increment: z.number().min(0).max(60),
  }),
  moves: z.array(z.string()).max(600),
  endReason: z.string().max(60).optional(),
  resignedBy: z.enum(['w', 'b']).optional(),
  agreedDraw: z.boolean().optional(),
  timeoutLoser: z.enum(['w', 'b']).optional(),
});

export async function recordLocalGame(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = recordGameSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const user = req.user!;
    const data = parsed.data;

    // Replay and verify moves server-side using chess.js
    const chess = new Chess();
    for (const san of data.moves) {
      try {
        chess.move(san);
      } catch {
        res.status(400).json({ error: `Invalid move in game history: ${san}` });
        return;
      }
    }

    let result: '1-0' | '0-1' | '1/2-1/2' = '1/2-1/2';
    let endReason = data.endReason || 'Completed';

    if (chess.isCheckmate()) {
      result = chess.turn() === 'w' ? '0-1' : '1-0';
      endReason = 'Checkmate';
    } else if (chess.isStalemate()) {
      result = '1/2-1/2';
      endReason = 'Stalemate';
    } else if (chess.isDraw()) {
      result = '1/2-1/2';
      endReason = 'Draw';
    } else if (data.resignedBy) {
      result = data.resignedBy === 'w' ? '0-1' : '1-0';
      endReason = 'Resignation';
    } else if (data.timeoutLoser) {
      result = data.timeoutLoser === 'w' ? '0-1' : '1-0';
      endReason = 'Time expired';
    } else if (data.agreedDraw) {
      result = '1/2-1/2';
      endReason = 'Draw by agreement';
    } else {
      res.status(400).json({ error: 'Game has not ended yet.' });
      return;
    }

    const playerWon =
      (result === '1-0' && data.playerColor === 'w') ||
      (result === '0-1' && data.playerColor === 'b');
    const isDraw = result === '1/2-1/2';
    const playerResult: 'win' | 'loss' | 'draw' = isDraw
      ? 'draw'
      : playerWon
      ? 'win'
      : 'loss';

    const opponentElo =
      data.gameType === 'computer'
        ? AI_DIFFICULTY_ELO[data.aiDifficulty || 'medium'] || 1200
        : 1200;

    let eloChange = 0;
    if (data.gameType === 'computer') {
      const score: 1 | 0.5 | 0 = isDraw ? 0.5 : playerWon ? 1 : 0;
      eloChange = calculateEloChange(user.elo, opponentElo, score, 20);
      user.elo = Math.max(400, user.elo + eloChange);
      if (user.elo > user.highestElo) user.highestElo = user.elo;
      user.title = getRankTitle(user.elo);
    }

    const coinsEarned = calculateCoinReward(
      playerResult,
      data.gameType,
      data.aiDifficulty
    );
    user.royalCoins += coinsEarned;

    if (playerResult === 'win') {
      user.wins += 1;
      user.currentStreak += 1;
      if (user.currentStreak > user.bestStreak) user.bestStreak = user.currentStreak;
    } else if (playerResult === 'loss') {
      user.losses += 1;
      user.currentStreak = 0;
    } else {
      user.draws += 1;
    }

    await user.save();

    const game = await Game.create({
      whitePlayer:
        data.playerColor === 'w'
          ? { userId: user._id, username: user.username, elo: user.elo, avatar: user.avatar }
          : {
              username: data.opponentName,
              elo: opponentElo,
              avatar: data.gameType === 'computer' ? 'bot' : 'princess',
              isAI: data.gameType === 'computer',
              aiDifficulty: data.aiDifficulty,
            },
      blackPlayer:
        data.playerColor === 'b'
          ? { userId: user._id, username: user.username, elo: user.elo, avatar: user.avatar }
          : {
              username: data.opponentName,
              elo: opponentElo,
              avatar: data.gameType === 'computer' ? 'bot' : 'princess',
              isAI: data.gameType === 'computer',
              aiDifficulty: data.aiDifficulty,
            },
      gameType: data.gameType,
      timeControl: data.timeControl,
      currentFen: chess.fen(),
      pgn: chess.pgn(),
      moveHistory: data.moves,
      result,
      endReason,
      whiteEloChange: data.playerColor === 'w' ? eloChange : -eloChange,
      blackEloChange: data.playerColor === 'b' ? eloChange : -eloChange,
      whiteCoinsEarned: data.playerColor === 'w' ? coinsEarned : 0,
      blackCoinsEarned: data.playerColor === 'b' ? coinsEarned : 0,
      status: 'completed',
      endedAt: new Date(),
    });

    await MatchHistory.create({
      userId: user._id,
      gameId: game._id,
      opponentName: data.opponentName,
      opponentElo,
      playerColor: data.playerColor,
      result: playerResult,
      eloChange,
      coinsEarned,
      gameType: data.gameType,
      movesCount: data.moves.length,
      endReason,
    });

    if (coinsEarned > 0) {
      await Transaction.create({
        userId: user._id,
        type: isDraw ? 'draw_reward' : 'victory_reward',
        amount: coinsEarned,
        balanceAfter: user.royalCoins,
        description: `${data.gameType === 'computer' ? 'AI Battle' : 'Two Player'} (${playerResult.toUpperCase()}) vs ${data.opponentName}`,
      });
    }

    const newlyUnlocked = await checkAndAwardAchievements(user);

    res.status(201).json({
      gameId: game._id,
      result,
      playerResult,
      eloChange,
      coinsEarned,
      newElo: user.elo,
      royalCoins: user.royalCoins,
      newlyUnlocked,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[Games] Record error:', err);
    res.status(500).json({ error: 'Unable to record match result.' });
  }
}

export async function getGameHistory(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  const matches = await MatchHistory.find({ userId: user._id })
    .sort({ playedAt: -1 })
    .limit(50)
    .lean();
  res.json({ matches });
}

export async function getGameById(req: AuthRequest, res: Response): Promise<void> {
  const game = await Game.findById(req.params.id).lean();
  if (!game) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  res.json({ game });
}
