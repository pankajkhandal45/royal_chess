import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Plus, Users, Coins, Clock, Play, Trophy } from 'lucide-react';
import { TournamentItem } from '../types';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { RoyalNavbar, MobileBottomNav, ElephantsFooterBanner } from '../components/RoyalChrome';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

export const TournamentPage: React.FC = () => {
  const { user, settings, setUserDirect, showToast } = useAuth();
  const navigate = useNavigate();
  const lang = settings.language;

  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);
  const [selected, setSelected] = useState<TournamentItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [type, setType] = useState<'knockout' | 'round-robin' | 'arena'>('knockout');
  const [entryFee, setEntryFee] = useState(100);
  const [playerLimit, setPlayerLimit] = useState(8);
  const [minutes, setMinutes] = useState(10);
  const [increment, setIncrement] = useState(0);

  const loadList = async () => {
    try {
      const res = await apiRequest<{ tournaments: TournamentItem[] }>('/tournaments');
      setTournaments(res.tournaments);
      if (selected) {
        const updated = res.tournaments.find((t) => t._id === selected._id);
        if (updated) setSelected(updated);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiRequest('/tournaments', {
        method: 'POST',
        body: JSON.stringify({
          name,
          type,
          entryFee,
          playerLimit,
          timeControl: { minutes, increment },
          startTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        }),
      });
      setUserDirect(res.user);
      setShowCreate(false);
      setName('');
      royalAudio.tournamentStart();
      showToast(t(lang, 'tournamentCreated'), 'coin');
      loadList();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleJoin = async (id: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiRequest(`/tournaments/${id}/join`, { method: 'POST' });
      setUserDirect(res.user);
      setSelected(res.tournament);
      royalAudio.coin();
      showToast(t(lang, 'tournamentJoined'), 'coin');
      loadList();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleStart = async (id: string) => {
    try {
      const res = await apiRequest(`/tournaments/${id}/start`, { method: 'POST' });
      setSelected(res.tournament);
      royalAudio.tournamentStart();
      showToast(t(lang, 'bracketGenerated'));
      loadList();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleReport = async (id: string, matchId: string, result: '1-0' | '0-1' | '1/2-1/2') => {
    try {
      const res = await apiRequest(`/tournaments/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ matchId, result }),
      });
      setSelected(res.tournament);
      showToast(t(lang, 'resultRecorded'));
      loadList();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(lang, 'tournaments')} showBack />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="royal-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#590D0D] border-2 border-[#FFD978] flex items-center justify-center shadow-gold">
              <Crown className="w-7 h-7 text-[#FFD978]" />
            </div>
            <div>
              <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                {t(lang, 'royalDarbarTournaments')}
              </h1>
              <p className="text-xs text-[#F4E2B7]/75">
                {t(lang, 'tournamentsSub')}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              royalAudio.click();
              setShowCreate((s) => !s);
            }}
            className="royal-btn-primary px-6 py-3 rounded-full text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'createTournament')}
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="royal-panel-subtle rounded-2xl p-5 space-y-4">
            <h2 className="font-royal text-lg text-[#FFD978]">{t(lang, 'hostNewChampionship')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs text-[#DDAA43] block mb-1">{t(lang, 'tournamentName')}</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t(lang, 'tournamentNamePlaceholder')}
                  className="royal-input w-full text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#DDAA43] block mb-1">{t(lang, 'format')}</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="royal-input w-full text-sm"
                >
                  <option value="knockout">{t(lang, 'knockout')}</option>
                  <option value="round-robin">{t(lang, 'roundRobin')}</option>
                  <option value="arena">{t(lang, 'arena')}</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-[#DDAA43] block mb-1">{t(lang, 'entryFee')}</span>
                <input
                  type="number"
                  min={0}
                  value={entryFee}
                  onChange={(e) => setEntryFee(Number(e.target.value))}
                  className="royal-input w-full text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#DDAA43] block mb-1">{t(lang, 'playerLimit')}</span>
                <input
                  type="number"
                  min={2}
                  max={32}
                  value={playerLimit}
                  onChange={(e) => setPlayerLimit(Number(e.target.value))}
                  className="royal-input w-full text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#DDAA43] block mb-1">{t(lang, 'minutes')}</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="royal-input w-full text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#DDAA43] block mb-1">{t(lang, 'incrementSec')}</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={increment}
                  onChange={(e) => setIncrement(Number(e.target.value))}
                  className="royal-input w-full text-sm"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="royal-btn-secondary px-5 py-2 rounded-full text-xs"
              >
                {t(lang, 'cancel')}
              </button>
              <button type="submit" className="royal-btn-primary px-6 py-2 rounded-full text-xs">
                {t(lang, 'launchTournament')}
              </button>
            </div>
          </form>
        )}

        {/* List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournaments.length === 0 ? (
            <div className="md:col-span-2 royal-panel-subtle rounded-2xl p-10 text-center text-sm text-[#F4E2B7]/70">
              {t(lang, 'noTournaments')}
            </div>
          ) : (
            tournaments.map((tr) => {
              const joined = tr.participants.some((p) => p.userId === user?.id);
              return (
                <div
                  key={tr._id}
                  className="royal-panel-subtle rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#FFD978] transition cursor-pointer"
                  onClick={() => setSelected(tr)}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider border border-[#DDAA43]/50 bg-[#590D0D] text-[#FFD978]">
                        {tr.type === 'round-robin' ? t(lang, 'roundRobin') : t(lang, tr.type)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold uppercase ${
                          tr.status === 'active'
                            ? 'text-emerald-400'
                            : tr.status === 'completed'
                            ? 'text-[#DDAA43]'
                            : 'text-sky-300'
                        }`}
                      >
                        {t(lang, `status_${tr.status}`)}
                      </span>
                    </div>
                    <h3 className="font-royal text-lg font-bold text-[#FFD978]">{tr.name}</h3>
                    <div className="flex flex-wrap gap-3 text-xs text-[#F4E2B7]/80 mt-2">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#DDAA43]" />
                        {tr.participants.length}/{tr.playerLimit}
                      </span>
                      <span className="flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-[#FFD978]" />
                        {t(lang, 'entryLabel', { fee: tr.entryFee })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-[#FFD978]" />
                        {t(lang, 'prizeLabel', { prize: tr.prizePool })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#DDAA43]" />
                        {tr.timeControl.minutes}+{tr.timeControl.increment}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    {tr.status === 'upcoming' && !joined && (
                      <button
                        onClick={() => handleJoin(tr._id)}
                        className="royal-btn-primary px-5 py-2 rounded-full text-xs"
                      >
                        {t(lang, 'joinCoins', { fee: tr.entryFee })}
                      </button>
                    )}
                    {tr.status === 'upcoming' && tr.creatorId === user?.id && tr.participants.length >= 2 && (
                      <button
                        onClick={() => handleStart(tr._id)}
                        className="royal-btn-secondary px-4 py-2 rounded-full text-xs flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 text-[#FFD978]" /> {t(lang, 'start')}
                      </button>
                    )}
                    <button
                      onClick={() => setSelected(tr)}
                      className="royal-btn-secondary px-4 py-2 rounded-full text-xs ml-auto"
                    >
                      {t(lang, 'viewBracket')}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Tournament Bracket & Standings */}
        {selected && (
          <div className="royal-panel rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#DDAA43]/30 pb-3">
              <div>
                <h2 className="font-royal text-2xl gold-text">{selected.name}</h2>
                <p className="text-xs text-[#F4E2B7]/75">
                  {t(lang, 'hostedBy', {
                    name: selected.creatorName,
                    first: selected.rewards.first,
                    second: selected.rewards.second,
                    third: selected.rewards.third,
                  })}
                </p>
              </div>
              {selected.winnerName && (
                <div className="px-4 py-1.5 rounded-full bg-[#DDAA43]/20 border border-[#FFD978] text-[#FFD978] text-xs font-royal font-bold">
                  {t(lang, 'champion', { name: selected.winnerName })}
                </div>
              )}
            </div>

            {selected.bracket.length > 0 && (
              <div>
                <h3 className="font-royal text-sm text-[#FFD978] mb-3">{t(lang, 'matchBracket')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selected.bracket.map((m) => (
                    <div key={m.matchId} className="royal-panel-subtle rounded-xl p-3 text-xs space-y-2">
                      <div className="flex justify-between text-[10px] text-[#DDAA43]">
                        <span>{m.matchId} • {t(lang, 'roundLabel', { round: m.round })}</span>
                        <span className="uppercase">{t(lang, `status_${m.status}`)}</span>
                      </div>
                      <div className="font-semibold text-[#FFF0D0]">
                        {m.player1Name || 'TBD'} vs {m.player2Name || 'BYE'}
                      </div>
                      {m.winnerName && (
                        <div className="text-emerald-300">{t(lang, 'winnerLabel', { name: m.winnerName })}</div>
                      )}
                      {m.status === 'pending' && m.player1Id && m.player2Id && user && (
                        <div className="flex gap-1.5 pt-1">
                          <button
                            onClick={() => handleReport(selected._id, m.matchId, '1-0')}
                            className="px-2 py-1 rounded bg-[#590D0D] border border-[#DDAA43]/40 text-[#FFD978]"
                          >
                            1-0
                          </button>
                          <button
                            onClick={() => handleReport(selected._id, m.matchId, '1/2-1/2')}
                            className="px-2 py-1 rounded bg-[#590D0D] border border-[#DDAA43]/40 text-[#FFD978]"
                          >
                            ½-½
                          </button>
                          <button
                            onClick={() => handleReport(selected._id, m.matchId, '0-1')}
                            className="px-2 py-1 rounded bg-[#590D0D] border border-[#DDAA43]/40 text-[#FFD978]"
                          >
                            0-1
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-royal text-sm text-[#FFD978] mb-2">{t(lang, 'standings')}</h3>
              <div className="space-y-1.5">
                {[...selected.participants]
                  .sort((a, b) => b.score - a.score || b.elo - a.elo)
                  .map((p, idx) => (
                    <div
                      key={p.userId}
                      className="flex items-center justify-between px-4 py-2 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/25 text-xs"
                    >
                      <span>
                        <strong className="text-[#FFD978] mr-2">#{idx + 1}</strong>
                        {p.username} (Elo {p.elo})
                      </span>
                      <span className="font-royal text-[#FFD978]">
                        {p.score} pts ({p.wins}W-{p.draws}D-{p.losses}L)
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};
