import React, { useEffect, useState } from 'react';
import { History, Award, Crown, CheckCircle2, Lock, Coins, Info } from 'lucide-react';
import { apiRequest } from '../services/api';
import { AchievementItem, MatchRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { RoyalNavbar, MobileBottomNav, ElephantsFooterBanner } from '../components/RoyalChrome';
import { t } from '../utils/i18n';

export const GameHistoryPage: React.FC = () => {
  const { user, settings } = useAuth();
  const lang = settings.language;
  const [matches, setMatches] = useState<MatchRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ matches: MatchRecord[] }>('/games/history')
      .then((r) => setMatches(r.matches))
      .catch(() => {});
  }, [user]);

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(lang, 'gameHistory')} showBack />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="royal-panel rounded-3xl p-6 flex items-center gap-3">
          <History className="w-8 h-8 text-[#FFD978]" />
          <div>
            <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
              {t(lang, 'battleChronicles')}
            </h1>
            <p className="text-xs text-[#F4E2B7]/75">{t(lang, 'battleChroniclesSub')}</p>
          </div>
        </div>

        <div className="royal-panel-subtle rounded-2xl p-5">
          {!user ? (
            <p className="text-sm text-[#F4E2B7]/70 text-center py-8">
              {t(lang, 'signInChronicles')}
            </p>
          ) : matches.length === 0 ? (
            <p className="text-sm text-[#F4E2B7]/70 text-center py-8">
              {t(lang, 'noChronicles')}
            </p>
          ) : (
            <div className="space-y-2.5">
              {matches.map((m) => (
                <div
                  key={m._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#190604]/65 border border-[#DDAA43]/25 text-xs sm:text-sm"
                >
                  <div>
                    <div className="font-royal font-bold text-[#FFF0D0]">
                      vs {m.opponentName} ({m.opponentElo})
                    </div>
                    <div className="text-[11px] text-[#F4E2B7]/65">
                      {m.gameType.toUpperCase()} • {m.playerColor === 'w' ? t(lang, 'white') : t(lang, 'black')} •{' '}
                      {m.movesCount} {t(lang, 'plies')} • {m.endReason} •{' '}
                      {new Date(m.playedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#FFD978] flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> +{m.coinsEarned}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-royal font-bold uppercase border ${
                        m.result === 'win'
                          ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
                          : m.result === 'loss'
                          ? 'border-red-400/50 bg-red-950/60 text-red-300'
                          : 'border-[#FFD978]/50 bg-[#310907] text-[#FFD978]'
                      }`}
                    >
                      {m.result}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};

export const AchievementsPage: React.FC = () => {
  const { user, settings } = useAuth();
  const lang = settings.language;
  const [list, setList] = useState<AchievementItem[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ achievements: AchievementItem[] }>('/users/achievements')
      .then((r) => setList(r.achievements))
      .catch(() => {});
  }, [user]);

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(lang, 'achievements')} showBack />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="royal-panel rounded-3xl p-6 flex items-center gap-3">
          <Award className="w-8 h-8 text-[#FFD978]" />
          <div>
            <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
              {t(lang, 'royalHonors')}
            </h1>
            <p className="text-xs text-[#F4E2B7]/75">
              {t(lang, 'royalHonorsSub')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {!user ? (
            <div className="sm:col-span-2 lg:col-span-3 royal-panel-subtle rounded-2xl p-8 text-center text-sm text-[#F4E2B7]/70">
              {t(lang, 'signInAchievements')}
            </div>
          ) : (
            list.map((a) => (
              <div
                key={a.achievementId}
                className={`royal-panel-subtle rounded-2xl p-5 border ${
                  a.unlocked ? 'border-[#FFD978] shadow-gold' : 'opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Crown
                    className={`w-6 h-6 ${a.unlocked ? 'text-[#FFD978]' : 'text-[#DDAA43]/40'}`}
                  />
                  {a.unlocked ? (
                    <span className="text-[11px] text-emerald-300 flex items-center gap-1 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {t(lang, 'unlocked')}
                    </span>
                  ) : (
                    <Lock className="w-4 h-4 text-[#F4E2B7]/40" />
                  )}
                </div>
                <h3 className="font-royal text-base font-bold text-[#FFD978]">{a.name}</h3>
                <p className="text-xs text-[#F4E2B7]/75 mt-1">{a.description}</p>
                <div className="mt-3 text-xs text-[#FFD978] flex items-center gap-1 font-semibold">
                  <Coins className="w-3.5 h-3.5" /> {t(lang, 'rewardCoins', { coins: a.coinReward })}
                </div>
              </div>
            ))
          )}
        </div>
        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};

export const AboutPage: React.FC = () => {
  const { settings } = useAuth();
  const lang = settings.language;
  return (
  <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
    <RoyalNavbar title={t(lang, 'aboutShatranj')} showBack />
    <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8 space-y-6">
      <div className="royal-panel rounded-3xl p-6 sm:p-10 text-center space-y-4">
        <img
          src="/assets/shatranj-logo.png"
          alt="SHATRANJ"
          className="w-24 h-24 rounded-3xl border-2 border-[#FFD978] mx-auto shadow-gold object-cover"
        />
        <h1 className="font-royal text-3xl sm:text-4xl font-bold gold-text">{t(lang, 'brand')}</h1>
        <p className="font-royal text-sm tracking-[0.3em] text-[#DDAA43] uppercase">{t(lang, 'tagline')}</p>
        <p className="text-sm text-[#F4E2B7]/85 leading-relaxed max-w-xl mx-auto">
          {t(lang, 'aboutDesc')}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs">
          {[
            { title: t(lang, 'frontend'), desc: t(lang, 'frontendDesc') },
            { title: t(lang, 'chessAi'), desc: t(lang, 'chessAiDesc') },
            { title: t(lang, 'backend'), desc: t(lang, 'backendDesc') },
          ].map((b) => (
            <div key={b.title} className="royal-panel-subtle rounded-xl p-3">
              <div className="font-royal text-[#FFD978] font-bold flex items-center justify-center gap-1">
                <Info className="w-3.5 h-3.5" /> {b.title}
              </div>
              <p className="text-[#F4E2B7]/70 mt-1">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>
      <ElephantsFooterBanner />
    </main>
    <MobileBottomNav />
  </div>
  );
};
