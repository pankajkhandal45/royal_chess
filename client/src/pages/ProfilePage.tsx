import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Crown,
  Trophy,
  Coins,
  Edit3,
  Save,
  Award,
  Flame,
  TrendingUp,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { AchievementItem, MatchRecord } from '../types';
import {
  RoyalNavbar,
  MobileBottomNav,
  RoyalAvatar,
  AVATAR_OPTIONS,
  ElephantsFooterBanner,
} from '../components/RoyalChrome';
import { ChangePasswordCard } from '../components/ChangePasswordCard';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

export const ProfilePage: React.FC = () => {
  const { user, settings, setUserDirect, showToast } = useAuth();
  const lang = settings.language;
  const [globalRank, setGlobalRank] = useState<number | null>(null);
  const [recentMatches, setRecentMatches] = useState<MatchRecord[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username || '');
  const [avatar, setAvatar] = useState(user?.avatar || 'maharaja');
  const [bio, setBio] = useState(user?.bio || '');

  useEffect(() => {
    if (!user) return;
    setUsername(user.username);
    setAvatar(user.avatar);
    setBio(user.bio);
    apiRequest('/users/profile')
      .then((res) => {
        setGlobalRank(res.globalRank);
        setRecentMatches(res.recentMatches || []);
        setAchievements(res.achievements || []);
      })
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen royal-mandala-bg flex flex-col">
        <RoyalNavbar title={t(lang, 'profile')} showBack />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="royal-panel max-w-md w-full rounded-3xl p-8 text-center space-y-4">
            <Crown className="w-12 h-12 text-[#FFD978] mx-auto" />
            <h1 className="font-royal text-2xl gold-text">{t(lang, 'royalProfile')}</h1>
            <p className="text-sm text-[#F4E2B7]/80">
              {t(lang, 'profileSignInPrompt')}
            </p>
            <div className="flex gap-3 justify-center">
              <Link to="/login" className="royal-btn-primary px-6 py-2.5 rounded-full text-sm">
                {t(lang, 'signIn')}
              </Link>
              <Link to="/register" className="royal-btn-secondary px-6 py-2.5 rounded-full text-sm">
                {t(lang, 'register')}
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const total = user.wins + user.losses + user.draws;
  const winRate = total > 0 ? Math.round((user.wins / total) * 100) : 0;

  const saveProfile = async () => {
    try {
      const res = await apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ username, avatar, bio }),
      });
      setUserDirect(res.user);
      setEditing(false);
      royalAudio.coin();
      showToast(t(lang, 'profileUpdated'));
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(lang, 'royalProfile')} showBack />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="royal-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <RoyalAvatar avatar={editing ? avatar : user.avatar} size="xl" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                    {user.username}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#590D0D] border border-[#DDAA43]/60 text-[#FFD978]">
                    {user.title}
                  </span>
                </div>
                <p className="text-xs text-[#F4E2B7]/70 mt-1">{user.bio}</p>
                <div className="text-[11px] text-[#DDAA43] mt-1 font-mono">
                  ID: {user.id.slice(-8).toUpperCase()} • {t(lang, 'globalRank', { rank: globalRank ?? '—' })}
                </div>
              </div>
            </div>

            <button
              onClick={() => setEditing((e) => !e)}
              className="royal-btn-secondary px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5 self-start"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#FFD978]" />
              {editing ? t(lang, 'cancel') : t(lang, 'editProfile')}
            </button>
          </div>

          {editing && (
            <div className="mt-6 pt-6 border-t border-[#DDAA43]/30 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs text-[#FFD978] mb-1 block">{t(lang, 'username')}</span>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="royal-input w-full text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#FFD978] mb-1 block">{t(lang, 'royalBio')}</span>
                  <input
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="royal-input w-full text-sm"
                  />
                </label>
              </div>
              <div>
                <span className="text-xs text-[#FFD978] mb-2 block">{t(lang, 'chooseAvatar')}</span>
                <div className="flex flex-wrap gap-2.5">
                  {AVATAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatar(opt.id)}
                      className={`p-1.5 rounded-full border-2 transition ${
                        avatar === opt.id ? 'border-[#FFD978] scale-110' : 'border-transparent opacity-70'
                      }`}
                      title={opt.label}
                    >
                      <RoyalAvatar avatar={opt.id} size="md" />
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={saveProfile}
                className="royal-btn-primary px-6 py-2.5 rounded-full text-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> {t(lang, 'saveChanges')}
              </button>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-6">
            {[
              { label: t(lang, 'eloRating'), value: user.elo, icon: Crown },
              { label: t(lang, 'highestElo'), value: user.highestElo, icon: TrendingUp },
              { label: t(lang, 'royalCoins'), value: user.royalCoins.toLocaleString(), icon: Coins },
              { label: t(lang, 'winsLosses'), value: `${user.wins} / ${user.losses}`, icon: Trophy },
              { label: t(lang, 'winRate'), value: `${winRate}%`, icon: Award },
              { label: t(lang, 'bestStreak'), value: user.bestStreak, icon: Flame },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="royal-panel-subtle rounded-xl p-3 text-center">
                  <Icon className="w-4 h-4 text-[#FFD978] mx-auto mb-1" />
                  <div className="font-royal text-lg font-bold text-[#FFF0D0]">{s.value}</div>
                  <div className="text-[10px] text-[#DDAA43] uppercase tracking-wider">
                    {s.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Equipped Loadout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="royal-panel-subtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#DDAA43] uppercase">{t(lang, 'equippedPieceSet')}</div>
              <div className="font-royal text-base text-[#FFD978] capitalize mt-0.5">
                {user.equippedPieceSet.replace(/-/g, ' ')}
              </div>
            </div>
            <Link to="/shop" className="royal-btn-secondary px-4 py-1.5 rounded-full text-xs">
              {t(lang, 'change')}
            </Link>
          </div>
          <div className="royal-panel-subtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#DDAA43] uppercase">{t(lang, 'equippedBoardTheme')}</div>
              <div className="font-royal text-base text-[#FFD978] capitalize mt-0.5">
                {user.equippedBoardTheme.replace(/-/g, ' ')}
              </div>
            </div>
            <Link to="/shop" className="royal-btn-secondary px-4 py-1.5 rounded-full text-xs">
              {t(lang, 'change')}
            </Link>
          </div>
        </div>

        {/* Recent Matches */}
        <div className="royal-panel-subtle rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-royal text-lg text-[#FFD978] flex items-center gap-2">
              <History className="w-5 h-5" /> {t(lang, 'recentMatches')}
            </h2>
            <Link to="/history" className="text-xs text-[#DDAA43] hover:underline">
              {t(lang, 'viewAll')}
            </Link>
          </div>
          {recentMatches.length === 0 ? (
            <p className="text-sm text-[#F4E2B7]/60 text-center py-6">
              {t(lang, 'noMatchesProfile')}
            </p>
          ) : (
            <div className="space-y-2">
              {recentMatches.slice(0, 6).map((m) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/25 text-xs sm:text-sm"
                >
                  <div>
                    <div className="font-medium text-[#FFF0D0]">vs {m.opponentName}</div>
                    <div className="text-[11px] text-[#F4E2B7]/60">
                      {m.gameType} • {m.movesCount} {t(lang, 'plies')} • {m.endReason}
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-royal font-bold uppercase text-xs ${
                        m.result === 'win'
                          ? 'text-emerald-400'
                          : m.result === 'loss'
                          ? 'text-red-400'
                          : 'text-[#FFD978]'
                      }`}
                    >
                      {m.result}
                    </span>
                    <div className="text-[11px] text-[#DDAA43]">
                      {m.eloChange >= 0 ? `+${m.eloChange}` : m.eloChange} {t(lang, 'elo')} • +{m.coinsEarned} {t(lang, 'coins')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Achievements Preview */}
        <div className="royal-panel-subtle rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-royal text-lg text-[#FFD978] flex items-center gap-2">
              <Award className="w-5 h-5" /> {t(lang, 'achievements')} ({user.achievements.length}/{achievements.length})
            </h2>
            <Link to="/achievements" className="text-xs text-[#DDAA43] hover:underline">
              {t(lang, 'viewAll')}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {achievements.slice(0, 6).map((a) => (
              <div
                key={a.achievementId}
                className={`rounded-xl p-3 border text-xs ${
                  a.unlocked
                    ? 'border-[#FFD978]/70 bg-[#DDAA43]/15'
                    : 'border-[#DDAA43]/20 bg-[#190604]/50 opacity-60'
                }`}
              >
                <div className="font-royal text-sm font-bold text-[#FFD978]">{a.name}</div>
                <div className="text-[#F4E2B7]/75 mt-0.5">{a.description}</div>
              </div>
            ))}
          </div>
        </div>

        <ChangePasswordCard title={t(lang, 'accountSecurityTitle')} />

        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};
