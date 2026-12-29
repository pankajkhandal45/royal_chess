import React, { useId } from 'react';
import { getPiecePalette, PiecePalette } from './themes';

interface PieceProps {
  piece: string; // e.g. 'wK', 'bQ', 'wP'
  pieceSet?: string;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Color helpers for physically believable lathe-turned 3D lighting           */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [128, 128, 128];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

interface MaterialColors {
  spec: string;
  hi: string;
  lit: string;
  mid: string;
  shade: string;
  deep: string;
  crevice: string;
  rim: string;
  stroke: string;
  accent: string;
  accentHi: string;
  accentLo: string;
  sheenOpacity: number;
  rimOpacity: number;
  isCrystal: boolean;
  isGlossy: boolean;
}

function deriveMaterial(palette: PiecePalette, isWhite: boolean, pieceSet: string): MaterialColors {
  const top = isWhite ? palette.wFillTop : palette.bFillTop;
  const mid = isWhite ? palette.wFillMid : palette.bFillMid;
  const bot = isWhite ? palette.wFillBot : palette.bFillBot;
  const strokeRaw = isWhite ? palette.wStroke : palette.bStroke;
  const accent = isWhite ? palette.wAccent : palette.bAccent;

  const isCrystal = pieceSet === 'diamond';
  const isGlossy =
    pieceSet === 'premium-3d' ||
    pieceSet === 'royal-gold' ||
    pieceSet === 'black-obsidian' ||
    pieceSet === 'diamond' ||
    pieceSet === 'mythical';

  if (isWhite) {
    return {
      spec: '#FFFFFF',
      hi: mixHex(top, '#FFFFFF', 0.62),
      lit: top,
      mid,
      shade: bot,
      deep: mixHex(bot, strokeRaw, 0.56),
      crevice: mixHex(bot, '#120703', 0.7),
      rim: mixHex(top, accent, 0.4),
      stroke: mixHex(strokeRaw, '#1C0D04', 0.3),
      accent,
      accentHi: mixHex(accent, '#FFFFFF', 0.56),
      accentLo: mixHex(accent, '#2B1406', 0.46),
      sheenOpacity: isGlossy ? 0.56 : 0.38,
      rimOpacity: 0.42,
      isCrystal,
      isGlossy,
    };
  }

  // Dark pieces get a rich polished specular lift + crisp bounce rim so
  // every silhouette, collar, and carved detail pops cleanly on dark squares.
  return {
    spec: mixHex(top, '#FFFFFF', isGlossy ? 0.66 : 0.48),
    hi: mixHex(top, '#FFFFFF', 0.34),
    lit: mixHex(top, mid, 0.14),
    mid,
    shade: bot,
    deep: mixHex(bot, '#020102', 0.56),
    crevice: '#050304',
    rim: mixHex(strokeRaw, accent, 0.48),
    stroke: mixHex(strokeRaw, accent, 0.25),
    accent,
    accentHi: mixHex(accent, '#FFFFFF', 0.52),
    accentLo: mixHex(accent, '#080404', 0.48),
    sheenOpacity: isGlossy ? 0.48 : 0.32,
    rimOpacity: 0.64,
    isCrystal,
    isGlossy,
  };
}

/* -------------------------------------------------------------------------- */
/* Shared architectural base & contact shadow (Staunton double-step pedestal) */
/* -------------------------------------------------------------------------- */

interface BaseProps {
  id: string;
  m: MaterialColors;
  widthScale?: number;
  topY?: number;
}

const StauntonBase: React.FC<BaseProps> = ({ id, m, widthScale = 1, topY = 72 }) => {
  const half = (d: number) => d * widthScale;
  const xL = (d: number) => 50 - half(d);
  const xR = (d: number) => 50 + half(d);

  return (
    <g>
      {/* Grounded contact shadow on the board square */}
      <ellipse cx="50" cy="91.8" rx={half(34.5)} ry="4.5" fill="rgba(0,0,0,0.44)" />
      <ellipse cx="50" cy="91.1" rx={half(30.8)} ry="3.2" fill="rgba(0,0,0,0.5)" />

      {/* Bottom pedestal skirt / base rim */}
      <path
        d={`M ${xL(30.6)} 86.2
            Q ${xL(32.8)} 88.6 ${xL(31.4)} 90.4
            Q 50 94.2 ${xR(31.4)} 90.4
            Q ${xR(32.8)} 88.6 ${xR(30.6)} 86.2
            Z`}
        fill={`url(#${id}-cyl)`}
        stroke={m.stroke}
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Underside rim bevel lip */}
      <path
        d={`M ${xL(30.8)} 89.2 Q 50 92.9 ${xR(30.8)} 89.2`}
        fill="none"
        stroke={m.rim}
        strokeOpacity={m.rimOpacity * 0.65}
        strokeWidth="0.9"
      />

      {/* Domed main base foot */}
      <path
        d={`M ${xL(24.6)} ${topY + 6.4}
            C ${xL(28.6)} ${topY + 9.2}, ${xL(30.9)} 82.6, ${xL(30.6)} 86.2
            Q 50 90.1 ${xR(30.6)} 86.2
            C ${xR(30.9)} 82.6, ${xR(28.6)} ${topY + 9.2}, ${xR(24.6)} ${topY + 6.4}
            Z`}
        fill={`url(#${id}-cyl)`}
        stroke={m.stroke}
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Soft specular highlight arc across upper dome of base */}
      <path
        d={`M ${xL(21.5)} ${topY + 8.8} Q ${xL(9)} ${topY + 11.4} ${xR(5)} ${topY + 11.1}`}
        fill="none"
        stroke={`url(#${id}-gloss)`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Dark ambient occlusion groove under torus ring */}
      <path
        d={`M ${xL(24.5)} ${topY + 6.9} Q 50 ${topY + 10.6} ${xR(24.5)} ${topY + 6.9}`}
        fill="none"
        stroke={m.crevice}
        strokeOpacity="0.62"
        strokeWidth="1.9"
      />

