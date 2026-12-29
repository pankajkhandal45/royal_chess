import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Chess } from 'chess.js';
import { useNavigate } from 'react-router-dom';
import { Users, Undo2, RotateCw, Flag, Handshake, RefreshCcw, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigationGuard } from '../context/NavigationGuardContext';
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

export const TwoPlayerGamePage: React.FC = () => {
  const { user, settings } = useAuth();
  const { setGuard, confirmLeave } = useNavigationGuard();
  const navigate = useNavigate();
  const lang = settings.language;

  const [started, setStarted] = useState(false);
  const [whiteName, setWhiteName] = useState(user?.username || t(lang, 'player1White'));
  const [blackName, setBlackName] = useState(t(lang, 'player2Black'));
  const [minutes, setMinutes] = useState(10);
  const [increment, setIncrement] = useState(0);

  const chessRef = useRef(new Chess());
  const [fen, setFen] = useState(chessRef.current.fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [whiteTimeMs, setWhiteTimeMs] = useState(minutes * 60 * 1000);
  const [blackTimeMs, setBlackTimeMs] = useState(minutes * 60 * 1000);
  const [gameOver, setGameOver] = useState<{ outcome: 'win' | 'loss' | 'draw'; reason: string } | null>(
    null
  );

  const captured = useMemo(() => computeCapturedPieces(chessRef.current), [fen]);

  useEffect(() => {
    setGuard(started && !gameOver, {
      title: t(lang, 'leaveTwoPlayerTitle'),
      message: t(lang, 'leaveTwoPlayerMsg'),
    });
    return () => setGuard(false);
  }, [started, gameOver, setGuard, lang]);

  const startGame = () => {
    royalAudio.click();
    chessRef.current = new Chess();
    setFen(chessRef.current.fen());
    setMoves([]);
    setLastMove(null);
    setGameOver(null);
    setWhiteTimeMs(minutes * 60 * 1000);
    setBlackTimeMs(minutes * 60 * 1000);
    setStarted(true);
  };

  useEffect(() => {
    if (!started || gameOver) return;
    const id = window.setInterval(() => {
      if (chessRef.current.turn() === 'w') {
        setWhiteTimeMs((time) => {
          if (time <= 1000) {
            royalAudio.victory();
            setGameOver({ outcome: 'win', reason: t(lang, 'reasonWinsOnTime', { name: blackName }) });
            return 0;
          }
          return time - 1000;
        });
      } else {
        setBlackTimeMs((time) => {
          if (time <= 1000) {
            royalAudio.victory();
            setGameOver({ outcome: 'win', reason: t(lang, 'reasonWinsOnTime', { name: whiteName }) });
            return 0;
          }
          return time - 1000;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, gameOver, whiteName, blackName, lang]);

  const handleMove = (from: string, to: string, promotion?: string) => {
    if (gameOver) return false;
    try {
      const move = chessRef.current.move({ from, to, promotion: promotion || 'q' });
      if (!move) return false;
      if (move.captured) royalAudio.capture();
      else royalAudio.move();
      if (increment > 0) {
        if (move.color === 'w') setWhiteTimeMs((t) => t + increment * 1000);
        else setBlackTimeMs((t) => t + increment * 1000);
      }
      setFen(chessRef.current.fen());
      setMoves(chessRef.current.history());
      setLastMove({ from: move.from, to: move.to });

      if (chessRef.current.isCheckmate()) {
        royalAudio.checkmate();
        const winner = move.color === 'w' ? whiteName : blackName;
        setGameOver({ outcome: 'win', reason: t(lang, 'reasonCheckmateWinner', { name: winner }) });
      } else if (chessRef.current.isStalemate()) {
        setGameOver({ outcome: 'draw', reason: t(lang, 'reasonStalemate') });
      } else if (chessRef.current.isDraw()) {
        setGameOver({ outcome: 'draw', reason: t(lang, 'drawResult') });
      } else if (chessRef.current.isCheck()) {
        royalAudio.check();
      }
      return true;
    } catch {
      return false;
    }
  };

  if (!started) {
    return (
      <div className="min-h-screen relative flex flex-col">
        <GameArenaBackdrop />
        <div className="relative z-10 flex-1 flex flex-col">
        <RoyalNavbar title={t(lang, 'twoPlayerMode')} showBack />
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8">
          <div className="royal-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#590D0D] border-2 border-[#FFD978] mx-auto flex items-center justify-center mb-3 shadow-gold">
                <Users className="w-8 h-8 text-[#FFD978]" />
              </div>
              <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                {t(lang, 'royalPassPlay')}
              </h1>
              <p className="text-xs sm:text-sm text-[#F4E2B7]/75 mt-1">
                {t(lang, 'twoPlayerSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs text-[#FFD978] mb-1 block">{t(lang, 'whitePlayerName')}</span>
                <input
                  className="royal-input w-full text-sm"
                  value={whiteName}
                  onChange={(e) => setWhiteName(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#FFD978] mb-1 block">{t(lang, 'blackPlayerName')}</span>
                <input
                  className="royal-input w-full text-sm"
                  value={blackName}
                  onChange={(e) => setBlackName(e.target.value)}
                />
              </label>
            </div>

            <div>
              <h3 className="font-royal text-sm text-[#FFD978] mb-2">{t(lang, 'clockTimeControl')}</h3>
              <TimeControlPicker
                minutes={minutes}
                increment={increment}
                onChange={(m, inc) => {
                  setMinutes(m);
                  setIncrement(inc);
                }}
              />
            </div>

            <button
              onClick={startGame}
              className="royal-btn-primary w-full py-3.5 rounded-full text-base flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" />
              {t(lang, 'startTwoPlayer')}
            </button>
          </div>
          <ElephantsFooterBanner className="mt-6" />
        </main>
        </div>
      </div>
    );
  }

  const turn = chessRef.current.turn();

  return (
    <div className="min-h-screen relative flex flex-col">
      <GameArenaBackdrop />
      <div className="relative z-10 flex-1 flex flex-col">
      <RoyalNavbar title={t(lang, 'twoPlayerMatch')} showBack />
      <main className="flex-1 max-w-6xl w-full mx-auto px-2.5 sm:px-5 py-2.5 sm:py-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-3 sm:gap-4 items-start">
        <div className="game-board-frame mx-auto space-y-2">
          <PlayerBar
            name={flipped ? whiteName : blackName}
            avatar={flipped ? 'maharaja' : 'maharani'}
            color={flipped ? 'w' : 'b'}
            timeMs={flipped ? whiteTimeMs : blackTimeMs}
            isActive={turn === (flipped ? 'w' : 'b') && !gameOver}
            captured={settings.showCapturedPieces ? (flipped ? captured.capturedByWhite : captured.capturedByBlack) : []}
            pieceSet={user?.equippedPieceSet}
          />

          <RoyalChessboard
            fen={fen}
            boardTheme={user?.equippedBoardTheme}
            pieceSet={user?.equippedPieceSet}
            flipped={flipped}
            playerColor="both"
            lastMove={lastMove}
            showCoordinates={settings.boardCoordinates}
            showLegalMoves={settings.legalMoveIndicators}
            showMoveHighlight={settings.moveHighlighting}
            autoQueenPromotion={settings.autoQueenPromotion}
            animations={settings.animations}
            onMove={handleMove}
          />

          <PlayerBar
            name={flipped ? blackName : whiteName}
            avatar={flipped ? 'maharani' : 'maharaja'}
            color={flipped ? 'b' : 'w'}
            timeMs={flipped ? blackTimeMs : whiteTimeMs}
            isActive={turn === (flipped ? 'b' : 'w') && !gameOver}
            captured={settings.showCapturedPieces ? (flipped ? captured.capturedByBlack : captured.capturedByWhite) : []}
            pieceSet={user?.equippedPieceSet}
          />

          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {[
              {
                label: t(lang, 'undo'),
                icon: Undo2,
                onClick: () => {
                  chessRef.current.undo();
                  setFen(chessRef.current.fen());
                  setMoves(chessRef.current.history());
                },
              },
              { label: t(lang, 'flip'), icon: RotateCw, onClick: () => setFlipped((f) => !f) },
              {
                label: t(lang, 'draw'),
                icon: Handshake,
                onClick: () => setGameOver({ outcome: 'draw', reason: t(lang, 'reasonMutualDraw') }),
              },
              {
                label: t(lang, 'resign'),
                icon: Flag,
                onClick: () => {
                  const winner = turn === 'w' ? blackName : whiteName;
                  setGameOver({ outcome: 'win', reason: t(lang, 'reasonResignWinner', { name: winner }) });
                },
              },
              { label: t(lang, 'restart'), icon: RefreshCcw, onClick: () => confirmLeave(startGame) },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <button
                  key={b.label}
                  onClick={b.onClick}
                  className="royal-btn-secondary py-2.5 px-1 rounded-xl flex flex-col items-center gap-1 text-[11px]"
                >
                  <Icon className="w-4 h-4 text-[#FFD978]" />
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <MoveHistoryPanel moves={moves} />
          <ElephantsFooterBanner />
        </div>
      </main>

      <GameResultModal
        open={Boolean(gameOver)}
        outcome={gameOver?.outcome || 'draw'}
        reason={gameOver?.reason || ''}
        onPlayAgain={startGame}
        onMainMenu={() => navigate('/')}
      />
      </div>
    </div>
  );
};
