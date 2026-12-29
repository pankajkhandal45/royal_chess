import React, { useState, useEffect } from 'react';
import { Crown, Trophy, UserPlus } from 'lucide-react';
import { LeaderboardEntry } from '../types';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  RoyalNavbar,
  MobileBottomNav,
  RoyalAvatar,
  ElephantsFooterBanner,
} from '../components/RoyalChrome';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

const TABS = [
  { id: 'global', key: 'tabGlobal' },
  { id: 'friends', key: 'tabFriends' },
  { id: 'weekly', key: 'tabWeekly' },
  { id: 'monthly', key: 'tabMonthly' },
  { id: 'all-time', key: 'tabAllTime' },
];

export const LeaderboardPage: React.FC = () => {
  const { user, settings, showToast } = useAuth();
  const lang = settings.language;
  const [tab, setTab] = useState('global');
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [friendName, setFriendName] = useState('');

  const loadBoard = async (activeTab: string) => {
    setLoading(true);
    try {
      const res = await apiRequest<{ players: LeaderboardEntry[] }>(
        `/leaderboard?tab=${activeTab}`
      );
      setPlayers(res.players);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    try {
      const res = await apiRequest('/users/friends', {
        method: 'POST',
        body: JSON.stringify({ username: friendName.trim() }),
      });
      showToast(res.message);
      setFriendName('');
      if (tab === 'friends') loadBoard('friends');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const top3 = players.slice(0, 3);
  const crownColors = settings.darkMode
    ? ['#FFD978', '#E2E8F0', '#CD7F32']
    : ['#B8790C', '#475569', '#9A4E16'];

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(lang, 'leaderboard')} showBack />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="royal-panel rounded-3xl p-6 text-center">
          <Trophy className="w-10 h-10 text-[#FFD978] mx-auto mb-2" />
          <h1 className="font-royal text-3xl font-bold gold-text">{t(lang, 'hallOfChampions')}</h1>
          <p className="text-xs text-[#F4E2B7]/75 mt-1">
            {t(lang, 'leaderboardSubLive')}
          </p>

          <div className="flex flex-wrap justify-center gap-2 mt-5">
            {TABS.map((tItem) => (
              <button
                key={tItem.id}
                onClick={() => {
                  royalAudio.click();
                  setTab(tItem.id);
                }}
                className={`px-4 py-2 rounded-full text-xs transition ${
                  tab === tItem.id ? 'royal-btn-primary' : 'royal-btn-secondary'
                }`}
              >
                {t(lang, tItem.key)}
              </button>
            ))}
          </div>
        </div>

        {tab === 'friends' && user && (
          <form
            onSubmit={handleAddFriend}
            className="royal-panel-subtle rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5"
          >
            <input
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder={t(lang, 'addFriendPlaceholder')}
              className="royal-input flex-1 text-sm"
            />
            <button
              type="submit"
              className="royal-btn-primary px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> {t(lang, 'addFriend')}
            </button>
          </form>
        )}

        {/* Top 3 Podium */}
        {top3.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            {[top3[1], top3[0], top3[2]].map((p, idx) => {
              if (!p) return <div key={idx} className="hidden sm:block" />;
              const place = p.rank;
              const isFirst = place === 1;
              return (
                <div
                  key={p.id}
                  className={`royal-panel rounded-2xl p-5 text-center ${
                    isFirst ? 'sm:-translate-y-3 border-[#FFD978] shadow-gold-strong' : ''
                  }`}
                >
                  <Crown
                    className={`${isFirst ? 'w-9 h-9' : 'w-7 h-7'} mx-auto mb-2`}
                    style={{ color: crownColors[place - 1] || '#FFD978' }}
                  />
                  <div className="flex justify-center mb-2">
                    <RoyalAvatar avatar={p.avatar} size={isFirst ? 'lg' : 'md'} />
                  </div>
                  <div className="font-royal text-lg font-bold text-[#FFF0D0] truncate">
                    {p.username}
                  </div>
                  <div className="text-[11px] text-[#DDAA43]">{p.title}</div>
                  <div className="font-royal text-2xl font-bold gold-text mt-2">{p.elo}</div>
                  <div className="text-[11px] text-[#F4E2B7]/70">
                    {t(lang, 'winsCount', { count: p.wins })} • {t(lang, 'rateLabel', { rate: p.winRate })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Rankings Table */}
        <div className="royal-panel-subtle rounded-2xl overflow-hidden">
          {loading ? (
            <div className="py-12 text-center text-[#FFD978] font-royal">{t(lang, 'loadingRankings')}</div>
          ) : players.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#F4E2B7]/70 px-4">
              {t(lang, 'noRankedPlayers')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#310907] text-[#FFD978] font-royal border-b border-[#DDAA43]/35">
                  <tr>
                    <th className="px-4 py-3">{t(lang, 'rankCol')}</th>
                    <th className="px-4 py-3">{t(lang, 'playerCol')}</th>
                    <th className="px-4 py-3">{t(lang, 'elo')}</th>
                    <th className="px-4 py-3">{t(lang, 'wins')}</th>
                    <th className="px-4 py-3">{t(lang, 'winRate')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDAA43]/20">
                  {players.map((p) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-[#3a0f0c]/60 ${
                        user?.id === p.id ? 'bg-[#DDAA43]/15' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-royal font-bold text-[#FFD978]">#{p.rank}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <RoyalAvatar avatar={p.avatar} size="sm" />
                          <div>
                            <div className="font-semibold text-[#FFF0D0]">{p.username}</div>
                            <div className="text-[10px] text-[#DDAA43]">{p.title}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-royal font-bold text-[#FFD978]">{p.elo}</td>
                      <td className="px-4 py-3 text-[#F4E2B7]">{p.wins}</td>
                      <td className="px-4 py-3 text-emerald-300 font-medium">{p.winRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};