      {/* Flared turned torus ring above dome */}
      <path
        d={`M ${xL(21.2)} ${topY + 1.2}
            C ${xL(25.2)} ${topY + 2.6}, ${xL(25.8)} ${topY + 5.8}, ${xL(24.6)} ${topY + 7.1}
            Q 50 ${topY + 10.4} ${xR(24.6)} ${topY + 7.1}
            C ${xR(25.8)} ${topY + 5.8}, ${xR(25.2)} ${topY + 2.6}, ${xR(21.2)} ${topY + 1.2}
            Z`}
        fill={`url(#${id}-ring)`}
        stroke={m.stroke}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Crisp bevel specular ridge along the torus ring */}
      <path
        d={`M ${xL(21.6)} ${topY + 4.3} Q 50 ${topY + 7.4} ${xR(21.6)} ${topY + 4.3}`}
        fill="none"
        stroke={`url(#${id}-gloss)`}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Subtle metallic/accent inlay hairline at pedestal joint */}
      <path
        d={`M ${xL(28.8)} 85.4 Q 50 88.8 ${xR(28.8)} 85.4`}
        fill="none"
        stroke={m.accent}
        strokeOpacity="0.48"
        strokeWidth="0.85"
      />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* Individual modern 3D Staunton pieces                                       */
/* -------------------------------------------------------------------------- */

const KingPiece: React.FC<{ id: string; m: MaterialColors; isWhite: boolean }> = ({ id, m, isWhite }) => (
  <g>
    <StauntonBase id={id} m={m} widthScale={1.0} topY={72.5} />

    {/* Tall concave Staunton royal stem */}
    <path
      d="M 41.0 42.6
         C 41.0 52.8, 38.0 64.5, 29.8 73.6
         Q 50 77.6 70.2 73.6
         C 62.0 64.5, 59.0 52.8, 59.0 42.6
         Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Layered soft specular sheen ribbon */}
    <path
      d="M 43.8 44.8 C 43.4 53.5, 40.4 63.5, 34.8 72.2"
      fill="none"
      stroke={m.hi}
      strokeOpacity={isWhite ? 0.36 : 0.28}
      strokeWidth="5.4"
      strokeLinecap="round"
    />
    <path
      d="M 44.4 45.0 C 44.0 53.6, 41.2 63.6, 36.0 72.2"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.58}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Right-edge bounce rim highlight */}
    <path
      d="M 57.6 45.2 C 58.2 53.5, 61.5 63.5, 67.6 72.0"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.72}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    {/* AO shadow right beneath neck collar */}
    <path
      d="M 40.8 43.2 Q 50 46.2 59.2 43.2"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.66"
      strokeWidth="2.6"
    />

    {/* Wide regal double-stepped neck collar */}
    <path
      d="M 35.6 39.2
         C 34.2 40.6, 35.0 42.8, 37.8 43.4
         Q 50 46.2 62.2 43.4
         C 65.0 42.8, 65.8 40.6, 64.4 39.2
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="1.0"
    />
    <path
      d="M 37.2 36.2
         C 35.8 37.2, 35.8 39.0, 38.0 39.7
         Q 50 42.6 62.0 39.7
         C 64.2 39.0, 64.2 37.2, 62.8 36.2
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="0.95"
    />
    <path
      d="M 38.8 38.6 Q 50 41.2 61.2 38.6"
      fill="none"
      stroke={`url(#${id}-gloss)`}
      strokeWidth="1.3"
      strokeLinecap="round"
    />

    {/* Flared chalice/crown body with regal Staunton shoulders */}
    <path
      d="M 37.4 36.6
         C 34.2 31.2, 30.2 26.8, 29.6 22.8
         C 29.4 20.4, 33.0 18.6, 41.4 17.6
         C 45.2 17.1, 47.2 16.6, 50 16.6
         C 52.8 16.6, 54.8 17.1, 58.6 17.6
         C 67.0 18.6, 70.6 20.4, 70.4 22.8
         C 69.8 26.8, 65.8 31.2, 62.6 36.6
         Q 50 39.6 37.4 36.6 Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Upper bevelled crown shoulder ellipse gleam */}
    <path
      d="M 30.2 22.8 Q 50 18.8 69.8 22.8"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.56}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    {/* Subtle vertical crown ridge highlight & right rim */}
    <path
      d="M 35.8 22.6 C 36.8 27.6, 39.0 31.4, 41.2 35.8"
      fill="none"
      stroke={m.hi}
      strokeOpacity={isWhite ? 0.4 : 0.3}
      strokeWidth="4.4"
      strokeLinecap="round"
    />
    <path
      d="M 36.2 22.8 C 37.2 27.6, 39.2 31.4, 41.2 35.6"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.58}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M 64.2 22.8 C 63.2 27.6, 61.0 31.4, 58.8 35.8"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.72}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {/* Crown lower accent circlet band */}
    <path
      d="M 36.8 35.0 Q 50 38.2 63.2 35.0"
      fill="none"
      stroke={m.accent}
      strokeOpacity="0.68"
      strokeWidth="1.5"
    />
    {/* Center royal crest jewel */}
    <ellipse cx="50" cy="28.0" rx="3.0" ry="4.1" fill={`url(#${id}-accent)`} stroke={m.stroke} strokeWidth="0.75" />
    <ellipse cx="49.1" cy="26.5" rx="0.95" ry="1.35" fill="#FFFFFF" opacity={isWhite ? 0.8 : 0.58} />

    {/* Turned small finial collar under cross */}
    <ellipse cx="50" cy="16.7" rx="5.8" ry="2.2" fill={`url(#${id}-ring)`} stroke={m.stroke} strokeWidth="0.95" />

    {/* Bold regal sculpted pattée cross finial */}
    <path
      d="M 46.2 5.0
         Q 50 6.2 53.8 5.0
         L 52.4 9.7
         L 57.6 8.3
         Q 56.4 11.6 57.6 14.8
         L 52.3 13.4
         L 52.7 16.8
         Q 50 17.6 47.3 16.8
         L 47.7 13.4
         L 42.4 14.8
         Q 43.6 11.6 42.4 8.3
         L 47.6 9.7
         Z"
      fill={`url(#${id}-accent)`}
      stroke={m.stroke}
      strokeWidth="1.05"
      strokeLinejoin="round"
    />
    <path
      d="M 47.4 6.5 L 49.4 10.6 M 44.0 10.0 L 48.0 11.0"
      stroke="#FFFFFF"
      strokeOpacity={isWhite ? 0.72 : 0.52}
      strokeWidth="1.05"
      strokeLinecap="round"
    />
    {m.isCrystal && (
      <path d="M 50 17.5 L 44 27 L 50 36.2 L 56 27 Z" fill="#FFFFFF" fillOpacity="0.16" />
    )}
  </g>
);

