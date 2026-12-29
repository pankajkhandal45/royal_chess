import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Chess } from 'chess.js';
import { io, Socket } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  Plus,
  LogIn,
  Copy,
  Check,
  Swords,
  Flag,
  Handshake,
  RotateCw,
  Loader2,
  RefreshCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigationGuard } from '../context/NavigationGuardContext';
import { BACKEND_URL, getStoredToken } from '../services/api';
import { RoyalChessboard } from '../chess/RoyalChessboard';
import {
  PlayerBar,
  MoveHistoryPanel,
  TimeControlPicker,
  computeCapturedPieces,
  GameArenaBackdrop,
} from '../chess/GameHUDComponents';
import { GameResultModal } from '../chess/GameResultModal';
import { RoyalNavbar, ElephantsFooterBanner } from '../components/RoyalChrome';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

interface RoomPlayerState {
  userId: string;
  username: string;
  elo: number;
  avatar: string;
  connected: boolean;
}

interface RoomState {
  roomCode: string;
  fen: string;
  turn: 'w' | 'b';
  moves: string[];
  status: 'waiting' | 'active' | 'completed';
  timeControl: { minutes: number; increment: number };
  whiteTimeMs: number;
  blackTimeMs: number;
  inCheck: boolean;
  drawOfferBy: 'w' | 'b' | null;
  white: RoomPlayerState | null;
  black: RoomPlayerState | null;
}

