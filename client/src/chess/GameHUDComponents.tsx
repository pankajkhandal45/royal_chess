import React from 'react';
import { Chess } from 'chess.js';
import { Clock, ScrollText, Wifi, WifiOff } from 'lucide-react';
import { RoyalAvatar } from '../components/RoyalChrome';
import { RoyalChessPiece } from './ChessPieces';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/i18n';

export function formatClockMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TIME_PRESETS = [
  { label: '1 min', minutes: 1, increment: 0, cat: 'Bullet' },
  { label: '3 min', minutes: 3, increment: 0, cat: 'Blitz' },
  { label: '5 min', minutes: 5, increment: 0, cat: 'Blitz' },
  { label: '10 min', minutes: 10, increment: 0, cat: 'Rapid' },
  { label: '15 min', minutes: 15, increment: 0, cat: 'Rapid' },
  { label: '30 min', minutes: 30, increment: 0, cat: 'Classical' },
];

export function computeCapturedPieces(chess: Chess): {
  capturedByWhite: string[];
  capturedByBlack: string[];
  materialDiff: number;
} {
  const startCounts: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const curW: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const curB: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const vals: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

  const board = chess.board();
  for (const row of board) {
    for (const cell of row) {
      if (!cell || cell.type === 'k') continue;
      if (cell.color === 'w') curW[cell.type]++;
      else curB[cell.type]++;
    }
  }

  const order = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: string[] = [];
  const capturedByBlack: string[] = [];
  let diff = 0;

  for (const t of order) {
    const missingB = Math.max(0, startCounts[t] - curB[t]);
    const missingW = Math.max(0, startCounts[t] - curW[t]);
    for (let i = 0; i < missingB; i++) capturedByWhite.push(`b${t.toUpperCase()}`);
    for (let i = 0; i < missingW; i++) capturedByBlack.push(`w${t.toUpperCase()}`);
    diff += (curW[t] - curB[t]) * vals[t];
  }

  return { capturedByWhite, capturedByBlack, materialDiff: diff };
}

export const PlayerBar: React.FC<{
  name: string;
  elo?: number;
  avatar?: string;
  color: 'w' | 'b';
  timeMs: number;
  isActive: boolean;
  connected?: boolean;
  captured?: string[];
  pieceSet?: string;
  subtitle?: string;
  materialAdv?: number;
}> = ({
  name,
  elo,
  avatar = 'maharaja',
  color,
  timeMs,
  isActive,
  connected,
  captured = [],
  pieceSet = 'royal-gold',
  subtitle,
  materialAdv = 0,
}) => {
  const { settings } = useAuth();
  const lowTime = timeMs < 30000;
  return (
    <div
      className={`royal-panel-subtle rounded-xl px-3 h-[62px] sm:h-[66px] flex items-center justify-between gap-2 overflow-hidden transition-colors duration-200 ${
        isActive ? 'border-[#FFD978] shadow-gold' : 'border-[#DDAA43]/35 opacity-92'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <RoyalAvatar avatar={avatar} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 h-5">
            <span className="font-royal text-xs sm:text-sm font-bold text-[#FFF0D0] truncate">
              {name}
            </span>
            <span
              className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                color === 'w'
                  ? 'piece-dot-w bg-[#F4E2B7] border-[#DDAA43]'
                  : 'piece-dot-b bg-[#190604] border-[#DDAA43]'
              }`}
              title={color === 'w' ? 'White pieces' : 'Black pieces'}
            />
            {typeof connected === 'boolean' &&
              (connected ? (
                <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
              ) : (
                <WifiOff className="w-3 h-3 text-red-400 shrink-0" />
              ))}
          </div>
          <div className="flex items-center gap-2 h-4 text-[10px] sm:text-[11px] text-[#DDAA43] overflow-hidden whitespace-nowrap">
            {elo !== undefined && (
              <span className="shrink-0 tabular-nums">
                {t(settings.language, 'elo')}: {elo}
              </span>
            )}
            {subtitle && (
              <span className="text-[#F4E2B7]/75 truncate inline-flex items-center gap-1">
                {subtitle}
              </span>
            )}
            {captured.length > 0 && (
              <div className="flex items-center -space-x-1 ml-1 shrink-0">
                {captured.slice(0, 7).map((p, i) => (
                  <span key={`${p}-${i}`} className="w-4 h-4 inline-block shrink-0">
                    <RoyalChessPiece piece={p} pieceSet={pieceSet} />
                  </span>
                ))}
                {captured.length > 7 && (
                  <span className="pl-1.5 text-[9px] text-[#F4E2B7]">+{captured.length - 7}</span>
                )}
              </div>
            )}
            {materialAdv > 0 && (
              <span className="text-emerald-300 font-semibold shrink-0">+{materialAdv}</span>
            )}
          </div>
        </div>
      </div>

      <div
        className={`shrink-0 min-w-[74px] sm:min-w-[88px] h-9 justify-center px-2.5 sm:px-3 rounded-lg font-mono text-sm sm:text-base font-bold tabular-nums flex items-center gap-1 border transition-colors duration-200 ${
          isActive
            ? lowTime
              ? 'bg-red-950/90 border-red-400 text-red-200'
              : 'bg-[#590D0D] border-[#FFD978] text-[#FFD978]'
            : 'bg-[#190604]/80 border-[#DDAA43]/35 text-[#F4E2B7]/80'
        }`}
      >
        <Clock className="w-3.5 h-3.5 hidden sm:block shrink-0" />
        <span>{formatClockMs(timeMs)}</span>
      </div>
    </div>
  );
};