const QueenPiece: React.FC<{ id: string; m: MaterialColors; isWhite: boolean }> = ({ id, m, isWhite }) => (
  <g>
    <StauntonBase id={id} m={m} widthScale={0.97} topY={72.5} />

    {/* Slender regal S-curved lathe-turned stem */}
    <path
      d="M 41.6 44.2
         C 41.4 53.5, 38.5 64.5, 30.8 73.6
         Q 50 77.5 69.2 73.6
         C 61.5 64.5, 58.6 53.5, 58.4 44.2
         Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.08"
      strokeLinejoin="round"
    />
    <path
      d="M 44.4 46.2 C 44.0 54.5, 41.2 64.0, 35.6 72.1"
      fill="none"
      stroke={m.hi}
      strokeOpacity={isWhite ? 0.36 : 0.28}
      strokeWidth="5.0"
      strokeLinecap="round"
    />
    <path
      d="M 44.8 46.4 C 44.4 54.5, 41.8 64.0, 36.6 72.1"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.58}
      strokeWidth="2.0"
      strokeLinecap="round"
    />
    <path
      d="M 57.0 46.4 C 57.5 54.5, 60.5 64.0, 66.5 72.0"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.72}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M 41.4 44.8 Q 50 47.6 58.6 44.8"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.65"
      strokeWidth="2.4"
    />

    {/* Double beveled collar under coronet */}
    <path
      d="M 35.0 40.6
         C 33.6 42.0, 34.4 44.1, 37.4 44.8
         Q 50 47.6 62.6 44.8
         C 65.6 44.1, 66.4 42.0, 65.0 40.6
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="1.0"
    />
    <path
      d="M 36.6 37.5
         C 35.2 38.6, 35.4 40.5, 37.8 41.2
         Q 50 43.9 62.2 41.2
         C 64.6 40.5, 64.8 38.6, 63.4 37.5
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="0.95"
    />
    <path
      d="M 38.4 39.9 Q 50 42.6 61.6 39.9"
      fill="none"
      stroke={`url(#${id}-gloss)`}
      strokeWidth="1.3"
      strokeLinecap="round"
    />

    {/* Recessed inner royal crown dome for true 3D depth */}
    <ellipse cx="50" cy="28.0" rx="16.4" ry="7.4" fill={m.deep} stroke={m.stroke} strokeWidth="0.9" />
    <ellipse cx="50" cy="26.8" rx="13.2" ry="5.5" fill={m.shade} opacity="0.55" />

    {/* 5-spire sculpted royal coronet front */}
    <path
      d="M 36.8 38.0
         L 25.0 24.0
         Q 33.4 29.8 37.8 29.4
         L 36.0 18.2
         Q 41.2 26.8 45.2 26.8
         L 50 14.8
         L 54.8 26.8
         Q 58.8 26.8 64.0 18.2
         L 62.2 29.4
         Q 66.6 29.8 75.0 24.0
         L 63.2 38.0
         Q 50 41.4 36.8 38.0 Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Soft sculpted spire ridges */}
    <path d="M 38.6 36.4 L 28.0 25.6" stroke={m.spec} strokeOpacity={m.sheenOpacity * 0.52} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M 43.2 36.6 L 37.2 20.4" stroke={m.spec} strokeOpacity={m.sheenOpacity * 0.54} strokeWidth="1.7" strokeLinecap="round" />
    <path d="M 48.8 35.6 L 49.6 17.2" stroke={m.spec} strokeOpacity={m.sheenOpacity * 0.62} strokeWidth="2.0" strokeLinecap="round" />
    <path d="M 61.6 36.4 L 72.2 25.6" stroke={m.rim} strokeOpacity={m.rimOpacity * 0.7} strokeWidth="1.2" strokeLinecap="round" />

    {/* Jeweled diadem circlet band */}
    <path
      d="M 36.4 36.0 Q 50 39.2 63.6 36.0"
      fill="none"
      stroke={m.accent}
      strokeOpacity="0.76"
      strokeWidth="1.65"
    />
    {[42, 46, 50, 54, 58].map((cx) => (
      <circle
        key={cx}
        cx={cx}
        cy={cx === 50 ? 37.5 : cx === 46 || cx === 54 ? 37.2 : 36.6}
        r={cx === 50 ? 1.55 : 1.05}
        fill={m.accentHi}
        stroke={m.stroke}
        strokeWidth="0.45"
      />
    ))}

    {/* 5 gleaming spherical coronet finials seated directly on spires */}
    {[
      { cx: 24.4, cy: 23.0, r: 3.15 },
      { cx: 35.8, cy: 17.1, r: 3.3 },
      { cx: 50.0, cy: 13.0, r: 3.85 },
      { cx: 64.2, cy: 17.1, r: 3.3 },
      { cx: 75.6, cy: 23.0, r: 3.15 },
    ].map((orb, idx) => (
      <g key={idx}>
        <circle
          cx={orb.cx}
          cy={orb.cy}
          r={orb.r}
          fill={`url(#${id}-sphere-accent)`}
          stroke={m.stroke}
          strokeWidth="0.9"
        />
        <circle
          cx={orb.cx - orb.r * 0.32}
          cy={orb.cy - orb.r * 0.34}
          r={orb.r * 0.3}
          fill="#FFFFFF"
          opacity={isWhite ? 0.86 : 0.68}
        />
      </g>
    ))}
    {m.isCrystal && (
      <path d="M 50 18 L 44.5 29.5 L 50 37 L 55.5 29.5 Z" fill="#FFFFFF" fillOpacity="0.18" />
    )}
  </g>
);