export const OnlineGamePage: React.FC = () => {
  const { user, settings, refreshUser, showToast } = useAuth();
  const { setGuard, confirmLeave } = useNavigationGuard();
  const navigate = useNavigate();
  const lang = settings.language;

  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [minutes, setMinutes] = useState(10);
  const [increment, setIncrement] = useState(0);
  const [joinCode, setJoinCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [myColor, setMyColor] = useState<'w' | 'b'>('w');
  const [flipped, setFlipped] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [rematchSent, setRematchSent] = useState(false);

  const [gameOver, setGameOver] = useState<{
    outcome: 'win' | 'loss' | 'draw';
    reason: string;
    eloChange?: number;
    coinsEarned?: number;
  } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(room?.fen || undefined);
    } catch {
      return new Chess();
    }
  }, [room?.fen]);

  const captured = useMemo(() => computeCapturedPieces(chess), [chess]);

  useEffect(() => {
    const active = Boolean(room && room.status === 'active' && !gameOver);
    setGuard(active, {
      title: t(lang, 'leaveOnlineTitle'),
      message: t(lang, 'leaveOnlineMsg'),
    });
    return () => setGuard(false);
  }, [room, gameOver, setGuard, lang]);

  useEffect(() => {
    const socket = io(BACKEND_URL || '/', {
      path: '/socket.io',
      auth: {
        token: getStoredToken() || undefined,
        guestName: user?.username || undefined,
      },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('room:created', (data: { roomCode: string; color: 'w' | 'b'; state: RoomState }) => {
      setMyColor(data.color);
      setFlipped(data.color === 'b');
      setRoom(data.state);
      setSearching(false);
      royalAudio.coin();
    });

    socket.on('room:joined', (data: { roomCode: string; color: 'w' | 'b'; state: RoomState }) => {
      setMyColor(data.color);
      setFlipped(data.color === 'b');
      setRoom(data.state);
      setSearching(false);
      royalAudio.tournamentStart();
    });

    socket.on('matchmaking:waiting', () => {
      setSearching(true);
    });

    socket.on('matchmaking:found', (data: { color: 'w' | 'b'; state: RoomState }) => {
      setMyColor(data.color);
      setFlipped(data.color === 'b');
      setRoom(data.state);
      setSearching(false);
      royalAudio.tournamentStart();
      showToast(t(lang, 'opponentFound'), 'coin');
    });

    socket.on('game:started', (data: { state: RoomState; rematch?: boolean }) => {
      setRoom(data.state);
      setGameOver(null);
      setLastMove(null);
      setRematchSent(false);
      if (data.rematch) {
        const isNowWhite = data.state.white?.username === user?.username;
        if (data.state.white && data.state.black && user) {
          setMyColor(isNowWhite ? 'w' : 'b');
          setFlipped(!isNowWhite);
        } else {
          setMyColor((c) => (c === 'w' ? 'b' : 'w'));
          setFlipped((f) => !f);
        }
        showToast(t(lang, 'rematchStarted'));
      }
    });

    socket.on('room:state', (data: { state: RoomState; reconnected?: string }) => {
      setRoom(data.state);
      if (data.reconnected) showToast(t(lang, 'reconnectedMsg', { name: data.reconnected }));
    });

    socket.on('game:moved', (data: { move: { from: string; to: string; captured?: string }; state: RoomState }) => {
      setRoom(data.state);
      setLastMove({ from: data.move.from, to: data.move.to });
      if (data.move.captured) royalAudio.capture();
      else royalAudio.move();
      if (data.state.inCheck) royalAudio.check();
    });

    socket.on('game:clock', (data: { whiteTimeMs: number; blackTimeMs: number }) => {
      setRoom((prev) => (prev ? { ...prev, ...data } : prev));
    });

    socket.on('game:draw-offered', (data: { by: 'w' | 'b' }) => {
      setRoom((prev) => (prev ? { ...prev, drawOfferBy: data.by } : prev));
      showToast(t(lang, 'drawOfferedToast'));
    });

    socket.on('game:draw-declined', () => {
      setRoom((prev) => (prev ? { ...prev, drawOfferBy: null } : prev));
      showToast(t(lang, 'drawDeclinedToast'));
    });

    socket.on('game:rematch-requested', () => {
      showToast(t(lang, 'rematchRequestedToast'));
    });

    socket.on(
      'game:over',
      (data: {
        result: '1-0' | '0-1' | '1/2-1/2';
        reason: string;
        whiteEloChange: number;
        blackEloChange: number;
        whiteCoins: number;
        blackCoins: number;
        state: RoomState;
      }) => {
        setRoom(data.state);
        setMyColor((color) => {
          const isDraw = data.result === '1/2-1/2';
          const won = (data.result === '1-0' && color === 'w') || (data.result === '0-1' && color === 'b');
          const outcome = isDraw ? 'draw' : won ? 'win' : 'loss';
          if (outcome === 'win') royalAudio.victory();
          else if (outcome === 'loss') royalAudio.defeat();
          else royalAudio.check();
          setGameOver({
            outcome,
            reason: data.reason,
            eloChange: color === 'w' ? data.whiteEloChange : data.blackEloChange,
            coinsEarned: color === 'w' ? data.whiteCoins : data.blackCoins,
          });
          return color;
        });
        if (user) refreshUser();
      }
    );

    socket.on('room:error', (d: { error: string }) => showToast(d.error, 'error'));
    socket.on('game:error', (d: { error: string }) => showToast(d.error, 'error'));

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createRoom = () => {
    royalAudio.click();
    socketRef.current?.emit('room:create', { minutes, increment, preferredColor: 'random' });
  };

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    royalAudio.click();
    socketRef.current?.emit('room:join', { roomCode: joinCode.trim().toUpperCase() });
  };

  const findMatch = () => {
    royalAudio.click();
    socketRef.current?.emit('matchmaking:join', { minutes, increment });
  };

  const cancelMatch = () => {
    socketRef.current?.emit('matchmaking:leave');
    setSearching(false);
  };

  const handleMove = (from: string, to: string, promotion?: string) => {
    if (!room || room.status !== 'active' || room.turn !== myColor) return false;
    socketRef.current?.emit('game:move', { from, to, promotion });
    return true;
  };

  const copyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Lobby Screen
  if (!room) {
    return (
      <div className="min-h-screen relative flex flex-col">
        <GameArenaBackdrop />
        <div className="relative z-10 flex-1 flex flex-col">
        <RoyalNavbar title={t(lang, 'onlineMultiplayer')} showBack />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
          <div className="royal-panel rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#590D0D] border border-[#FFD978] flex items-center justify-center">
                  <Globe className="w-6 h-6 text-[#FFD978]" />
                </div>
                <div>
                  <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                    {t(lang, 'onlineArena')}
                  </h1>
                  <p className="text-xs text-[#F4E2B7]/75">
                    {t(lang, 'onlineSub')}
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs border self-start ${
                  connected
                    ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-300'
                    : 'border-red-400/60 bg-red-950/60 text-red-300'
                }`}
              >
                {connected ? t(lang, 'serverConnected') : t(lang, 'connecting')}
              </span>
            </div>

            {searching ? (
              <div className="py-10 text-center space-y-4">
                <Loader2 className="w-12 h-12 text-[#FFD978] animate-spin mx-auto" />
                <h2 className="font-royal text-xl text-[#FFD978]">
                  {t(lang, 'searchingOpponent')}
                </h2>
                <p className="text-xs text-[#F4E2B7]/75">
                  {t(lang, 'timeControlLabel', { m: minutes, inc: increment })}
                </p>
                <button
                  onClick={cancelMatch}
                  className="royal-btn-secondary px-8 py-2.5 rounded-full text-sm"
                >
                  {t(lang, 'cancelSearch')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="royal-panel-subtle rounded-2xl p-5 space-y-4">
                  <h3 className="font-royal text-base text-[#FFD978]">{t(lang, 'timeControl')}</h3>
                  <TimeControlPicker
                    minutes={minutes}
                    increment={increment}
                    onChange={(m, inc) => {
                      setMinutes(m);
                      setIncrement(inc);
                    }}
                  />
                  <button
                    onClick={findMatch}
                    disabled={!connected}
                    className="royal-btn-primary w-full py-3 rounded-full text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Swords className="w-4 h-4" />
                    {t(lang, 'quickMatchmaking')}
                  </button>
                </div>

                <div className="royal-panel-subtle rounded-2xl p-5 flex flex-col justify-between gap-5">
                  <div>
                    <h3 className="font-royal text-base text-[#FFD978] mb-2">
                      {t(lang, 'privateChamber')}
                    </h3>
                    <p className="text-xs text-[#F4E2B7]/75 mb-4">
                      {t(lang, 'privateChamberDesc')}
                    </p>
                    <button
                      onClick={createRoom}
                      disabled={!connected}
                      className="royal-btn-secondary w-full py-3 rounded-full text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4 text-[#FFD978]" />
                      {t(lang, 'createPrivateRoom')}
                    </button>
                  </div>

                  <form onSubmit={joinRoom} className="space-y-2.5 pt-4 border-t border-[#DDAA43]/25">
                    <label className="text-xs text-[#FFD978] font-medium block">
                      {t(lang, 'joinByCode')}
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder={t(lang, 'joinCodePlaceholder')}
                        maxLength={6}
                        className="royal-input flex-1 uppercase font-mono tracking-widest text-sm"
                      />
                      <button
                        type="submit"
                        disabled={!connected || joinCode.length < 4}
                        className="royal-btn-primary px-5 rounded-xl text-xs flex items-center gap-1 disabled:opacity-50"
                      >
                        <LogIn className="w-4 h-4" />
                        {t(lang, 'join')}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
          <ElephantsFooterBanner />
        </main>
        </div>
      </div>
    );
  }

  // Waiting for opponent inside created room
  if (room.status === 'waiting') {
    return (
      <div className="min-h-screen relative flex flex-col">
        <GameArenaBackdrop />
        <div className="relative z-10 flex-1 flex flex-col">
        <RoyalNavbar title={t(lang, 'roomTitle', { code: room.roomCode })} showBack />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="royal-panel max-w-md w-full rounded-3xl p-8 text-center space-y-5">
            <Loader2 className="w-10 h-10 text-[#FFD978] animate-spin mx-auto" />
            <h2 className="font-royal text-2xl gold-text">{t(lang, 'awaitingChallenger')}</h2>
            <p className="text-xs text-[#F4E2B7]/80">
              {t(lang, 'shareRoomCode')}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-3xl font-bold tracking-[0.28em] text-[#FFD978] bg-[#190604] px-5 py-2.5 rounded-xl border border-[#DDAA43]">
                {room.roomCode}
              </span>
              <button
                onClick={copyCode}
                className="w-12 h-12 rounded-xl royal-btn-secondary flex items-center justify-center"
                title={t(lang, 'copyCode')}
              >
                {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5 text-[#FFD978]" />}
              </button>
            </div>
            <p className="text-xs text-[#DDAA43]">
              {t(lang, 'playingAs', {
                m: room.timeControl.minutes,
                inc: room.timeControl.increment,
                color: myColor === 'w' ? t(lang, 'white') : t(lang, 'black'),
              })}
            </p>
            <button
              onClick={() => {
                confirmLeave(() => setRoom(null));
              }}
              className="royal-btn-secondary w-full py-2.5 rounded-full text-xs"
            >
              {t(lang, 'leaveRoom')}
            </button>
          </div>
        </main>
        </div>
      </div>
    );
  }

  const opp = myColor === 'w' ? room.black : room.white;
  const me = myColor === 'w' ? room.white : room.black;
  const myTime = myColor === 'w' ? room.whiteTimeMs : room.blackTimeMs;
  const oppTime = myColor === 'w' ? room.blackTimeMs : room.whiteTimeMs;

  return (
    <div className="min-h-screen relative flex flex-col">
      <GameArenaBackdrop />
      <div className="relative z-10 flex-1 flex flex-col">
      <RoyalNavbar title={t(lang, 'onlineRoomTitle', { code: room.roomCode })} showBack />
      <main className="flex-1 max-w-6xl w-full mx-auto px-2.5 sm:px-5 py-2.5 sm:py-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-3 sm:gap-4 items-start">
        <div className="game-board-frame mx-auto space-y-2">
          <PlayerBar
            name={opp?.username || t(lang, 'opponent')}
            elo={opp?.elo}
            avatar={opp?.avatar}
            color={myColor === 'w' ? 'b' : 'w'}
            timeMs={oppTime}
            isActive={room.turn !== myColor && room.status === 'active'}
            connected={opp?.connected}
            captured={settings.showCapturedPieces ? (myColor === 'w' ? captured.capturedByBlack : captured.capturedByWhite) : []}
            pieceSet={user?.equippedPieceSet}
          />

          {room.drawOfferBy && room.drawOfferBy !== myColor && (
            <div className="royal-panel-subtle rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 border-[#FFD978]">
              <span className="text-xs text-[#FFD978]">{t(lang, 'opponentOffersDraw')}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => socketRef.current?.emit('game:draw-respond', { accept: true })}
                  className="royal-btn-primary px-3 py-1 rounded-full text-xs"
                >
                  {t(lang, 'accept')}
                </button>
                <button
                  onClick={() => socketRef.current?.emit('game:draw-respond', { accept: false })}
                  className="royal-btn-secondary px-3 py-1 rounded-full text-xs"
                >
                  {t(lang, 'decline')}
                </button>
              </div>
            </div>
          )}

          <RoyalChessboard
            fen={room.fen}
            boardTheme={user?.equippedBoardTheme}
            pieceSet={user?.equippedPieceSet}
            flipped={flipped}
            playerColor={myColor}
            interactive={room.status === 'active'}
            lastMove={lastMove}
            showCoordinates={settings.boardCoordinates}
            showLegalMoves={settings.legalMoveIndicators}
            showMoveHighlight={settings.moveHighlighting}
            autoQueenPromotion={settings.autoQueenPromotion}
            animations={settings.animations}
            onMove={handleMove}
          />

          <PlayerBar
            name={me?.username || user?.username || t(lang, 'you')}
            elo={me?.elo}
            avatar={me?.avatar}
            color={myColor}
            timeMs={myTime}
            isActive={room.turn === myColor && room.status === 'active'}
            connected={me?.connected}
            captured={settings.showCapturedPieces ? (myColor === 'w' ? captured.capturedByWhite : captured.capturedByBlack) : []}
            pieceSet={user?.equippedPieceSet}
          />

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            <button
              onClick={() => setFlipped((f) => !f)}
              className="royal-btn-secondary py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px]"
            >
              <RotateCw className="w-4 h-4 text-[#FFD978]" /> {t(lang, 'flip')}
            </button>
            <button
              onClick={() => socketRef.current?.emit('game:draw-offer')}
              className="royal-btn-secondary py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px]"
            >
              <Handshake className="w-4 h-4 text-[#FFD978]" /> {t(lang, 'draw')}
            </button>
            <button
              onClick={() => socketRef.current?.emit('game:resign')}
              className="royal-btn-secondary py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px]"
            >
              <Flag className="w-4 h-4 text-red-400" /> {t(lang, 'resign')}
            </button>
            <button
              onClick={() => {
                socketRef.current?.emit('game:rematch');
                setRematchSent(true);
              }}
              className="royal-btn-secondary py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px]"
            >
              <RefreshCcw className="w-4 h-4 text-[#FFD978]" />{' '}
              {rematchSent ? t(lang, 'sent') : t(lang, 'rematch')}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <MoveHistoryPanel moves={room.moves} />
          <ElephantsFooterBanner />
        </div>
      </main>

      <GameResultModal
        open={Boolean(gameOver)}
        outcome={gameOver?.outcome || 'draw'}
        reason={gameOver?.reason || ''}
        eloChange={gameOver?.eloChange}
        coinsEarned={gameOver?.coinsEarned}
        onPlayAgain={() => {
          socketRef.current?.emit('game:rematch');
          setRematchSent(true);
          showToast(t(lang, 'rematchSentToast'));
        }}
        onMainMenu={() => navigate('/')}
      />
      </div>
    </div>
  );
};
