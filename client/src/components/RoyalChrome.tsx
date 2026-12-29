import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Crown,
  Coins,
  Settings,
  ArrowLeft,
  Home,
  Trophy,
  ShoppingBag,
  User,
  Swords,
  Shield,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNavigationGuard } from '../context/NavigationGuardContext';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

export const AVATAR_OPTIONS: { id: string; label: string; emoji: string; ring: string }[] = [
  { id: 'maharaja', label: 'Maharaja', emoji: '👑', ring: 'from-amber-400 to-yellow-700' },
  { id: 'maharani', label: 'Maharani', emoji: '👸', ring: 'from-rose-400 to-amber-600' },
  { id: 'senapati', label: 'Senapati', emoji: '⚔️', ring: 'from-orange-400 to-red-800' },
  { id: 'elephant', label: 'Airavata', emoji: '🐘', ring: 'from-yellow-300 to-amber-700' },
  { id: 'lotus', label: 'Lotus Sage', emoji: '🪷', ring: 'from-pink-300 to-amber-500' },
  { id: 'tiger', label: 'Royal Tiger', emoji: '🐅', ring: 'from-amber-300 to-orange-800' },
  { id: 'shield', label: 'Palace Guard', emoji: '🛡️', ring: 'from-yellow-500 to-stone-700' },
  { id: 'bot', label: 'Automaton', emoji: '🤖', ring: 'from-slate-300 to-amber-500' },
];

export const RoyalAvatar: React.FC<{ avatar?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }> = ({
  avatar = 'maharaja',
  size = 'md',
}) => {
  const found = AVATAR_OPTIONS.find((a) => a.id === avatar) || AVATAR_OPTIONS[0];
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-base'
      : size === 'lg'
      ? 'w-14 h-14 text-2xl'
      : size === 'xl'
      ? 'w-20 h-20 text-4xl'
      : 'w-10 h-10 text-xl';

  return (
    <div
      data-keep-dark="true"
      className={`${dims} rounded-full p-[2px] bg-gradient-to-br ${found.ring} shrink-0 shadow-md`}
    >
      <div className="w-full h-full rounded-full bg-[#2b0907] flex items-center justify-center">
        <span>{found.emoji}</span>
      </div>
    </div>
  );
};

export const GoldParticles: React.FC<{ count?: number }> = ({ count = 20 }) => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="ember absolute rounded-full bg-[#FFD978]"
          style={{
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            left: `${(i * 19.3) % 100}%`,
            top: `${(i * 29.7) % 100}%`,
            animationDelay: `${(i * 0.43) % 5}s`,
            animationDuration: `${5 + (i % 5)}s`,
            boxShadow: '0 0 8px rgba(255,217,120,0.85)',
            opacity: 0.4,
          }}
        />
      ))}
    </div>
  );
};