const RookPiece: React.FC<{ id: string; m: MaterialColors }> = ({ id, m }) => (
  <g>
    <StauntonBase id={id} m={m} widthScale={0.96} topY={72.5} />

    {/* Solid tapered architectural tower column */}
    <path
      d="M 35.8 41.4
         C 35.6 52.8, 34.4 64.2, 30.8 73.6
         Q 50 77.6 69.2 73.6
         C 65.6 64.2, 64.4 52.8, 64.2 41.4
         Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Subtle horizontal lathe rings */}
    <path d="M 35.3 51.0 Q 50 53.4 64.7 51.0" fill="none" stroke={m.deep} strokeOpacity="0.22" strokeWidth="0.85" />
    <path d="M 34.2 62.0 Q 50 64.6 65.8 62.0" fill="none" stroke={m.deep} strokeOpacity="0.22" strokeWidth="0.85" />
    {/* Soft cylindrical gloss sheen */}
    <path
      d="M 40.0 43.4 C 39.6 53.8, 38.6 63.8, 36.0 72.2"
      fill="none"
      stroke={m.hi}
      strokeOpacity="0.34"
      strokeWidth="5.8"
      strokeLinecap="round"
    />
    <path
      d="M 40.4 43.6 C 40.0 53.8, 39.0 63.8, 36.4 72.2"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.54}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M 62.2 43.2 C 62.6 53.8, 63.8 63.8, 66.8 72.0"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.72}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {/* Deep AO shadow directly beneath corbelled cornice */}
    <path
      d="M 35.6 42.0 Q 50 45.2 64.4 42.0"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.68"
      strokeWidth="2.9"
    />

    {/* Corbelled overhanging parapet ledge */}
    <path
      d="M 28.0 35.0
         C 29.5 39.2, 32.6 41.2, 35.6 42.2
         Q 50 45.6 64.4 42.2
         C 67.4 41.2, 70.5 39.2, 72.0 35.0
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="1.05"
      strokeLinejoin="round"
    />
    <path
      d="M 30.8 37.6 Q 50 40.8 69.2 37.6"
      fill="none"
      stroke={m.accent}
      strokeOpacity="0.68"
      strokeWidth="1.4"
    />

    {/* Dark recessed interior turret parapet behind front crenels */}
    <path
      d="M 29.2 26.2 Q 50 23.0 70.8 26.2 L 70.8 34.8 Q 50 37.8 29.2 34.8 Z"
      fill={m.deep}
      stroke={m.stroke}
      strokeWidth="0.9"
    />

    {/* Clean architectural curved battlement turret with 4 bold bevelled merlons */}
    <path
      d="M 27.6 24.4
         L 34.0 25.0
         L 34.0 29.8
         L 40.4 30.1
         L 40.4 23.8
         L 46.8 23.6
         L 46.8 30.0
         L 53.2 30.0
         L 53.2 23.6
         L 59.6 23.8
         L 59.6 30.1
         L 66.0 29.8
         L 66.0 25.0
         L 72.4 24.4
         L 71.8 35.6
         Q 50 38.8 28.2 35.6
         Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Crisp top bevels on merlons */}
    <path
      d="M 28.4 25.0 L 33.2 25.5 M 41.2 24.4 L 46.0 24.2 M 54.0 24.2 L 58.8 24.4 M 66.8 25.5 L 71.6 25.0"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.68}
      strokeWidth="1.15"
      strokeLinecap="round"
    />
    <path
      d="M 33.4 31.0 L 33.6 35.0 M 41.8 25.2 L 41.8 35.8"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.5}
      strokeWidth="2.0"
      strokeLinecap="round"
    />

    {/* Clean recessed arched arrow-slit window */}
    <path
      d="M 47.8 49.4 Q 50 47.0 52.2 49.4 L 52.2 57.2 Q 50 58.0 47.8 57.2 Z"
      fill={m.crevice}
      fillOpacity="0.68"
      stroke={m.accent}
      strokeOpacity="0.4"
      strokeWidth="0.7"
    />
  </g>
);

