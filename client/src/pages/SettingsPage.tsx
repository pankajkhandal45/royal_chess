import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings,
  Volume2,
  Music,
  Palette,
  Crown,
  Globe,
  Info,
  ChevronRight,
  Sparkles,
  Grid3X3,
  Eye,
  ScrollText,
  Moon,
  User,
  ArrowLeft,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoyalNavbar, MobileBottomNav, ElephantsFooterBanner } from '../components/RoyalChrome';
import { usePWAInstall } from '../components/PWAPrompt';
import { t } from '../utils/i18n';
import { royalAudio } from '../utils/audio';
import { Language } from '../types';

const ToggleSwitch: React.FC<{ checked: boolean; onChange: (val: boolean) => void }> = ({
  checked,
  onChange,
}) => (
  <button
    type="button"
    onClick={() => {
      royalAudio.click();
      onChange(!checked);
    }}
    className={`w-12 h-6 rounded-full p-0.5 transition-colors border ${
      checked
        ? 'bg-gradient-to-r from-[#DDAA43] to-[#FFD978] border-[#FFE7A6]'
        : 'bg-[#190604] border-[#DDAA43]/45'
    }`}
    aria-pressed={checked}
  >
    <div
      className={`w-4.5 h-4.5 w-[18px] h-[18px] rounded-full transition-transform ${
        checked ? 'translate-x-6 bg-[#240904]' : 'translate-x-0 bg-[#DDAA43]/70'
      }`}
    />
  </button>
);

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, showToast } = useAuth();
  const { canInstall, installed, promptInstall } = usePWAInstall();
  const navigate = useNavigate();

  const lang = settings.language;
  const toggleRows = [
    { key: 'sound' as const, label: t(lang, 'sound'), icon: Volume2 },
    { key: 'music' as const, label: t(lang, 'music'), icon: Music },
    { key: 'animations' as const, label: t(lang, 'gameAnimations'), icon: Sparkles },
    { key: 'moveHighlighting' as const, label: t(lang, 'moveHighlighting'), icon: Eye },
    { key: 'legalMoveIndicators' as const, label: t(lang, 'legalMoveIndicators'), icon: Grid3X3 },
    { key: 'boardCoordinates' as const, label: t(lang, 'boardCoordinates'), icon: Grid3X3 },
    { key: 'autoQueenPromotion' as const, label: t(lang, 'autoQueenPromotion'), icon: Crown },
    { key: 'showCapturedPieces' as const, label: t(lang, 'showCapturedPieces'), icon: Crown },
    { key: 'showMoveHistory' as const, label: t(lang, 'showMoveHistory'), icon: ScrollText },
    { key: 'darkMode' as const, label: t(lang, 'royalDarkMode'), icon: Moon },
  ];

  return (
    <div className="min-h-[100dvh] royal-mandala-bg pb-24 md:pb-10 flex flex-col">
      <RoyalNavbar title={t(settings.language, 'settings')} showBack />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-6 space-y-5">
        {/* Styled closely to Panel 4 in reference image */}
        <div className="royal-panel rounded-3xl p-5 sm:p-7 space-y-3">
          <div className="flex items-center justify-center gap-2.5 pb-3 border-b border-[#DDAA43]/35">
            <Settings className="w-6 h-6 text-[#FFD978]" />
            <h1 className="font-royal text-2xl font-bold gold-text">
              {t(settings.language, 'settings')}
            </h1>
          </div>

          {/* Primary Toggles */}
          <div className="space-y-2.5 pt-2">
            {toggleRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.key}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/30"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-[#FFD978]" />
                    <span className="text-sm font-medium text-[#FFF0D0]">{row.label}</span>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(settings[row.key])}
                    onChange={(val) => updateSettings({ [row.key]: val })}
                  />
                </div>
              );
            })}
          </div>

          {/* Master Volume Slider */}
          <div className="px-4 py-3 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/30 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#FFF0D0] flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#FFD978]" />
                {t(settings.language, 'volume')}
              </span>
              <span className="font-mono text-xs text-[#FFD978]">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
              className="w-full accent-[#DDAA43]"
            />
          </div>

          {/* Language Selector */}
          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/30">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-[#FFD978]" />
              <span className="text-sm font-medium text-[#FFF0D0]">
                {t(settings.language, 'language')}
              </span>
            </div>
            <select
              value={settings.language}
              onChange={(e) => {
                const nextLang = e.target.value as Language;
                updateSettings({ language: nextLang });
                showToast(t(nextLang, 'languageUpdated'));
              }}
              className="bg-[#310907] border border-[#DDAA43]/60 text-[#FFD978] text-xs rounded-lg px-2.5 py-1.5 outline-none"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="sa">संस्कृतम् (Sanskrit)</option>
            </select>
          </div>

          {/* Install PWA App Row */}
          {(canInstall || installed) && (
            <button
              type="button"
              disabled={installed}
              onClick={async () => {
                royalAudio.click();
                const outcome = await promptInstall();
                if (outcome === 'accepted') {
                  royalAudio.coin();
                  showToast(t(lang, 'pwaInstalledToast'), 'coin');
                }
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#3d1109]/75 border border-[#FFD978]/55 hover:border-[#FFD978] transition text-left disabled:opacity-75"
            >
              <div className="flex items-center gap-3">
                {installed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Download className="w-5 h-5 text-[#FFD978]" />
                )}
                <div>
                  <div className="text-sm font-medium text-[#FFD978]">
                    {installed ? t(lang, 'pwaInstalled') : t(lang, 'pwaInstallTitle')}
                  </div>
                  {!installed && (
                    <div className="text-[11px] text-[#F4E2B7]/70">
                      {t(lang, 'pwaInstallDesc')}
                    </div>
                  )}
                </div>
              </div>
              {!installed && <ChevronRight className="w-4 h-4 text-[#FFD978]" />}
            </button>
          )}

          {/* Navigation Links matching reference Panel 4 */}
          {[
            { label: t(lang, 'boardTheme'), icon: Palette, to: '/shop' },
            { label: t(lang, 'chessPieces'), icon: Crown, to: '/shop' },
            { label: t(lang, 'accountSettings'), icon: User, to: '/profile' },
            { label: t(lang, 'about'), icon: Info, to: '/about' },
          ].map((nav) => {
            const Icon = nav.icon;
            return (
              <button
                key={nav.label}
                onClick={() => {
                  royalAudio.click();
                  navigate(nav.to);
                }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#190604]/60 border border-[#DDAA43]/30 hover:border-[#FFD978] transition text-left"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-[#FFD978]" />
                  <span className="text-sm font-medium text-[#FFF0D0]">{nav.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#DDAA43]" />
              </button>
            );
          })}

          <div className="pt-3">
            <button
              onClick={() => {
                royalAudio.click();
                navigate(-1);
              }}
              className="royal-btn-primary w-full py-3 rounded-full text-sm flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              {t(settings.language, 'back')}
            </button>
          </div>
        </div>

        <ElephantsFooterBanner />
      </main>
      <MobileBottomNav />
    </div>
  );
};