export const RoyalNavbar: React.FC<{ title?: string; showBack?: boolean; backTo?: string }> = ({
  title,
  showBack = false,
  backTo = '/',
}) => {
  const { user, settings } = useAuth();
  const { navigateSafe } = useNavigationGuard();
  const lang = settings.language;

  return (
    <header className="royal-header sticky top-0 z-30 border-b border-[#DDAA43]/35 bg-[#190604]/88 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {showBack && (
            <button
              onClick={() => {
                royalAudio.click();
                navigateSafe(backTo);
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#DDAA43]/60 bg-[#310907] flex items-center justify-center text-[#FFD978] hover:border-[#FFD978] transition shrink-0"
              aria-label="Go Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <Link
            to="/"
            onClick={() => royalAudio.click()}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0"
          >
            <img
              src="/assets/shatranj-logo.png"
              alt="SHATRANJ Logo"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#DDAA43]/70 object-cover shadow-gold"
            />
            <div className="hidden sm:block leading-tight">
              <div className="font-royal text-lg font-bold gold-text tracking-wider">
                {t(lang, 'brand')}
              </div>
              <div className="text-[10px] text-[#DDAA43]/85 tracking-[0.22em] uppercase">
                {t(lang, 'tagline')}
              </div>
            </div>
          </Link>
          {title && (
            <>
              <span className="hidden md:inline-block h-6 w-px bg-[#DDAA43]/35 mx-1" />
              <span className="font-royal text-xs sm:text-sm md:text-base text-[#FFD978] truncate max-w-[130px] sm:max-w-[240px] md:max-w-none">
                {title}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {user ? (
            <>
              <Link
                to="/shop"
                onClick={() => royalAudio.click()}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-full border border-[#DDAA43]/60 bg-[#310907]/90 text-[#FFD978] text-[11px] sm:text-sm font-semibold hover:border-[#FFD978] transition"
                title="Royal Coins Balance"
              >
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFD978]" />
                <span>{user.royalCoins.toLocaleString()}</span>
              </Link>
              <Link
                to="/profile"
                onClick={() => royalAudio.click()}
                className="flex items-center gap-2 pr-0.5 sm:pr-3 py-0.5 sm:py-1 pl-0.5 sm:pl-1 rounded-full border border-[#DDAA43]/50 bg-[#310907]/85 hover:border-[#FFD978] transition"
              >
                <RoyalAvatar avatar={user.avatar} size="sm" />
                <div className="hidden md:block leading-tight">
                  <div className="text-xs font-semibold text-[#FFF0D0]">{user.username}</div>
                  <div className="text-[10px] text-[#DDAA43] flex items-center gap-1">
                    <Crown className="w-2.5 h-2.5" /> {user.elo}
                  </div>
                </div>
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => royalAudio.click()}
                  className="px-2.5 py-1.5 rounded-full border border-[#FFD978] bg-[#590D0D] text-[#FFD978] text-[11px] font-royal font-bold flex items-center gap-1 hover:bg-[#7A1212] transition"
                  title="Admin Panel"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t(lang, 'admin')}</span>
                </Link>
              )}
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => royalAudio.click()}
              className="royal-btn-primary px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-sm whitespace-nowrap"
            >
              {t(lang, 'signIn')}
            </Link>
          )}
          <Link
            to="/settings"
            onClick={() => royalAudio.click()}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#DDAA43]/55 bg-[#310907]/90 flex items-center justify-center text-[#FFD978] hover:border-[#FFD978] hover:rotate-45 transition-all"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
};

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const { settings } = useAuth();
  const lang = settings.language;
  const items = [
    { to: '/', label: t(lang, 'menu'), icon: Home },
    { to: '/online', label: t(lang, 'online'), icon: Swords },
    { to: '/shop', label: t(lang, 'shop'), icon: ShoppingBag },
    { to: '/leaderboard', label: t(lang, 'ranks'), icon: Trophy },
    { to: '/profile', label: t(lang, 'profile'), icon: User },
  ];

  return (
    <nav className="royal-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#DDAA43]/40 bg-[#190604]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 min-h-[58px] py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => royalAudio.click()}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] transition ${
                active ? 'text-[#FFD978]' : 'text-[#F4E2B7]/65'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'drop-shadow-[0_0_6px_rgba(255,217,120,0.8)]' : ''}`} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export const RoyalToast: React.FC = () => {
  const { toast } = useAuth();
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          className={`royal-toast fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full border shadow-2xl flex items-center gap-2 text-sm font-medium backdrop-blur-md ${
            toast.type === 'error' ? 'royal-toast-error' : ''
          }`}
          style={{
            background:
              toast.type === 'error'
                ? 'rgba(110, 18, 18, 0.95)'
                : 'rgba(49, 14, 9, 0.96)',
            borderColor: toast.type === 'error' ? '#F87171' : '#FFD978',
            color: toast.type === 'error' ? '#FEE2E2' : '#FFD978',
          }}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : toast.type === 'coin' ? (
            <Coins className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const OrnamentalDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center gap-3 my-4">
    <div className="flex-1 h-px bg-gradient-to-r from-transparent to-[#DDAA43]/75" />
    {label ? (
      <span className="font-royal text-xs uppercase tracking-[0.25em] text-[#FFD978]">
        {label}
      </span>
    ) : (
      <Crown className="w-4 h-4 text-[#DDAA43]" />
    )}
    <div className="flex-1 h-px bg-gradient-to-l from-transparent to-[#DDAA43]/75" />
  </div>
);

export const ElephantsFooterBanner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`relative w-full overflow-hidden rounded-xl border border-[#DDAA43]/35 ${className}`}>
    <img
      src="/assets/elephants-banner.png"
      alt="Royal Indian Palace and Elephants"
      className="w-full h-24 sm:h-28 object-cover opacity-90"
    />
    <div
      className="elephants-fade absolute inset-0 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(25,6,4,0.65) 0%, transparent 32%, transparent 72%, rgba(25,6,4,0.85) 100%)',
      }}
    />
  </div>
);