const BishopPiece: React.FC<{ id: string; m: MaterialColors; isWhite: boolean }> = ({ id, m, isWhite }) => (
  <g>
    <StauntonBase id={id} m={m} widthScale={0.94} topY={72.5} />

    {/* Tall slender Staunton shaft */}
    <path
      d="M 42.4 47.0
         C 42.2 55.6, 39.2 65.4, 31.8 73.6
         Q 50 77.5 68.2 73.6
         C 60.8 65.4, 57.8 55.6, 57.6 47.0
         Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.08"
      strokeLinejoin="round"
    />
    <path
      d="M 44.8 49.0 C 44.4 56.5, 42.0 64.8, 36.8 72.1"
      fill="none"
      stroke={m.hi}
      strokeOpacity={isWhite ? 0.35 : 0.28}
      strokeWidth="4.8"
      strokeLinecap="round"
    />
    <path
      d="M 45.2 49.2 C 44.8 56.5, 42.4 64.8, 37.6 72.1"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.56}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M 56.5 49.0 C 57.0 56.5, 59.8 64.8, 65.2 72.0"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.72}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M 42.2 47.8 Q 50 50.4 57.8 47.8"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.65"
      strokeWidth="2.4"
    />

    {/* Classic twin collar ring beneath mitre */}
    <path
      d="M 35.6 43.2
         C 34.2 44.6, 35.0 46.8, 38.0 47.6
         Q 50 50.4 62.0 47.6
         C 65.0 46.8, 65.8 44.6, 64.4 43.2
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="1.0"
    />
    <path
      d="M 37.8 40.4
         C 36.6 41.3, 36.6 42.9, 38.6 43.6
         Q 50 46.4 61.4 43.6
         C 63.4 42.9, 63.4 41.3, 62.2 40.4
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="0.92"
    />
    <path
      d="M 39.2 42.6 Q 50 45.2 60.8 42.6"
      fill="none"
      stroke={`url(#${id}-gloss)`}
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* Sculpted pointed ovoid bishop mitre */}
    <path
      d="M 50 18.6
         C 41.0 24.4, 34.2 31.8, 36.2 39.4
         C 37.2 42.6, 43.2 43.8, 50 43.8
         C 56.8 43.8, 62.8 42.6, 63.8 39.4
         C 65.8 31.8, 59.0 24.4, 50 18.6 Z"
      fill={`url(#${id}-sphere)`}
      stroke={m.stroke}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Mitre lower accent trim */}
    <path
      d="M 37.4 40.2 Q 50 43.0 62.6 40.2"
      fill="none"
      stroke={m.accent}
      strokeOpacity="0.68"
      strokeWidth="1.4"
    />
    {/* Soft glossy sheen along left cheek of mitre */}
    <path
      d="M 46.0 23.4 C 41.6 27.8, 39.2 32.8, 40.2 37.6"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.56}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M 56.2 25.0 C 59.6 29.0, 61.6 33.4, 60.8 38.2"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.7}
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* Iconic carved diagonal mitre cleft with inner bevel */}
    <path
      d="M 59.0 25.2 L 50.0 34.2 L 47.9 32.3 L 56.7 23.5 Z"
      fill={m.crevice}
      fillOpacity="0.9"
      stroke={m.stroke}
      strokeWidth="0.65"
      strokeLinejoin="round"
    />
    <path
      d="M 50.1 34.1 L 58.9 25.3"
      fill="none"
      stroke={m.accentHi}
      strokeOpacity="0.62"
      strokeWidth="0.85"
      strokeLinecap="round"
    />

    {/* Turned small neck collar + glossy finial orb */}
    <ellipse cx="50" cy="18.7" rx="3.4" ry="1.4" fill={`url(#${id}-ring)`} stroke={m.stroke} strokeWidth="0.8" />
    <circle
      cx="50"
      cy="14.4"
      r="4.0"
      fill={`url(#${id}-sphere-accent)`}
      stroke={m.stroke}
      strokeWidth="0.98"
    />
    <circle
      cx="48.5"
      cy="12.9"
      r="1.3"
      fill="#FFFFFF"
      opacity={isWhite ? 0.88 : 0.68}
    />
    {m.isCrystal && (
      <path d="M 50 20 L 43 32 L 50 42 L 57 32 Z" fill="#FFFFFF" fillOpacity="0.16" />
    )}
  </g>
);

