import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Home, Coins, TrendingUp, TrendingDown, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/i18n';

interface GameResultModalProps {
  open: boolean;
  outcome: 'win' | 'loss' | 'draw';
  reason: string;
  eloChange?: number;
  newElo?: number;
  coinsEarned?: number;
  newlyUnlocked?: { achievementId: string; name: string; coinReward: number }[];
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const GameResultModal: React.FC<GameResultModalProps> = ({
  open,
  outcome,
  reason,
  eloChange,
  newElo,
  coinsEarned,
  newlyUnlocked = [],
  onPlayAgain,
  onMainMenu,
}) => {
  const { settings } = useAuth();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.86, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            data-keep-dark="true"
            className="relative w-full max-w-[340px] sm:max-w-sm max-h-[92dvh] overflow-y-auto rounded-3xl text-center shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_40px_rgba(221,170,67,0.28)]"
            style={{
              background: 'linear-gradient(180deg, #2C0D08 0%, #190604 100%)',
              border: '2px solid #DDAA43',
            }}
          >
            {/* Celebration embers on victory */}
            {outcome === 'win' && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
                {Array.from({ length: 18 }).map((_, i) => (
                  <motion.span
                    key={i}
                    initial={{ y: 320, x: (i * 25) % 360, opacity: 1 }}
                    animate={{ y: -30, opacity: 0 }}
                    transition={{
                      duration: 2.2 + (i % 4) * 0.4,
                      repeat: Infinity,
                      delay: i * 0.12,
                    }}
                    className="absolute w-1.5 h-1.5 rounded-full bg-[#FFD978]"
                    style={{ boxShadow: '0 0 8px #FFD978' }}
                  />
                ))}
              </div>
            )}

            {/* Top HD Royal Crest Artwork */}
            {outcome === 'win' || outcome === 'loss' ? (
              <div className="relative w-full overflow-hidden bg-[#2C0D08]">
                <img
                  src={outcome === 'win' ? '/assets/win-crest.png' : '/assets/lose-crest.png'}
                  alt={
                    outcome === 'win'
                      ? t(settings.language, 'youWin')
                      : t(settings.language, 'youLost')
                  }
                  className="w-full max-h-[38dvh] block object-cover object-center"
                />
                {/* Soft bottom fade into live stats & buttons */}
                <div
                  className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
                  style={{
                    background: 'linear-gradient(180deg, transparent 0%, #260B07 100%)',
                  }}
                />
                {settings.language !== 'en' && (
                  <div className="relative z-10 -mt-3 mb-1">
                    <span className="inline-block px-5 py-1 rounded-full border border-[#FFD978]/70 bg-[#3d1109]/95 font-royal text-lg font-extrabold gold-text shadow-lg">
                      {outcome === 'win'
                        ? t(settings.language, 'youWin')
                        : t(settings.language, 'youLost')}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="pt-8 pb-2 px-6">
                <div className="w-20 h-20 rounded-full flex items-center justify-center border-2 border-[#DDAA43] bg-[#310907] mx-auto mb-4 shadow-gold">
                  <Shield className="w-10 h-10 text-[#FFD978]" />
                </div>
                <div
                  className="mx-auto px-8 py-2.5 rounded-md shadow-lg inline-block"
                  style={{
                    background: 'linear-gradient(180deg, #916420 0%, #52340B 100%)',
                    border: '1.5px solid #DDAA43',
                  }}
                >
                  <h2 className="font-royal text-2xl sm:text-3xl font-extrabold gold-text tracking-wide">
                    {t(settings.language, 'drawResult')}
                  </h2>
                </div>
              </div>
            )}

            {/* Live Stats & Interactive Buttons */}
            <div className="relative z-10 px-6 pb-6 pt-2">
              <p className="text-xs sm:text-sm text-[#F4E2B7]/85 mb-4">{reason}</p>

              {(newElo !== undefined || coinsEarned !== undefined) && (
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {newElo !== undefined && (
                    <div className="royal-panel-subtle rounded-xl py-2.5 px-2">
                      <div className="text-[10px] uppercase tracking-wider text-[#DDAA43]">
                        {t(settings.language, 'eloRating')}
                      </div>
                      <div className="font-royal text-lg font-bold text-[#FFF0D0] flex items-center justify-center gap-1.5 mt-0.5">
                        <span>{newElo}</span>
                        {typeof eloChange === 'number' && eloChange !== 0 && (
                          <span
                            className={`text-xs flex items-center ${
                              eloChange > 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {eloChange > 0 ? (
                              <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                            )}
                            {eloChange > 0 ? `+${eloChange}` : eloChange}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {coinsEarned !== undefined && (
                    <div className="royal-panel-subtle rounded-xl py-2.5 px-2">
                      <div className="text-[10px] uppercase tracking-wider text-[#DDAA43]">
                        {t(settings.language, 'royalCoins')}
                      </div>
                      <div className="font-royal text-lg font-bold text-[#FFD978] flex items-center justify-center gap-1.5 mt-0.5">
                        <Coins className="w-4 h-4" />
                        +{coinsEarned}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {newlyUnlocked.length > 0 && (
                <div className="mb-4 space-y-1.5">
                  {newlyUnlocked.map((ach) => (
                    <div
                      key={ach.achievementId}
                      className="text-xs rounded-lg border border-[#FFD978]/50 bg-[#DDAA43]/12 py-1.5 px-3 text-[#FFD978]"
                    >
                      {t(settings.language, 'achievementUnlocked', {
                        name: ach.name,
                        coins: ach.coinReward,
                      })}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  onClick={onPlayAgain}
                  className="royal-btn-primary w-full py-3 rounded-full flex items-center justify-center gap-2 text-base"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t(settings.language, 'playAgain')}
                </button>
                <button
                  onClick={onMainMenu}
                  className="royal-btn-secondary w-full py-2.5 rounded-full flex items-center justify-center gap-2 text-sm"
                >
                  <Home className="w-4 h-4 text-[#FFD978]" />
                  {t(settings.language, 'mainMenu')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
