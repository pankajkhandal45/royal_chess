import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Coins,
  CheckCircle2,
  Lock,
  Sparkles,
  ScrollText,
  Palette,
  Crown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ShopItem } from '../types';
import { apiRequest } from '../services/api';
import { RoyalChessPiece } from '../chess/ChessPieces';
import { getBoardPalette } from '../chess/themes';
import { RoyalNavbar, MobileBottomNav, ElephantsFooterBanner } from '../components/RoyalChrome';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

const RARITY_STYLES: Record<string, string> = {
  common: 'border-amber-200/40 text-amber-100 bg-amber-950/50',
  rare: 'border-sky-400/55 text-sky-200 bg-sky-950/50',
  epic: 'border-purple-400/55 text-purple-200 bg-purple-950/50',
  legendary: 'border-amber-400/75 text-[#FFD978] bg-amber-950/70',
  mythic: 'border-rose-400/75 text-rose-200 bg-rose-950/70',
};

export const ShopPage: React.FC = () => {
  const { user, settings, setUserDirect, showToast } = useAuth();
  const navigate = useNavigate();
  const lang = settings.language;

  const [tab, setTab] = useState<'pieces' | 'board' | 'transactions'>('pieces');
  const [pieces, setPieces] = useState<ShopItem[]>([]);
  const [boards, setBoards] = useState<ShopItem[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const catalog = await apiRequest<{ pieces: ShopItem[]; boards: ShopItem[] }>(
          '/shop/catalog'
        );
        setPieces(catalog.pieces);
        setBoards(catalog.boards);
      } catch (err: any) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  useEffect(() => {
    if (tab === 'transactions' && user) {
      apiRequest<{ transactions: any[] }>('/shop/transactions')
        .then((r) => setTransactions(r.transactions))
        .catch(() => {});
    }
  }, [tab, user]);

  const handleBuy = async (item: ShopItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBusyId(item.itemId);
    try {
      const res = await apiRequest('/shop/buy', {
        method: 'POST',
        body: JSON.stringify({ itemId: item.itemId, category: item.category }),
      });
      setUserDirect(res.user);
      royalAudio.purchase();
      showToast(res.message, 'coin');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleEquip = async (item: ShopItem) => {
    if (!user) return;
    setBusyId(item.itemId);
    try {
      const res = await apiRequest('/shop/equip', {
        method: 'POST',
        body: JSON.stringify({ itemId: item.itemId, category: item.category }),
      });
      setUserDirect(res.user);
      royalAudio.click();
      showToast(t(lang, 'itemEquipped', { name: item.name }));
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const items = tab === 'pieces' ? pieces : boards;

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(lang, 'royalShop')} showBack />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Banner */}
        <div className="royal-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#590D0D] border-2 border-[#FFD978] flex items-center justify-center shadow-gold shrink-0">
              <ShoppingBag className="w-7 h-7 text-[#FFD978]" />
            </div>
            <div>
              <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text">
                {t(lang, 'royalTreasuryShop')}
              </h1>
              <p className="text-xs text-[#F4E2B7]/75">
                {t(lang, 'shopSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-[#190604]/85 border border-[#FFD978]/60 rounded-2xl px-4 py-2.5 self-start sm:self-auto">
            <Coins className="w-6 h-6 text-[#FFD978]" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#DDAA43]">
                {t(lang, 'royalCoins')}
              </div>
              <div className="font-royal text-xl font-bold text-[#FFD978]">
                {user ? user.royalCoins.toLocaleString() : t(lang, 'signIn')}
              </div>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'pieces', label: t(lang, 'chessPiecesCount'), icon: Crown },
            { id: 'board', label: t(lang, 'boardThemesCount'), icon: Palette },
            { id: 'transactions', label: t(lang, 'coinHistory'), icon: ScrollText },
          ].map((tItem) => {
            const Icon = tItem.icon;
            const active = tab === tItem.id;
            return (
              <button
                key={tItem.id}
                onClick={() => {
                  royalAudio.click();
                  setTab(tItem.id as any);
                }}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm flex items-center gap-2 transition ${
                  active ? 'royal-btn-primary' : 'royal-btn-secondary'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tItem.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="text-center py-16 text-[#FFD978] font-royal">
            {t(lang, 'openingVault')}
          </div>
        ) : tab === 'transactions' ? (
          <div className="royal-panel-subtle rounded-2xl p-5">
            <h2 className="font-royal text-lg text-[#FFD978] mb-4">{t(lang, 'coinLedger')}</h2>
            {!user ? (
              <p className="text-sm text-[#F4E2B7]/70">{t(lang, 'signInToViewHistory')}</p>
            ) : transactions.length === 0 ? (
              <p className="text-sm text-[#F4E2B7]/60">{t(lang, 'noTransactions')}</p>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/25 text-xs sm:text-sm"
                  >
                    <div>
                      <div className="text-[#FFF0D0] font-medium">{tx.description}</div>
                      <div className="text-[11px] text-[#F4E2B7]/55">
                        {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div
                      className={`font-royal font-bold ${
                        tx.amount >= 0 ? 'text-emerald-400' : 'text-red-300'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => {
              const owned =
                item.isDefault ||
                (item.category === 'pieces'
                  ? user?.ownedPieces.includes(item.itemId)
                  : user?.ownedBoardThemes.includes(item.itemId));
              const equipped =
                item.category === 'pieces'
                  ? (user?.equippedPieceSet || 'royal-gold') === item.itemId
                  : (user?.equippedBoardTheme || 'royal-wooden') === item.itemId;
              const bp = item.category === 'board' ? getBoardPalette(item.itemId) : null;

              return (
                <div
                  key={item.itemId}
                  className={`royal-panel-subtle rounded-2xl p-4 flex flex-col justify-between gap-3 transition hover:border-[#FFD978] ${
                    equipped ? 'border-[#FFD978] shadow-gold' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border font-semibold ${
                          RARITY_STYLES[item.rarity] || RARITY_STYLES.common
                        }`}
                      >
                        {t(lang, `rarity_${item.rarity}`)}
                      </span>
                      {equipped && (
                        <span className="text-[11px] text-emerald-300 flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {t(lang, 'equipped')}
                        </span>
                      )}
                    </div>

                    {/* Visual live preview */}
                    {item.category === 'pieces' ? (
                      <div className="shop-piece-stage h-28 rounded-xl bg-gradient-to-b from-[#3d0f0b] to-[#190604] border border-[#DDAA43]/35 flex items-center justify-center gap-2 p-2 mb-3">
                        <div className="w-16 h-16">
                          <RoyalChessPiece piece="wK" pieceSet={item.itemId} />
                        </div>
                        <div className="w-14 h-14">
                          <RoyalChessPiece piece="bQ" pieceSet={item.itemId} />
                        </div>
                        <div className="w-12 h-12">
                          <RoyalChessPiece piece="wN" pieceSet={item.itemId} />
                        </div>
                      </div>
                    ) : (
                      <div
                        className="h-28 rounded-xl p-2 mb-3 flex items-center justify-center border"
                        style={{
                          background: `linear-gradient(135deg, ${bp!.borderOuter}, ${bp!.borderInner})`,
                          borderColor: bp!.borderOuter,
                        }}
                      >
                        <div className="w-24 h-24 rounded overflow-hidden grid grid-cols-4 grid-rows-4 border border-black/50">
                          {Array.from({ length: 16 }).map((_, idx) => {
                            const r = Math.floor(idx / 4);
                            const c = idx % 4;
                            return (
                              <div
                                key={idx}
                                style={{
                                  background: (r + c) % 2 === 0 ? bp!.lightGrad : bp!.darkGrad,
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <h3 className="font-royal text-base font-bold text-[#FFD978]">{item.name}</h3>
                    <p className="text-xs text-[#F4E2B7]/75 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-2">
                    {equipped ? (
                      <button
                        disabled
                        className="w-full py-2.5 rounded-full text-xs font-royal border border-emerald-400/50 bg-emerald-950/40 text-emerald-300"
                      >
                        {t(lang, 'currentlyEquipped')}
                      </button>
                    ) : owned ? (
                      <button
                        disabled={busyId === item.itemId}
                        onClick={() => handleEquip(item)}
                        className="royal-btn-secondary w-full py-2.5 rounded-full text-xs flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#FFD978]" />
                        {t(lang, 'equipCollection')}
                      </button>
                    ) : (
                      <button
                        disabled={busyId === item.itemId}
                        onClick={() => handleBuy(item)}
                        className="royal-btn-primary w-full py-2.5 rounded-full text-xs flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {t(lang, 'unlock')} • <Coins className="w-3.5 h-3.5" /> {item.price.toLocaleString()}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};