const KnightPiece: React.FC<{ id: string; m: MaterialColors; isWhite: boolean }> = ({ id, m, isWhite }) => (
  <g>
    <StauntonBase id={id} m={m} widthScale={0.98} topY={72.5} />

    {/* Far ear (slightly behind & darker for genuine 3D head depth) */}
    <path
      d="M 43.2 21.8 L 38.6 15.0 Q 43.8 16.4 47.4 21.2 Z"
      fill={m.shade}
      stroke={m.stroke}
      strokeWidth="0.95"
      strokeLinejoin="round"
    />

    {/* Main sculpted Staunton stallion silhouette */}
    <path
      d="M 30.8 73.8
         C 31.4 63.2, 37.8 54.4, 42.4 48.0
         C 45.2 44.0, 44.6 40.4, 42.4 39.8
         C 39.6 41.2, 35.4 45.4, 31.4 48.8
         C 27.6 52.0, 22.8 51.4, 21.2 47.8
         C 20.2 45.4, 20.8 42.6, 22.8 40.8
         L 28.6 34.0
         C 30.8 31.4, 32.8 27.2, 36.2 24.2
         C 39.2 21.6, 43.0 20.4, 46.8 20.2
         L 48.8 14.2
         Q 53.0 16.8, 54.4 22.2
         C 61.8 25.0, 68.0 31.6, 70.8 41.2
         C 73.6 50.6, 72.4 62.2, 69.2 73.8
         Q 50 77.6 30.8 73.8 Z"
      fill={`url(#${id}-knight)`}
      stroke={m.stroke}
      strokeWidth="1.15"
      strokeLinejoin="round"
      strokeLinecap="round"
    />

    {/* Sculpted layered flowing mane along back crest */}
    <path
      d="M 52.8 22.4
         C 59.8 25.6, 65.4 32.6, 68.2 41.6
         C 70.8 50.0, 70.4 60.4, 67.8 71.8
         L 62.4 72.2
         C 64.8 60.2, 64.6 49.4, 61.6 40.6
         C 58.8 32.6, 54.8 26.8, 50.0 23.8 Z"
      fill={m.shade}
      fillOpacity="0.48"
    />
    {[
      'M 54.4 24.8 C 59.8 26.8, 63.6 30.6, 65.8 34.8',
      'M 57.2 31.2 C 62.4 33.4, 66.2 37.8, 68.4 42.8',
      'M 59.4 39.2 C 64.4 41.6, 68.0 46.2, 69.8 51.4',
      'M 60.6 48.0 C 65.2 50.6, 68.4 55.2, 69.4 60.8',
      'M 60.2 57.4 C 64.4 60.0, 67.0 64.6, 67.6 69.6',
    ].map((d, i) => (
      <path
        key={i}
        d={d}
        fill="none"
        stroke={m.crevice}
        strokeOpacity="0.52"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    ))}
    {[
      'M 54.0 26.0 C 59.0 28.0, 62.8 31.6, 64.8 35.4',
      'M 56.6 32.4 C 61.4 34.6, 65.2 38.8, 67.2 43.4',
      'M 58.8 40.4 C 63.4 42.8, 66.8 47.2, 68.6 52.0',
      'M 59.8 49.4 C 64.0 51.8, 67.0 56.2, 68.0 61.2',
    ].map((d, i) => (
      <path
        key={i}
        d={d}
        fill="none"
        stroke={m.rim}
        strokeOpacity={m.rimOpacity * 0.72}
        strokeWidth="0.95"
        strokeLinecap="round"
      />
    ))}

    {/* Broad sculpted jaw & cheek muscle shadow facet */}
    <path
      d="M 41.8 39.8
         C 46.8 38.8, 50.6 35.4, 51.4 31.2
         C 51.8 36.2, 48.8 41.6, 44.2 45.2
         C 42.8 43.2, 42.2 41.4, 41.8 39.8 Z"
      fill={m.deep}
      fillOpacity="0.44"
    />
    {/* Soft sculpted cheekbone contour highlight */}
    <path
      d="M 38.4 38.4 C 42.6 37.2, 46.0 34.6, 47.6 31.2"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.36}
      strokeWidth="2.0"
      strokeLinecap="round"
    />
    {/* Soft chest/shoulder highlight curve */}
    <path
      d="M 47.8 44.0 C 43.2 51.0, 38.4 59.8, 36.4 71.2"
      fill="none"
      stroke={m.hi}
      strokeOpacity={isWhite ? 0.34 : 0.28}
      strokeWidth="5.4"
      strokeLinecap="round"
    />
    <path
      d="M 47.8 44.0 C 43.4 51.0, 38.6 59.8, 36.8 71.2"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.56}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Bridge of nose & forehead highlight */}
    <path
      d="M 45.4 22.8 C 39.4 25.0, 35.0 29.8, 30.8 36.0 C 28.4 39.4, 25.4 42.2, 23.6 44.2"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.58}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Inner near ear bevel */}
    <path
      d="M 48.2 21.2 L 49.4 16.2 Q 52.0 18.6 52.8 22.0 Z"
      fill={m.deep}
      fillOpacity="0.34"
    />

    {/* Carved royal accent collar curve near chest base */}
    <path
      d="M 33.4 71.0 Q 50 74.6 66.8 71.0"
      fill="none"
      stroke={m.accent}
      strokeOpacity="0.54"
      strokeWidth="1.25"
    />

    {/* Defined sculpted nostril, muzzle & mouth crease */}
    <ellipse cx="26.2" cy="45.0" rx="1.6" ry="2.2" transform="rotate(-24 26.2 45.0)" fill={m.crevice} fillOpacity="0.86" />
    <path
      d="M 21.8 48.4 C 24.4 49.6, 27.6 48.8, 30.6 46.8"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.76"
      strokeWidth="1.1"
      strokeLinecap="round"
    />

    {/* Sculpted expressive almond eye with brow ridge */}
    <path
      d="M 35.6 29.8 Q 39.6 26.8 43.2 28.8"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.68"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <ellipse cx="39.4" cy="30.6" rx="2.7" ry="1.65" transform="rotate(-14 39.4 30.6)" fill={m.crevice} />
    <circle cx="38.8" cy="30.4" r="1.05" fill={m.accentHi} opacity={isWhite ? 0.85 : 0.94} />
    <circle cx="38.4" cy="30.1" r="0.45" fill="#FFFFFF" />
  </g>
);