export const MoveHistoryPanel: React.FC<{ moves: string[]; className?: string }> = ({
  moves,
  className = '',
}) => {
  const { settings } = useAuth();
  const pairs: { num: number; w: string; b?: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ num: Math.floor(i / 2) + 1, w: moves[i], b: moves[i + 1] });
  }

  return (
    <div className={`royal-panel-subtle rounded-2xl p-3 flex flex-col h-[220px] sm:h-[260px] lg:h-[310px] ${className}`}>
      <div className="flex items-center gap-2 text-[#FFD978] font-royal text-xs sm:text-sm font-bold pb-2 border-b border-[#DDAA43]/25 shrink-0">
        <ScrollText className="w-4 h-4" />
        {t(settings.language, 'moveHistory')} ({moves.length})
      </div>
      <div className="flex-1 overflow-y-auto mt-2 space-y-1 pr-1 text-xs">
        {pairs.length === 0 ? (
          <p className="text-[#F4E2B7]/50 text-center py-6 italic">
            {t(settings.language, 'noMovesYet')}
          </p>
        ) : (
          pairs.map((p) => (
            <div
              key={p.num}
              className="grid grid-cols-[28px_1fr_1fr] gap-1 px-2 py-1 rounded bg-[#190604]/50 hover:bg-[#3a0d0a]/60"
            >
              <span className="text-[#DDAA43]/75 font-mono">{p.num}.</span>
              <span className="font-mono font-semibold text-[#FFF0D0]">{p.w}</span>
              <span className="font-mono text-[#F4E2B7]/85">{p.b || ''}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const GameArenaBackdrop: React.FC = () => (
  <div className="arena-backdrop-root pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#190604]">
    {/* Desktop / Tablet: Full ornate Mughal arch + damask + HD elephants sunset */}
    <img
      src="/assets/game-bg-desktop.jpg"
      alt=""
      className="hidden md:block w-full h-full object-cover object-bottom opacity-85"
    />
    <div
      className="arena-backdrop-overlay hidden md:block absolute inset-0"
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, rgba(25,6,4,0.28) 0%, rgba(25,6,4,0.52) 70%, rgba(18,4,3,0.72) 100%)',
      }}
    />

    {/* Mobile: Ornate portrait arch at top + crimson damask + HD elephants footer */}
    <div className="arena-mobile-bg md:hidden flex flex-col justify-between w-full h-full bg-[#2b0505]">
      <div className="relative w-full">
        <img
          src="/assets/mobile-arch-top.png"
          alt=""
          className="w-full h-44 object-cover object-top"
        />
        <div
          className="arena-mobile-fade-top absolute inset-x-0 bottom-0 h-16"
          style={{ background: 'linear-gradient(180deg, transparent 0%, #2b0505 100%)' }}
        />
      </div>
      <div className="relative w-full mt-auto">
        <div
          className="arena-mobile-fade-bot absolute inset-x-0 top-0 h-16 z-10"
          style={{ background: 'linear-gradient(180deg, #2b0505 0%, transparent 100%)' }}
        />
        <img
          src="/assets/elephants-banner.png"
          alt=""
          className="w-full h-28 object-cover object-bottom opacity-95"
        />
      </div>
    </div>
  </div>
);

export const TimeControlPicker: React.FC<{
  minutes: number;
  increment: number;
  onChange: (minutes: number, increment: number) => void;
}> = ({ minutes, increment, onChange }) => {
  const { settings } = useAuth();
  const lang = settings.language;
  const catKey = (c: string) => c.toLowerCase();
  return (
  <div className="space-y-3">
    <div className="grid grid-cols-3 gap-2">
      {TIME_PRESETS.map((p) => {
        const active = minutes === p.minutes && increment === p.increment;
        return (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange(p.minutes, p.increment)}
            className={`rounded-xl py-2 px-2 text-center border transition ${
              active
                ? 'bg-[#DDAA43]/25 border-[#FFD978] text-[#FFD978]'
                : 'bg-[#190604]/70 border-[#DDAA43]/30 text-[#F4E2B7]/80 hover:border-[#DDAA43]'
            }`}
          >
            <div className="font-royal text-sm font-bold">
              {t(lang, 'minLabel', { m: p.minutes })}
            </div>
            <div className="text-[10px] opacity-75">{t(lang, catKey(p.cat))}</div>
          </button>
        );
      })}
    </div>
    <div className="grid grid-cols-2 gap-3 text-xs">
      <label className="block">
        <span className="text-[#DDAA43] block mb-1">{t(lang, 'customMinutes')}</span>
        <input
          type="number"
          min={1}
          max={120}
          value={minutes}
          onChange={(e) => onChange(Math.max(1, Number(e.target.value) || 1), increment)}
          className="royal-input w-full py-1.5 text-sm"
        />
      </label>
      <label className="block">
        <span className="text-[#DDAA43] block mb-1">{t(lang, 'incrementSec')}</span>
        <input
          type="number"
          min={0}
          max={60}
          value={increment}
          onChange={(e) => onChange(minutes, Math.max(0, Number(e.target.value) || 0))}
          className="royal-input w-full py-1.5 text-sm"
        />
      </label>
    </div>
  </div>
  );
};
