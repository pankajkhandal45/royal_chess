import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Globe,
  Bot,
  Users,
  Trophy,
  Crown,
  ShoppingBag,
  User,
  Settings,
  Award,
  History,
  Coins,
  Gift,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoyalNavbar, MobileBottomNav, GoldParticles, ElephantsFooterBanner } from '../components/RoyalChrome';
import { t } from '../utils/i18n';
import { royalAudio } from '../utils/audio';
import { apiRequest } from '../services/api';

export const MainMenuPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, settings, logout, setUserDirect, showToast } = useAuth();

  const handleDailyReward = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiRequest('/users/daily-reward', { method: 'POST' });
      setUserDirect(res.user);
      royalAudio.coin();
      showToast(t(settings.language, 'dailyRewardClaimed', { reward: res.reward }), 'coin');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const lang = settings.language;
  const mainButtons = [
    {
      label: t(lang, 'playOnline'),
      subtitle: t(lang, 'playOnlineSub'),
      icon: Globe,
      to: '/online',
      primary: true,
    },
    {
      label: t(lang, 'playComputer'),
      subtitle: t(lang, 'playComputerSub'),
      icon: Bot,
      to: '/computer',
    },
    {
      label: t(lang, 'twoPlayer'),
      subtitle: t(lang, 'twoPlayerSub'),
      icon: Users,
      to: '/two-player',
    },
    {
      label: t(lang, 'tournament'),
      subtitle: t(lang, 'tournamentSub'),
      icon: Crown,
      to: '/tournaments',
    },
    {
      label: t(lang, 'leaderboard'),
      subtitle: t(lang, 'leaderboardSub'),
      icon: Trophy,
      to: '/leaderboard',
    },
    {
      label: t(lang, 'shop'),
      subtitle: t(lang, 'shopSub'),
      icon: ShoppingBag,
      to: '/shop',
    },
    {
      label: t(lang, 'profile'),
      subtitle: t(lang, 'profileSub'),
      icon: User,
      to: '/profile',
    },
    {
      label: t(lang, 'settings'),
      subtitle: t(lang, 'settingsSub'),
      icon: Settings,
      to: '/settings',
    },
  ];

  return (
    <div className="min-h-[100dvh] royal-mandala-bg relative pb-24 md:pb-10 flex flex-col">
      <GoldParticles count={22} />

      {/* Atmospheric Palace Sunset Background (Desktop & Mobile) */}
      <div className="menu-hero-backdrop fixed inset-0 pointer-events-none z-0">
        <img
          src="/assets/Sunset%20Palace%20Chessboard.png"
          alt=""
          className="hidden md:block w-full h-full object-cover object-center opacity-[0.34]"
        />
        <img
          src="/assets/Crimson%20Palace%20Chessboard%20Sunset.png"
          alt=""
          className="block md:hidden w-full h-full object-cover object-center opacity-[0.34]"
        />
        <div
          className="menu-hero-overlay absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(25,6,4,0.82) 0%, rgba(49,9,7,0.62) 45%, rgba(25,6,4,0.88) 100%)',
          }}
        />
      </div>

      <RoyalNavbar />

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 pt-6 pb-8">
        {/* Hero Centerpiece matching Panel 2 of reference */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center flex flex-col items-center mb-7 sm:mb-9"
        >
          <div className="relative mb-3 w-full max-w-2xl lg:max-w-3xl">
            <img
              src={
                settings.darkMode
                  ? '/assets/hero.jpeg'
                  : '/assets/Majestic%20Golden%20Chess%20Kings.png'
              }
              alt="SHATRANJ Royal Hero Banner"
              className="w-full aspect-[16/9] max-h-[260px] sm:max-h-[320px] md:max-h-[360px] object-cover object-center rounded-3xl border-2 border-[#DDAA43]/75 shadow-[0_22px_60px_rgba(0,0,0,0.82),0_0_32px_rgba(221,170,67,0.22)]"
            />
            <div
              className="absolute inset-0 rounded-3xl pointer-events-none"
              style={{
                background: settings.darkMode
                  ? 'linear-gradient(180deg, rgba(25,6,4,0.06) 0%, transparent 55%, rgba(25,6,4,0.78) 100%)'
                  : 'linear-gradient(180deg, rgba(251,243,228,0.04) 0%, transparent 65%, rgba(251,243,228,0.32) 100%)',
              }}
            />
            <img
              src="/assets/shatranj-logo.png"
              alt="Shatranj Emblem"
              className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-[#FFD978] shadow-gold-strong object-cover"
            />
          </div>

          <h1 className="mt-7 font-royal text-4xl sm:text-6xl font-black gold-text tracking-wider">
            {t(lang, 'brand')}
          </h1>
          <p className="font-royal text-xs sm:text-sm tracking-[0.38em] text-[#F4E2B7]/90 uppercase mt-1">
            — {t(lang, 'tagline')} —
          </p>

          {/* Quick user status / daily reward pill */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={handleDailyReward}
              className="px-4 py-1.5 rounded-full border border-[#FFD978]/65 bg-[#590D0D]/80 hover:bg-[#7A1212] text-[#FFD978] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Gift className="w-3.5 h-3.5" />
              {t(lang, 'dailyRewardBtn')}
            </button>
            {user && (
              <span className="px-3.5 py-1.5 rounded-full border border-[#DDAA43]/40 bg-[#2b0907]/90 text-xs text-[#F4E2B7] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-[#FFD978]" />
                {t(lang, 'coinsAndTitle', {
                  coins: user.royalCoins.toLocaleString(),
                  title: user.title,
                })}
              </span>
            )}
          </div>
        </motion.div>

        {/* Primary 8 Navigation Buttons — balanced 3-col layout (zero orphans, zero truncation) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 max-w-5xl mx-auto">
          {mainButtons.map((btn, idx) => {
            const Icon = btn.icon;
            return (
              <motion.button
                key={btn.to}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.32 }}
                onClick={() => {
                  royalAudio.click();
                  navigate(btn.to);
                }}
                className={`group rounded-2xl p-4 sm:p-5 text-left flex items-center gap-3.5 ${
                  btn.primary ? 'royal-btn-primary sm:col-span-2 lg:col-span-2' : 'royal-btn-secondary'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                    btn.primary
                      ? 'bg-[#240904]/15 text-[#240904]'
                      : 'bg-[#590D0D]/80 border border-[#DDAA43]/45 text-[#FFD978]'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-royal text-base sm:text-lg font-bold leading-tight">
                    {btn.label}
                  </div>
                  <div
                    className={`text-xs font-sans mt-0.5 leading-snug ${
                      btn.primary ? 'text-[#240904]/80 font-medium' : 'text-[#F4E2B7]/68'
                    }`}
                  >
                    {btn.subtitle}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Secondary Royal Links */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => {
              royalAudio.click();
              navigate('/history');
            }}
            className="px-4 py-2 rounded-full border border-[#DDAA43]/40 bg-[#310907]/75 hover:border-[#FFD978] text-xs font-royal text-[#F4E2B7] flex items-center gap-1.5 transition"
          >
            <History className="w-3.5 h-3.5 text-[#FFD978]" />
            {t(settings.language, 'history')}
          </button>
          <button
            onClick={() => {
              royalAudio.click();
              navigate('/achievements');
            }}
            className="px-4 py-2 rounded-full border border-[#DDAA43]/40 bg-[#310907]/75 hover:border-[#FFD978] text-xs font-royal text-[#F4E2B7] flex items-center gap-1.5 transition"
          >
            <Award className="w-3.5 h-3.5 text-[#FFD978]" />
            {t(settings.language, 'achievements')}
          </button>
          <button
            onClick={() => {
              royalAudio.click();
              navigate('/about');
            }}
            className="px-4 py-2 rounded-full border border-[#DDAA43]/40 bg-[#310907]/75 hover:border-[#FFD978] text-xs font-royal text-[#F4E2B7] transition"
          >
            {t(settings.language, 'about')}
          </button>
          {user?.role === 'admin' && (
            <button
              onClick={() => {
                royalAudio.click();
                navigate('/admin');
              }}
              className="px-4 py-2 rounded-full border border-[#FFD978] bg-[#590D0D] hover:bg-[#7A1212] text-xs font-royal text-[#FFD978] flex items-center gap-1.5 transition"
            >
              <Shield className="w-3.5 h-3.5" />
              {t(lang, 'adminPanel')}
            </button>
          )}
          {user && (
            <button
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              className="px-4 py-2 rounded-full border border-red-400/40 bg-[#3a0b0b]/75 hover:border-red-400 text-xs font-royal text-red-200 flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t(settings.language, 'logout')}
            </button>
          )}
        </div>

        {/* Bottom Royal Palace Elephants Banner */}
        <div className="mt-8 max-w-5xl mx-auto">
          <ElephantsFooterBanner />
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
};