const PawnPiece: React.FC<{ id: string; m: MaterialColors; isWhite: boolean }> = ({ id, m, isWhite }) => (
  <g>
    <StauntonBase id={id} m={m} widthScale={0.86} topY={73.0} />

    {/* Classic flared Staunton pawn stem */}
    <path
      d="M 43.0 52.8
         C 42.6 59.8, 39.8 66.8, 33.4 74.0
         Q 50 77.6 66.6 74.0
         C 60.2 66.8, 57.4 59.8, 57.0 52.8
         Z"
      fill={`url(#${id}-cyl)`}
      stroke={m.stroke}
      strokeWidth="1.08"
      strokeLinejoin="round"
    />
    <path
      d="M 45.2 54.6 C 44.6 60.6, 42.4 66.8, 37.6 72.5"
      fill="none"
      stroke={m.hi}
      strokeOpacity={isWhite ? 0.36 : 0.28}
      strokeWidth="4.8"
      strokeLinecap="round"
    />
    <path
      d="M 45.6 54.8 C 45.0 60.6, 42.8 66.8, 38.4 72.5"
      fill="none"
      stroke={m.spec}
      strokeOpacity={m.sheenOpacity * 0.56}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M 55.8 54.8 C 56.4 60.6, 58.8 66.8, 63.8 72.4"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.72}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M 42.8 53.4 Q 50 56.0 57.2 53.4"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.65"
      strokeWidth="2.3"
    />

    {/* Pronounced turned collar disc */}
    <path
      d="M 36.6 48.2
         C 35.0 49.8, 35.8 52.2, 38.8 53.0
         Q 50 55.8 61.2 53.0
         C 64.2 52.2, 65.0 49.8, 63.4 48.2
         Z"
      fill={`url(#${id}-ring)`}
      stroke={m.stroke}
      strokeWidth="1.0"
    />
    <path
      d="M 38.4 51.0 Q 50 53.8 61.6 51.0"
      fill="none"
      stroke={`url(#${id}-gloss)`}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M 40.2 49.4 Q 50 51.8 59.8 49.4"
      fill="none"
      stroke={m.accent}
      strokeOpacity="0.54"
      strokeWidth="1.0"
    />

    {/* Glossy sculpted spherical head with off-center 3D radial shading */}
    <circle
      cx="50"
      cy="38.2"
      r="11.6"
      fill={`url(#${id}-sphere)`}
      stroke={m.stroke}
      strokeWidth="1.1"
    />
    {/* Soft ambient occlusion hugging collar base */}
    <path
      d="M 42.2 47.4 Q 50 50.6 57.8 47.4"
      fill="none"
      stroke={m.crevice}
      strokeOpacity="0.46"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    {/* Primary softbox specular glint */}
    <ellipse
      cx="45.2"
      cy="33.4"
      rx="3.3"
      ry="2.1"
      transform="rotate(-32 45.2 33.4)"
      fill="#FFFFFF"
      opacity={isWhite ? 0.85 : 0.62}
    />
    <circle
      cx="44.2"
      cy="32.4"
      r="1.1"
      fill="#FFFFFF"
      opacity={isWhite ? 0.95 : 0.78}
    />
    {/* Subtle lower-right bounced light crescent */}
    <path
      d="M 52.4 47.6 A 9.8 9.8 0 0 0 59.6 40.2"
      fill="none"
      stroke={m.rim}
      strokeOpacity={m.rimOpacity * 0.68}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
  </g>
);

