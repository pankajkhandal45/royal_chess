import React, { useState, useMemo } from 'react';
import { Chess, Square } from 'chess.js';
import { motion, AnimatePresence } from 'framer-motion';
import { RoyalChessPiece } from './ChessPieces';
import { getBoardPalette } from './themes';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/i18n';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface RoyalChessboardProps {
  fen: string;
  boardTheme?: string;
  pieceSet?: string;
  flipped?: boolean;
  interactive?: boolean;
  playerColor?: 'w' | 'b' | 'both';
  lastMove?: { from: string; to: string } | null;
  hintMove?: { from: string; to: string } | null;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  showMoveHighlight?: boolean;
  autoQueenPromotion?: boolean;
  animations?: boolean;
  onMove: (from: string, to: string, promotion?: string) => boolean | void;
}

function getSquareIndex(sq: string, flipped: boolean): { row: number; col: number } {
  const fileIdx = FILES.indexOf(sq[0]);
  const rankIdx = RANKS.indexOf(sq[1]);
  return flipped
    ? { row: 7 - rankIdx, col: 7 - fileIdx }
    : { row: rankIdx, col: fileIdx };
}

export const RoyalChessboard: React.FC<RoyalChessboardProps> = ({
  fen,
  boardTheme = 'royal-wooden',
  pieceSet = 'royal-gold',
  flipped = false,
  interactive = true,
  playerColor = 'both',
  lastMove = null,
  hintMove = null,
  showCoordinates = true,
  showLegalMoves = true,
  showMoveHighlight = true,
  autoQueenPromotion = true,
  animations = true,
  onMove,
}) => {
  const { settings } = useAuth();
  const palette = getBoardPalette(boardTheme);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return new Map<string, boolean>();
    const map = new Map<string, boolean>();
    const moves = chess.moves({ square: selectedSquare as Square, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare]);

  const checkedKingSquare = useMemo(() => {
    if (!chess.isCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return `${FILES[c]}${8 - r}`;
        }
      }
    }
    return null;
  }, [chess]);

  const canMovePiece = (pieceColor: 'w' | 'b') => {
    if (!interactive) return false;
    if (chess.isGameOver()) return false;
    if (chess.turn() !== pieceColor) return false;
    if (playerColor === 'both') return true;
    return playerColor === pieceColor;
  };

  const attemptMove = (from: string, to: string) => {
    const piece = chess.get(from as Square);
    if (!piece) return;

    const legal = chess.moves({ square: from as Square, verbose: true });
    const match = legal.find((m) => m.to === to);
    if (!match) {
      setSelectedSquare(null);
      return;
    }

    if (match.promotion && !autoQueenPromotion) {
      setPendingPromo({ from, to, color: piece.color });
      setSelectedSquare(null);
      return;
    }

    onMove(from, to, match.promotion ? 'q' : undefined);
    setSelectedSquare(null);
  };

  const handleSquareClick = (sq: string) => {
    if (!interactive) return;
    const piece = chess.get(sq as Square);

    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargets.has(sq)) {
      attemptMove(selectedSquare, sq);
      return;
    }

    if (piece && canMovePiece(piece.color)) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const boardRows = flipped ? [...RANKS].reverse() : RANKS;
  const boardCols = flipped ? [...FILES].reverse() : FILES;

  return (
    <div
      className="relative w-full aspect-square select-none rounded-xl p-2 sm:p-2.5 shadow-royal"
      style={{
        background: `linear-gradient(145deg, ${palette.borderOuter}, #694112 50%, ${palette.borderOuter})`,
        boxShadow: '0 20px 55px rgba(0,0,0,0.72), 0 0 28px rgba(221,170,67,0.22)',
      }}
    >
      {/* Inner ornate border — overflow-hidden prevents any layout shift during piece glides */}
      <div
        className="relative w-full h-full rounded-lg overflow-hidden grid grid-cols-8 grid-rows-8"
        style={{
          border: `3px solid ${palette.borderInner}`,
          boxShadow: 'inset 0 0 12px rgba(0,0,0,0.65)',
          contain: 'layout paint',
        }}
      >
        {boardRows.map((rank, rowIdx) =>
          boardCols.map((file, colIdx) => {
            const sq = `${file}${rank}`;
            const fileIdx = FILES.indexOf(file);
            const rankIdx = RANKS.indexOf(rank);
            const isLight = (fileIdx + rankIdx) % 2 === 0;
            const piece = chess.get(sq as Square);
            const isSelected = selectedSquare === sq;
            const isLegal = showLegalMoves && legalTargets.has(sq);
            const isCapture = legalTargets.get(sq) === true;
            const isLastMove =
              showMoveHighlight &&
              lastMove &&
              (lastMove.from === sq || lastMove.to === sq);
            const isHint =
              hintMove && (hintMove.from === sq || hintMove.to === sq);
            const isCheck = checkedKingSquare === sq;

            // Compute exact glide offset so the piece smoothly slides from `lastMove.from` to `lastMove.to`
            let glideInitial: { x: string; y: string; scale: number } | false = false;
            const isMovedDestination = Boolean(animations && lastMove && lastMove.to === sq);
            if (isMovedDestination && lastMove) {
              const fromPos = getSquareIndex(lastMove.from, flipped);
              const toPos = getSquareIndex(lastMove.to, flipped);
              const dxSquares = fromPos.col - toPos.col;
              const dySquares = fromPos.row - toPos.row;
              // Piece element is 92% of square width, so 1 square = 100 / 0.92 ≈ 108.7% of piece box
              glideInitial = {
                x: `${dxSquares * 108.7}%`,
                y: `${dySquares * 108.7}%`,
                scale: 1.08,
              };
            }

            return (
              <div
                key={sq}
                onClick={() => handleSquareClick(sq)}
                onDragOver={(e) => {
                  if (interactive && dragFrom) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFrom && dragFrom !== sq) {
                    attemptMove(dragFrom, sq);
                  }
                  setDragFrom(null);
                }}
                className="relative flex items-center justify-center cursor-pointer"
                style={{
                  background: isLight ? palette.lightGrad : palette.darkGrad,
                }}
              >
                {/* Last move highlight */}
                {isLastMove && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: palette.lastMove }}
                  />
                )}

                {/* Hint glow */}
                {isHint && (
                  <div
                    className="absolute inset-0 pointer-events-none border-2"
                    style={{
                      background: 'rgba(52, 211, 153, 0.25)',
                      borderColor: '#34D399',
                    }}
                  />
                )}

                {/* Selected square */}
                {isSelected && (
                  <div
                    className="absolute inset-0 pointer-events-none border-2"
                    style={{
                      background: 'rgba(255, 217, 120, 0.34)',
                      borderColor: '#FFF3C4',
                    }}
                  />
                )}

                {/* Check glow */}
                {isCheck && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,40,40,0.92) 0%, rgba(160,0,0,0.58) 58%, transparent 100%)',
                    }}
                  />
                )}

                {/* Legal move indicator */}
                {isLegal && !isCapture && (
                  <div
                    className="absolute w-[28%] h-[28%] rounded-full pointer-events-none"
                    style={{
                      background: 'rgba(25, 6, 4, 0.45)',
                      boxShadow: `0 0 0 2px ${palette.highlight}88`,
                    }}
                  />
                )}

                {isLegal && isCapture && (
                  <div
                    className="absolute inset-[6%] rounded-full pointer-events-none border-[4px]"
                    style={{ borderColor: 'rgba(255, 217, 120, 0.85)' }}
                  />
                )}

                {/* Coordinates */}
                {showCoordinates && colIdx === 0 && (
                  <span
                    className="absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-bold leading-none pointer-events-none opacity-85"
                    style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                  >
                    {rank}
                  </span>
                )}
                {showCoordinates && rowIdx === 7 && (
                  <span
                    className="absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-bold leading-none pointer-events-none opacity-85"
                    style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                  >
                    {file}
                  </span>
                )}

                {/* Chess Piece — ONLY the moved piece glides smoothly from source square */}
                {piece && (
                  <motion.div
                    key={
                      isMovedDestination && lastMove
                        ? `${sq}-${piece.color}${piece.type}-${lastMove.from}`
                        : `${sq}-${piece.color}${piece.type}`
                    }
                    draggable={canMovePiece(piece.color)}
                    onDragStart={(e: any) => {
                      if (!canMovePiece(piece.color)) {
                        e.preventDefault();
                        return;
                      }
                      setDragFrom(sq);
                      setSelectedSquare(sq);
                    }}
                    onDragEnd={() => setDragFrom(null)}
                    initial={glideInitial}
                    animate={{ x: '0%', y: '0%', scale: isSelected ? 1.07 : 1 }}
                    transition={
                      isMovedDestination
                        ? { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
                        : { duration: 0.14 }
                    }
                    className={`relative w-[92%] h-[92%] flex items-center justify-center will-change-transform ${
                      isMovedDestination ? 'z-20' : 'z-10'
                    } ${canMovePiece(piece.color) ? 'cursor-grab active:cursor-grabbing' : ''}`}
                  >
                    <RoyalChessPiece
                      piece={`${piece.color}${piece.type.toUpperCase()}`}
                      pieceSet={pieceSet}
                    />
                  </motion.div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Promotion Modal */}
      <AnimatePresence>
        {pendingPromo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 rounded-xl backdrop-blur-sm"
          >
            <div className="royal-panel rounded-2xl p-4 sm:p-6 text-center">
              <h3 className="font-royal text-lg text-[#FFD978] mb-3">
                {t(settings.language, 'promotePawn')}
              </h3>
              <div className="flex gap-3">
                {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                  <button
                    key={promo}
                    onClick={() => {
                      onMove(pendingPromo.from, pendingPromo.to, promo);
                      setPendingPromo(null);
                    }}
                    className="w-14 h-14 sm:w-16 sm:h-16 royal-btn-secondary rounded-xl p-1.5 flex items-center justify-center"
                  >
                    <RoyalChessPiece
                      piece={`${pendingPromo.color}${promo.toUpperCase()}`}
                      pieceSet={pieceSet}
                    />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
