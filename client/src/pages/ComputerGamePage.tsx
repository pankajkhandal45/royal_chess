import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Chess } from 'chess.js';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Undo2,
  Lightbulb,
  Flag,
  Handshake,
  RotateCw,
  ScrollText,
  Sparkles,
  Play,
  Cpu,
} from 'lucide-react';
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
import { RoyalNavbar } from '../components/RoyalChrome';
import { DIFFICULTY_CONFIG, stockfishEngine } from '../chess/stockfishEngine';
import { AIDifficulty } from '../types';
import { royalAudio } from '../utils/audio';
import { apiRequest } from '../services/api';
import { t } from '../utils/i18n';

export const ComputerGamePage: React.FC = () => {
  const { user, settings, setUserDirect, showToast } = useAuth();
  const { setGuard, confirmLeave } = useNavigationGuard();
  const navigate = useNavigate();
  const lang = settings.language;

  const [started, setStarted] = useState(false);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('medium');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [minutes, setMinutes] = useState(10);
  const [increment, setIncrement] = useState(0);

  const chessRef = useRef(new Chess());
  const [fen, setFen] = useState(chessRef.current.fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [showHistory, setShowHistory] = useState(settings.showMoveHistory);
  const [aiThinking, setAiThinking] = useState(false);
  const [engineUsed, setEngineUsed] = useState<'stockfish' | 'minimax'>('stockfish');

  const [whiteTimeMs, setWhiteTimeMs] = useState(minutes * 60 * 1000);
  const [blackTimeMs, setBlackTimeMs] = useState(minutes * 60 * 1000);
  const [gameOver, setGameOver] = useState<{
    outcome: 'win' | 'loss' | 'draw';
    reason: string;
    eloChange?: number;
    newElo?: number;
    coinsEarned?: number;
    newlyUnlocked?: { achievementId: string; name: string; coinReward: number }[];
  } | null>(null);

  const captured = useMemo(() => computeCapturedPieces(chessRef.current), [fen]);

  const finishGame = useCallback(
    async (
      outcome: 'win' | 'loss' | 'draw',
      reason: string,
      extra?: { resignedBy?: 'w' | 'b'; agreedDraw?: boolean; timeoutLoser?: 'w' | 'b' }
    ) => {
      if (gameOver) return;
      if (outcome === 'win') royalAudio.victory();
      else if (outcome === 'loss') royalAudio.defeat();
      else royalAudio.check();

      setGameOver({ outcome, reason });

      if (user) {
        try {
          const res = await apiRequest('/games/record', {
            method: 'POST',
            body: JSON.stringify({
              gameType: 'computer',
              playerColor,
              opponentName: `Stockfish (${DIFFICULTY_CONFIG[difficulty].label})`,
              aiDifficulty: difficulty,
              timeControl: { minutes, increment },
              moves: chessRef.current.history(),
              endReason: reason,
              ...extra,
            }),
          });
          setUserDirect(res.user);
          setGameOver({
            outcome,
            reason,
            eloChange: res.eloChange,
            newElo: res.newElo,
            coinsEarned: res.coinsEarned,
            newlyUnlocked: res.newlyUnlocked || [],
          });
        } catch {
          // keep local result modal open
        }
      }
    },
    [difficulty, gameOver, increment, minutes, playerColor, setUserDirect, user]
  );

  // Guard navigation while a match is actively in progress
  useEffect(() => {
    const active = started && !gameOver;
    setGuard(active, {
      title: t(lang, 'leaveComputerTitle'),
      message: t(lang, 'leaveComputerMsg'),
    });
    return () => setGuard(false);
  }, [started, gameOver, setGuard, lang]);

  const startGame = () => {
    royalAudio.click();
    chessRef.current = new Chess();
    setFen(chessRef.current.fen());
    setMoves([]);
    setLastMove(null);
    setHintMove(null);
    setGameOver(null);
    setFlipped(playerColor === 'b');
    setWhiteTimeMs(minutes * 60 * 1000);
    setBlackTimeMs(minutes * 60 * 1000);
    setAiThinking(false);
    setStarted(true);
  };

  // Clocks timer
  useEffect(() => {
    if (!started || gameOver) return;
    const id = window.setInterval(() => {
      const turn = chessRef.current.turn();
      if (turn === 'w') {
        setWhiteTimeMs((time) => {
          if (time <= 1000) {
            finishGame(playerColor === 'w' ? 'loss' : 'win', t(lang, 'reasonTimeExpired'), {
              timeoutLoser: 'w',
            });
            return 0;
          }
          return time - 1000;
        });
      } else {
        setBlackTimeMs((time) => {
          if (time <= 1000) {
            finishGame(playerColor === 'b' ? 'loss' : 'win', t(lang, 'reasonTimeExpired'), {
              timeoutLoser: 'b',
            });
            return 0;
          }
          return time - 1000;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, gameOver, playerColor, finishGame, lang]);

  const checkEndAfterMove = useCallback(
    (moverColor: 'w' | 'b') => {
      const chess = chessRef.current;
      if (chess.isCheckmate()) {
        royalAudio.checkmate();
        const outcome = moverColor === playerColor ? 'win' : 'loss';
        finishGame(outcome, t(lang, 'reasonCheckmate'));
        return true;
      }
      if (chess.isStalemate()) {
        finishGame('draw', t(lang, 'reasonStalemate'));
        return true;
      }
      if (chess.isDraw()) {
        finishGame('draw', t(lang, 'reasonDrawRules'));
        return true;
      }
      if (chess.isCheck()) royalAudio.check();
      return false;
    },
    [finishGame, playerColor, lang]
  );

  // Trigger AI move when it's AI's turn
  useEffect(() => {
    if (!started || gameOver) return;
    const chess = chessRef.current;
    if (chess.turn() === playerColor || chess.isGameOver()) return;

    let cancelled = false;
    setAiThinking(true);
    const currentFen = chess.fen();

    stockfishEngine.getBestMove(currentFen, difficulty).then((res) => {
      if (cancelled || !res) {
        setAiThinking(false);
        return;
      }
      setEngineUsed(res.engine);
      const from = res.uci.slice(0, 2);
      const to = res.uci.slice(2, 4);
      const promotion = res.uci.length > 4 ? res.uci[4] : 'q';

      try {
        const move = chessRef.current.move({ from, to, promotion });
        if (move) {
          if (move.captured) royalAudio.capture();
          else royalAudio.move();
          if (increment > 0) {
            if (move.color === 'w') setWhiteTimeMs((t) => t + increment * 1000);
            else setBlackTimeMs((t) => t + increment * 1000);
          }
          setFen(chessRef.current.fen());
          setMoves(chessRef.current.history());
          setLastMove({ from: move.from, to: move.to });
          setHintMove(null);
          checkEndAfterMove(move.color);
        }
      } catch {
        // ignore
      } finally {
        setAiThinking(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [fen, started, gameOver, playerColor, difficulty, increment, checkEndAfterMove]);

  const handlePlayerMove = (from: string, to: string, promotion?: string) => {
    if (aiThinking || gameOver) return false;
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
      setHintMove(null);
      checkEndAfterMove(move.color);
      return true;
    } catch {
      return false;
    }
  };

  const handleUndo = () => {
    if (aiThinking || gameOver || chessRef.current.history().length === 0) return;
    royalAudio.click();
    chessRef.current.undo();
    if (chessRef.current.turn() !== playerColor && chessRef.current.history().length > 0) {
      chessRef.current.undo();
    }
    setFen(chessRef.current.fen());
    setMoves(chessRef.current.history());
    setHintMove(null);
    setLastMove(null);
  };

  const handleHint = async () => {
    if (aiThinking || gameOver || chessRef.current.turn() !== playerColor) return;
    royalAudio.click();
    showToast(t(lang, 'calculatingHint'));
    const hint = await stockfishEngine.getHint(chessRef.current.fen());
    if (hint) {
      setHintMove(hint);
      showToast(
        t(lang, 'hintMove', { from: hint.from.toUpperCase(), to: hint.to.toUpperCase() }),
        'coin'
      );
    }
  };

  const topIsBlack = !flipped;
  const userName = user?.username || 'Maharaja';
  const userElo = user?.elo || 1200;
  const aiMeta = DIFFICULTY_CONFIG[difficulty];
  const aiLabel = t(lang, `diff_${difficulty}`);

  if (!started) {
    return (
      <div className="min-h-screen relative flex flex-col">
        <GameArenaBackdrop />
        <div className="relative z-10 flex-1 flex flex-col">
        <RoyalNavbar title={t(lang, 'playComputer')} showBack />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8">
          <div className="royal-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#590D0D] border-2 border-[#FFD978] mx-auto flex items-center justify-center mb-3 shadow-gold">
                <Bot className="w-8 h-8 text-[#FFD978]" />
              </div>
              <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                {t(lang, 'battleAutomaton')}
              </h1>
              <p className="text-xs sm:text-sm text-[#F4E2B7]/75 mt-1">
                {t(lang, 'poweredByStockfish')}
              </p>
            </div>

            {/* Difficulty selector */}
            <div>
              <h3 className="font-royal text-sm text-[#FFD978] mb-2.5">
                {t(lang, 'selectAiDifficulty')}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(Object.keys(DIFFICULTY_CONFIG) as AIDifficulty[]).map((key) => {
                  const cfg = DIFFICULTY_CONFIG[key];
                  const active = difficulty === key;
                  return (
                    <button
                      key={key}
                      onClick={() => {
                        royalAudio.click();
                        setDifficulty(key);
                      }}
                      className={`rounded-xl p-3 text-left border transition ${
                        active
                          ? 'bg-[#DDAA43]/22 border-[#FFD978] shadow-gold'
                          : 'bg-[#190604]/70 border-[#DDAA43]/30 hover:border-[#DDAA43]'
                      }`}
                    >
                      <div className="font-royal text-sm font-bold text-[#FFF0D0]">
                        {t(lang, `diff_${key}`)}
                      </div>
                      <div className="text-[11px] text-[#FFD978]">
                        {t(lang, 'elo')} ~{cfg.elo}
                      </div>
                      <div className="text-[10px] text-[#F4E2B7]/65 mt-0.5">
                        {t(lang, `diff_${key}_desc`)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color selector */}
            <div>
              <h3 className="font-royal text-sm text-[#FFD978] mb-2.5">
                {t(lang, 'chooseYourArmy')}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPlayerColor('w')}
                  className={`py-3 rounded-xl border font-royal text-sm transition ${
                    playerColor === 'w'
                      ? 'bg-[#F4E2B7] text-[#240904] border-[#FFD978] font-bold'
                      : 'bg-[#190604]/70 text-[#F4E2B7] border-[#DDAA43]/35'
                  }`}
                >
                  {t(lang, 'ivoryWhiteFirst')}
                </button>
                <button
                  onClick={() => setPlayerColor('b')}
                  className={`py-3 rounded-xl border font-royal text-sm transition ${
                    playerColor === 'b'
                      ? 'bg-[#310907] text-[#FFD978] border-[#FFD978] font-bold shadow-gold'
                      : 'bg-[#190604]/70 text-[#F4E2B7] border-[#DDAA43]/35'
                  }`}
                >
                  {t(lang, 'obsidianBlackChoice')}
                </button>
              </div>
            </div>

            {/* Time Control */}
            <div>
              <h3 className="font-royal text-sm text-[#FFD978] mb-2.5">
                {t(lang, 'royalTimeControl')}
              </h3>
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
              {t(lang, 'beginRoyalMatch')}
            </button>
          </div>
        </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex flex-col">
      <GameArenaBackdrop />
      <div className="relative z-10 flex-1 flex flex-col">
      <RoyalNavbar title={t(lang, 'vsStockfish', { level: aiLabel })} showBack />

      <main className="flex-1 max-w-6xl w-full mx-auto px-2.5 sm:px-5 py-2.5 sm:py-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-3 sm:gap-4 items-start">
        <div className="game-board-frame mx-auto space-y-2">
          {/* Top player HUD */}
          {topIsBlack !== (playerColor === 'b') ? (
            <PlayerBar
              name={t(lang, 'stockfishLabel', { level: aiLabel })}
              elo={aiMeta.elo}
              avatar="bot"
              color={playerColor === 'w' ? 'b' : 'w'}
              timeMs={playerColor === 'w' ? blackTimeMs : whiteTimeMs}
              isActive={chessRef.current.turn() !== playerColor && !gameOver}
              subtitle={aiThinking ? t(lang, 'thinking') : engineUsed === 'stockfish' ? 'Stockfish WASM' : 'Minimax Engine'}
              captured={settings.showCapturedPieces ? (playerColor === 'w' ? captured.capturedByBlack : captured.capturedByWhite) : []}
              pieceSet={user?.equippedPieceSet}
            />
          ) : (
            <PlayerBar
              name={userName}
              elo={userElo}
              avatar={user?.avatar}
              color={playerColor}
              timeMs={playerColor === 'w' ? whiteTimeMs : blackTimeMs}
              isActive={chessRef.current.turn() === playerColor && !gameOver}
              captured={settings.showCapturedPieces ? (playerColor === 'w' ? captured.capturedByWhite : captured.capturedByBlack) : []}
              pieceSet={user?.equippedPieceSet}
            />
          )}

          {/* Chessboard */}
          <RoyalChessboard
            fen={fen}
            boardTheme={user?.equippedBoardTheme}
            pieceSet={user?.equippedPieceSet}
            flipped={flipped}
            playerColor={playerColor}
            interactive={!aiThinking && !gameOver}
            lastMove={lastMove}
            hintMove={hintMove}
            showCoordinates={settings.boardCoordinates}
            showLegalMoves={settings.legalMoveIndicators}
            showMoveHighlight={settings.moveHighlighting}
            autoQueenPromotion={settings.autoQueenPromotion}
            animations={settings.animations}
            onMove={handlePlayerMove}
          />

          {/* Bottom player HUD */}
          {topIsBlack !== (playerColor === 'b') ? (
            <PlayerBar
              name={userName}
              elo={userElo}
              avatar={user?.avatar}
              color={playerColor}
              timeMs={playerColor === 'w' ? whiteTimeMs : blackTimeMs}
              isActive={chessRef.current.turn() === playerColor && !gameOver}
              captured={settings.showCapturedPieces ? (playerColor === 'w' ? captured.capturedByWhite : captured.capturedByBlack) : []}
              pieceSet={user?.equippedPieceSet}
            />
          ) : (
            <PlayerBar
              name={t(lang, 'stockfishLabel', { level: aiLabel })}
              elo={aiMeta.elo}
              avatar="bot"
              color={playerColor === 'w' ? 'b' : 'w'}
              timeMs={playerColor === 'w' ? blackTimeMs : whiteTimeMs}
              isActive={chessRef.current.turn() !== playerColor && !gameOver}
              subtitle={aiThinking ? t(lang, 'thinking') : t(lang, 'engineReady')}
              captured={settings.showCapturedPieces ? (playerColor === 'w' ? captured.capturedByBlack : captured.capturedByWhite) : []}
              pieceSet={user?.equippedPieceSet}
            />
          )}

          {/* Bottom Royal Controls matching panel 3 */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
            {[
              { label: t(lang, 'undo'), icon: Undo2, onClick: handleUndo },
              { label: t(lang, 'hint'), icon: Lightbulb, onClick: handleHint },
              {
                label: t(lang, 'resign'),
                icon: Flag,
                onClick: () => finishGame('loss', t(lang, 'reasonResigned'), { resignedBy: playerColor }),
              },
              {
                label: t(lang, 'draw'),
                icon: Handshake,
                onClick: () => {
                  if (moves.length >= 10) {
                    finishGame('draw', t(lang, 'reasonDrawAgreedAi'), { agreedDraw: true });
                  } else {
                    showToast(t(lang, 'reasonNeedPliesDraw'), 'error');
                  }
                },
              },
              { label: t(lang, 'flip'), icon: RotateCw, onClick: () => setFlipped((f) => !f) },
              { label: t(lang, 'moves'), icon: ScrollText, onClick: () => setShowHistory((s) => !s) },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.label}
                  onClick={btn.onClick}
                  className="royal-btn-secondary py-2.5 px-2 rounded-xl flex flex-col items-center gap-1 text-[11px]"
                >
                  <Icon className="w-4 h-4 text-[#FFD978]" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side Panel */}
        <div className="space-y-4">
          <div className="royal-panel-subtle rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-[#FFD978] font-royal mb-2">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-4 h-4" /> {t(lang, 'engineStatus')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#590D0D] border border-[#DDAA43]/40 text-[10px]">
                {aiThinking ? t(lang, 'evaluating') : t(lang, 'ready')}
              </span>
            </div>
            <p className="text-xs text-[#F4E2B7]/75">
              {aiThinking
                ? t(lang, 'stockfishSearching', { level: aiLabel })
                : t(lang, 'yourTurnAs', {
                    color: playerColor === 'w' ? t(lang, 'ivoryWhite') : t(lang, 'obsidianBlack'),
                  })}
            </p>
            {!user && (
              <p className="text-[11px] text-[#FFD978]/80 mt-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {t(lang, 'signInToSave')}
              </p>
            )}
            <button
              onClick={() => confirmLeave(() => setStarted(false))}
              className="royal-btn-secondary w-full mt-3 py-2 rounded-xl text-xs"
            >
              {t(lang, 'changeDiffSettings')}
            </button>
          </div>

          {showHistory && <MoveHistoryPanel moves={moves} />}
        </div>
      </main>

      <GameResultModal
        open={Boolean(gameOver)}
        outcome={gameOver?.outcome || 'draw'}
        reason={gameOver?.reason || ''}
        eloChange={gameOver?.eloChange}
        newElo={gameOver?.newElo}
        coinsEarned={gameOver?.coinsEarned}
        newlyUnlocked={gameOver?.newlyUnlocked}
        onPlayAgain={startGame}
        onMainMenu={() => navigate('/')}
      />
      </div>
    </div>
  );
};