/* -------------------------------------------------------------------------- */
/* Public Component                                                           */
/* -------------------------------------------------------------------------- */

export const RoyalChessPiece: React.FC<PieceProps> = ({
  piece,
  pieceSet = 'royal-gold',
  className = 'w-full h-full',
}) => {
  const reactId = useId();
  const isWhite = piece[0] === 'w';
  const type = piece[1]?.toUpperCase();
  const palette = getPiecePalette(pieceSet);
  const m = deriveMaterial(palette, isWhite, pieceSet);
  // Include palette, color, piece type & React instance ID to guarantee zero gradient collisions
  const uid = `sh3d-${pieceSet}-${isWhite ? 'w' : 'b'}-${type}-${reactId.replace(/[:]/g, '')}`;

  const dropShadow = isWhite
    ? 'drop-shadow(0 3px 3px rgba(0,0,0,0.48))'
    : 'drop-shadow(0 3px 3.5px rgba(0,0,0,0.62))';

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={{ filter: dropShadow, overflow: 'visible' }}
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
    >
      <defs>
        {/* Cylindrical horizontal lathe gradient: rim -> specular -> mid -> core shadow -> bounce rim */}
        <linearGradient id={`${uid}-cyl`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={m.shade} />
          <stop offset="16%" stopColor={m.lit} />
          <stop offset="30%" stopColor={m.hi} />
          <stop offset="48%" stopColor={m.mid} />
          <stop offset="76%" stopColor={m.shade} />
          <stop offset="91%" stopColor={m.deep} />
          <stop offset="100%" stopColor={m.rim} />
        </linearGradient>

        {/* Slightly steeper metallic/beveled ring gradient for collars & torus base */}
        <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="12%">
          <stop offset="0%" stopColor={m.deep} />
          <stop offset="14%" stopColor={m.lit} />
          <stop offset="32%" stopColor={m.hi} />
          <stop offset="56%" stopColor={m.mid} />
          <stop offset="82%" stopColor={m.deep} />
          <stop offset="100%" stopColor={m.rim} />
        </linearGradient>

        {/* Diagonal sculptural shading tailored for the carved Knight */}
        <linearGradient id={`${uid}-knight`} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor={m.hi} />
          <stop offset="28%" stopColor={m.lit} />
          <stop offset="54%" stopColor={m.mid} />
          <stop offset="80%" stopColor={m.shade} />
          <stop offset="94%" stopColor={m.deep} />
          <stop offset="100%" stopColor={m.rim} />
        </linearGradient>

        {/* 3D sphere shading for Pawn head & Bishop mitre */}
        <radialGradient id={`${uid}-sphere`} cx="34%" cy="28%" r="72%" fx="30%" fy="24%">
          <stop offset="0%" stopColor={m.spec} />
          <stop offset="20%" stopColor={m.hi} />
          <stop offset="46%" stopColor={m.mid} />
          <stop offset="78%" stopColor={m.shade} />
          <stop offset="95%" stopColor={m.deep} />
          <stop offset="100%" stopColor={m.rim} />
        </radialGradient>

        {/* Accent / metallic jewel gradient */}
        <linearGradient id={`${uid}-accent`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={m.accentHi} />
          <stop offset="46%" stopColor={m.accent} />
          <stop offset="100%" stopColor={m.accentLo} />
        </linearGradient>

        {/* Radial sphere accent for Queen pearls & Bishop finial */}
        <radialGradient id={`${uid}-sphere-accent`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor={m.accentHi} />
          <stop offset="45%" stopColor={m.accent} />
          <stop offset="100%" stopColor={m.accentLo} />
        </radialGradient>

        {/* Soft specular fade ribbon */}
        <linearGradient id={`${uid}-gloss`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={m.sheenOpacity * 0.72} />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity={m.sheenOpacity * 0.25} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {type === 'K' && <KingPiece id={uid} m={m} isWhite={isWhite} />}
      {type === 'Q' && <QueenPiece id={uid} m={m} isWhite={isWhite} />}
      {type === 'R' && <RookPiece id={uid} m={m} />}
      {type === 'B' && <BishopPiece id={uid} m={m} isWhite={isWhite} />}
      {type === 'N' && <KnightPiece id={uid} m={m} isWhite={isWhite} />}
      {type === 'P' && <PawnPiece id={uid} m={m} isWhite={isWhite} />}
    </svg>
  );
};
