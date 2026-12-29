import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Users,
  Swords,
  Trophy,
  Coins,
  ShoppingBag,
  Trash2,
  Search,
  KeyRound,
  LayoutDashboard,
  Save,
  Crown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { RoyalNavbar, MobileBottomNav, RoyalAvatar } from '../components/RoyalChrome';
import { ChangePasswordCard } from '../components/ChangePasswordCard';
import { royalAudio } from '../utils/audio';

interface AdminStats {
  totalUsers: number;
  totalAdmins: number;
  totalGames: number;
  completedGames: number;
  totalTournaments: number;
  activeTournaments: number;
  totalTransactions: number;
  shopItemsCount: number;
  totalCoins: number;
}

type AdminTab = 'overview' | 'users' | 'tournaments' | 'shop' | 'security';

export const AdminPanelPage: React.FC = () => {
  const { user, showToast, refreshUser } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentGames, setRecentGames] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [shopPieces, setShopPieces] = useState<any[]>([]);
  const [shopBoards, setShopBoards] = useState<any[]>([]);
  const [priceEdits, setPriceEdits] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/overview');
      setStats(res.stats);
      setRecentGames(res.recentGames || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadUsers = useCallback(async (q = '') => {
    try {
      const res = await apiRequest(`/admin/users${q ? `?search=${encodeURIComponent(q)}` : ''}`);
      setUsers(res.users || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  const loadTournaments = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/tournaments');
      setTournaments(res.tournaments || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  const loadShop = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/shop');
      setShopPieces(res.pieces || []);
      setShopBoards(res.boards || []);
      const map: Record<string, number> = {};
      [...(res.pieces || []), ...(res.boards || [])].forEach((item: any) => {
        map[item.itemId] = item.price;
      });
      setPriceEdits(map);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    if (tab === 'overview') loadOverview();
    else if (tab === 'users') loadUsers(search);
    else if (tab === 'tournaments') loadTournaments();
    else if (tab === 'shop') loadShop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-[100dvh] royal-mandala-bg flex flex-col">
        <RoyalNavbar title="Admin Panel" showBack />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="royal-panel max-w-md w-full rounded-3xl p-8 text-center space-y-4">
            <Shield className="w-14 h-14 text-[#FFD978] mx-auto" />
            <h1 className="font-royal text-2xl font-bold gold-text">Royal Admin Access</h1>
            <p className="text-sm text-[#F4E2B7]/80">
              {user
                ? 'Your account does not have administrator privileges.'
                : 'Please sign in with an administrator account to access the control panel.'}
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <Link to="/login" className="royal-btn-primary px-6 py-2.5 rounded-full text-sm">
                Admin Sign In
              </Link>
              <Link to="/" className="royal-btn-secondary px-6 py-2.5 rounded-full text-sm">
                Main Menu
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const handleAdjustCoins = async (targetId: string, delta: number) => {
    try {
      const res = await apiRequest(`/admin/users/${targetId}`, {
        method: 'PUT',
        body: JSON.stringify({ coinDelta: delta }),
      });
      showToast(res.message, 'coin');
      royalAudio.coin();
      loadUsers(search);
      if (targetId === user.id) refreshUser();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleRole = async (u: any) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      const res = await apiRequest(`/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ role: nextRole }),
      });
      showToast(res.message);
      loadUsers(search);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteUser = async (u: any) => {
    if (!window.confirm(`Delete player "${u.username}" permanently?`)) return;
    try {
      const res = await apiRequest(`/admin/users/${u.id}`, { method: 'DELETE' });
      showToast(res.message);
      loadUsers(search);
      loadOverview();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTournament = async (tr: any) => {
    if (!window.confirm(`Delete tournament "${tr.name}"?`)) return;
    try {
      const res = await apiRequest(`/admin/tournaments/${tr._id}`, { method: 'DELETE' });
      showToast(res.message);
      loadTournaments();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveShopPrice = async (item: any) => {
    const price = Number(priceEdits[item.itemId] ?? item.price);
    try {
      const res = await apiRequest(`/admin/shop/${item.itemId}`, {
        method: 'PUT',
        body: JSON.stringify({ category: item.category, price }),
      });
      showToast(res.message);
      royalAudio.coin();
      loadShop();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const tabs: { id: AdminTab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'tournaments', label: 'Tournaments', icon: Trophy },
    { id: 'shop', label: 'Shop Prices', icon: ShoppingBag },
    { id: 'security', label: 'Change Password', icon: KeyRound },
  ];

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title="Admin Panel" showBack />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="royal-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#590D0D] border-2 border-[#FFD978] flex items-center justify-center shadow-gold shrink-0">
              <Shield className="w-7 h-7 text-[#FFD978]" />
            </div>
            <div>
              <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                Royal Admin Control Panel
              </h1>
              <p className="text-xs text-[#F4E2B7]/75">
                Signed in as <strong className="text-[#FFD978]">{user.email}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={() => setTab('security')}
            className="royal-btn-secondary px-4 py-2 rounded-full text-xs flex items-center gap-1.5 self-start sm:self-auto"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#FFD978]" /> Change Password
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  royalAudio.click();
                  setTab(item.id);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm flex items-center gap-1.5 transition ${
                  active ? 'royal-btn-primary' : 'royal-btn-secondary'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {loading || !stats ? (
              <div className="py-12 text-center font-royal text-[#FFD978]">Loading stats...</div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Total Users', value: stats.totalUsers, icon: Users },
                    { label: 'Admins', value: stats.totalAdmins, icon: Crown },
                    { label: 'Games Played', value: stats.completedGames, icon: Swords },
                    { label: 'Tournaments', value: stats.totalTournaments, icon: Trophy },
                    { label: 'Shop Items', value: stats.shopItemsCount, icon: ShoppingBag },
                    { label: 'Total Coins', value: stats.totalCoins.toLocaleString(), icon: Coins },
                  ].map((s) => {
                    const Icon = s.icon;
                    return (
                      <div key={s.label} className="royal-panel-subtle rounded-2xl p-4 text-center">
                        <Icon className="w-5 h-5 text-[#FFD978] mx-auto mb-1.5" />
                        <div className="font-royal text-xl font-bold text-[#FFF0D0]">{s.value}</div>
                        <div className="text-[10px] text-[#DDAA43] uppercase tracking-wider mt-0.5">
                          {s.label}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="royal-panel-subtle rounded-2xl p-5">
                  <h2 className="font-royal text-lg text-[#FFD978] mb-3">Recent Matches</h2>
                  {recentGames.length === 0 ? (
                    <p className="text-sm text-[#F4E2B7]/65">No matches recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="text-[#FFD978] font-royal border-b border-[#DDAA43]/30">
                          <tr>
                            <th className="py-2 pr-3">White</th>
                            <th className="py-2 pr-3">Black</th>
                            <th className="py-2 pr-3">Mode</th>
                            <th className="py-2 pr-3">Result</th>
                            <th className="py-2">Reason</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DDAA43]/15">
                          {recentGames.map((g) => (
                            <tr key={g._id}>
                              <td className="py-2.5 pr-3 text-[#FFF0D0]">{g.whitePlayer?.username}</td>
                              <td className="py-2.5 pr-3 text-[#F4E2B7]">{g.blackPlayer?.username}</td>
                              <td className="py-2.5 pr-3 uppercase text-[11px] text-[#DDAA43]">{g.gameType}</td>
                              <td className="py-2.5 pr-3 font-mono text-[#FFD978]">{g.result}</td>
                              <td className="py-2.5 text-[#F4E2B7]/75">{g.endReason || g.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadUsers(search);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search players by username or email..."
                  className="royal-input w-full pl-11 text-sm"
                />
              </div>
              <button type="submit" className="royal-btn-primary px-5 rounded-xl text-xs">
                Search
              </button>
            </form>

            <div className="royal-panel-subtle rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#310907] text-[#FFD978] font-royal border-b border-[#DDAA43]/30">
                    <tr>
                      <th className="px-4 py-3">Player</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Elo</th>
                      <th className="px-4 py-3">Coins</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDAA43]/15">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#3a0f0c]/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <RoyalAvatar avatar={u.avatar} size="sm" />
                            <div>
                              <div className="font-semibold text-[#FFF0D0]">{u.username}</div>
                              <div className="text-[11px] text-[#F4E2B7]/65">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-semibold border ${
                              u.role === 'admin'
                                ? 'border-[#FFD978] bg-[#DDAA43]/20 text-[#FFD978]'
                                : 'border-[#DDAA43]/35 bg-[#190604] text-[#F4E2B7]'
                            }`}
                          >
                            {u.role || 'user'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[#FFD978]">{u.elo}</td>
                        <td className="px-4 py-3 font-mono text-[#FFF0D0]">
                          {(u.royalCoins || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleAdjustCoins(u.id, 500)}
                              className="px-2 py-1 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[11px]"
                              title="Grant +500 coins"
                            >
                              +500
                            </button>
                            <button
                              onClick={() => handleAdjustCoins(u.id, -500)}
                              className="px-2 py-1 rounded bg-amber-950/70 border border-amber-500/40 text-amber-200 text-[11px]"
                              title="Deduct -500 coins"
                            >
                              -500
                            </button>
                            <button
                              onClick={() => handleToggleRole(u)}
                              className="px-2 py-1 rounded bg-[#590D0D] border border-[#DDAA43]/45 text-[#FFD978] text-[11px]"
                            >
                              {u.role === 'admin' ? 'Set User' : 'Make Admin'}
                            </button>
                            {u.id !== user.id && (
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 rounded bg-red-950/70 border border-red-500/40 text-red-300"
                                title="Delete User"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TOURNAMENTS */}
        {tab === 'tournaments' && (
          <div className="royal-panel-subtle rounded-2xl p-5 space-y-3">
            <h2 className="font-royal text-lg text-[#FFD978]">All Tournaments</h2>
            {tournaments.length === 0 ? (
              <p className="text-sm text-[#F4E2B7]/65">No tournaments found.</p>
            ) : (
              tournaments.map((tr) => (
                <div
                  key={tr._id}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/25 text-xs sm:text-sm"
                >
                  <div>
                    <div className="font-royal font-bold text-[#FFD978]">{tr.name}</div>
                    <div className="text-[11px] text-[#F4E2B7]/70">
                      {tr.type.toUpperCase()} • {tr.status} • {tr.participants?.length || 0}/{tr.playerLimit} players • Pool: {tr.prizePool}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteTournament(tr)}
                    className="px-3 py-1.5 rounded-lg bg-red-950/70 border border-red-500/40 text-red-300 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* SHOP PRICES */}
        {tab === 'shop' && (
          <div className="space-y-5">
            {[
              { label: 'Chess Piece Collections', list: shopPieces },
              { label: 'Board Themes', list: shopBoards },
            ].map((group) => (
              <div key={group.label} className="royal-panel-subtle rounded-2xl p-5">
                <h2 className="font-royal text-lg text-[#FFD978] mb-3">{group.label}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {group.list.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/25"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#FFF0D0] truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] uppercase text-[#DDAA43]">{item.rarity}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          min={0}
                          value={priceEdits[item.itemId] ?? item.price}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [item.itemId]: Number(e.target.value),
                            }))
                          }
                          className="royal-input w-24 py-1 px-2 text-xs font-mono"
                        />
                        <button
                          onClick={() => handleSaveShopPrice(item)}
                          className="royal-btn-primary p-2 rounded-lg"
                          title="Save Price"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SECURITY / CHANGE PASSWORD */}
        {tab === 'security' && (
          <div className="max-w-xl">
            <ChangePasswordCard title="Change Admin Password" />
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
};
