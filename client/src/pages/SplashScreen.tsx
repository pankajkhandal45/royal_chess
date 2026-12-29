import React from 'react';
import { motion } from 'framer-motion';
import { Crown, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/i18n';

interface SplashScreenProps {
  onEnter: () => void;
}

const DESKTOP_BG = '/assets/Sunset%20Palace%20Chessboard.png';
const MOBILE_BG = '/assets/Crimson%20Palace%20Chessboard%20Sunset.png';

export const SplashScreen: React.FC<SplashScreenProps> = ({ onEnter }) => {
  const { settings } = useAuth();
  const lang = settings.language;
  return (
    <div
      data-keep-dark="true"
      className="fixed inset-0 z-50 h-[100dvh] w-full flex flex-col items-center bg-[#190604] overflow-hidden"
    >
      {/* Desktop / Windows wide background (1672x941) */}
      <img
        src={DESKTOP_BG}
        alt="SHATRANJ Royal Palace Sunset"
        className="hidden md:block absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Mobile / Portrait background (941x1672) */}
      <img
        src={MOBILE_BG}
        alt="SHATRANJ Royal Palace Sunset"
        className="block md:hidden absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Subtle atmospheric vignette that keeps palace & chess pieces bright and unobstructed */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 24%, rgba(25,6,4,0.48) 0%, rgba(25,6,4,0.12) 48%, rgba(18,4,3,0.42) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-56 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(25,6,4,0.58) 0%, transparent 100%)',
        }}
      />

      {/* Positioned cleanly in the upper crimson sky so the palace & chess pieces shine below */}
      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center text-center px-6 pt-14 sm:pt-16 md:pt-12"
      >
        <div className="relative mb-3 sm:mb-4">
          <div className="absolute -inset-2.5 rounded-3xl bg-[#DDAA43]/30 blur-xl animate-pulse" />
          <img
            src="/assets/shatranj-logo.png"
            alt="SHATRANJ Royal Logo"
            className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-24 md:h-24 rounded-2xl border-2 border-[#FFD978] shadow-[0_0_38px_rgba(221,170,67,0.55)] object-cover"
          />
        </div>

        <div className="flex items-center gap-2 text-[#FFD978] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          <Crown className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.35em] font-royal font-semibold">
            {t(lang, 'royalIndianChess')}
          </span>
          <Crown className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>

        <h1 className="font-royal text-5xl sm:text-6xl md:text-7xl font-black gold-text tracking-wider drop-shadow-[0_8px_26px_rgba(0,0,0,0.95)] mt-1">
          {t(lang, 'brand')}
        </h1>

        <p className="font-royal text-xs sm:text-sm md:text-base tracking-[0.38em] text-[#FFF0D0] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] mt-1 mb-5 sm:mb-6">
          — {t(lang, 'tagline')} —
        </p>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          onClick={onEnter}
          className="royal-btn-primary px-9 sm:px-11 py-3 sm:py-3.5 rounded-full text-sm sm:text-base md:text-lg flex items-center gap-2.5 shadow-[0_10px_35px_rgba(0,0,0,0.75)]"
        >
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          {t(lang, 'enterCourt')}
        </motion.button>
      </motion.div>
    </div>
  );
};
