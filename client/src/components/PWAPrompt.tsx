import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/i18n';
import { royalAudio } from '../utils/audio';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'shatranj_pwa_dismissed';

// Shared install prompt store so both banner and Settings page can invoke install
let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function usePWAInstall() {
  const [canInstall, setCanInstall] = useState(Boolean(deferredPromptGlobal));
  const [installed, setInstalled] = useState(isStandaloneMode());

  useEffect(() => {
    const sync = () => {
      setCanInstall(Boolean(deferredPromptGlobal));
      setInstalled(isStandaloneMode());
    };
    listeners.add(sync);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptGlobal = e as BeforeInstallPromptEvent;
      notifyListeners();
    };

    const onInstalled = () => {
      deferredPromptGlobal = null;
      setInstalled(true);
      notifyListeners();
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      listeners.delete(sync);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPromptGlobal) return 'unavailable';
    await deferredPromptGlobal.prompt();
    const { outcome } = await deferredPromptGlobal.userChoice;
    if (outcome === 'accepted') {
      deferredPromptGlobal = null;
      setInstalled(true);
      notifyListeners();
    }
    return outcome;
  };

  return { canInstall, installed, promptInstall };
}

export const PWAPrompt: React.FC = () => {
  const { settings, showToast } = useAuth();
  const lang = settings.language;
  const { canInstall, installed, promptInstall } = usePWAInstall();

  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  // Track online/offline state
  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Listen for waiting Service Worker updates
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker.ready.then((reg) => {
      if (reg.waiting) setWaitingWorker(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setWaitingWorker(newWorker);
          }
        });
      });
    });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const handleInstall = async () => {
    royalAudio.click();
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      royalAudio.coin();
      showToast(t(lang, 'pwaInstalledToast'), 'coin');
    }
  };

  const handleDismiss = () => {
    royalAudio.click();
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleUpdate = () => {
    royalAudio.click();
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <>
      {/* Subtle Offline Indicator */}
      <AnimatePresence>
        {offline && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            className="fixed top-[62px] sm:top-[70px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full bg-[#3d1109]/95 border border-[#DDAA43]/60 text-[11px] text-[#FFD978] flex items-center gap-1.5 shadow-lg backdrop-blur-md whitespace-nowrap"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>{t(lang, 'pwaOfflineMode')}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Update Available Banner */}
      <AnimatePresence>
        {waitingWorker && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto sm:w-[340px] z-40 royal-panel rounded-2xl p-4 flex items-center gap-3 shadow-2xl"
          >
            <div className="w-10 h-10 rounded-xl bg-[#590D0D] border border-[#FFD978] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5 text-[#FFD978]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-royal text-xs font-bold text-[#FFD978]">
                {t(lang, 'pwaUpdateTitle')}
              </div>
              <div className="text-[11px] text-[#F4E2B7]/75 leading-snug">
                {t(lang, 'pwaUpdateDesc')}
              </div>
            </div>
            <button
              onClick={handleUpdate}
              className="royal-btn-primary px-3 py-1.5 rounded-full text-[11px] shrink-0"
            >
              {t(lang, 'pwaUpdateBtn')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Install App Banner */}
      <AnimatePresence>
        {canInstall && !installed && !dismissed && !waitingWorker && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto sm:w-[350px] z-40 royal-panel rounded-2xl p-3.5 flex items-center gap-3 shadow-2xl"
          >
            <img
              src="/icons/icon-192.png"
              alt="SHATRANJ"
              className="w-11 h-11 rounded-xl border border-[#FFD978]/70 shrink-0 object-cover"
            />
            <div className="flex-1 min-w-0">
              <div className="font-royal text-xs font-bold text-[#FFD978] truncate">
                {t(lang, 'pwaInstallTitle')}
              </div>
              <div className="text-[11px] text-[#F4E2B7]/75 leading-snug line-clamp-2">
                {t(lang, 'pwaInstallDesc')}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleInstall}
                className="royal-btn-primary px-3 py-1.5 rounded-full text-[11px] flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                {t(lang, 'pwaInstallBtn')}
              </button>
              <button
                onClick={handleDismiss}
                className="p-1.5 text-[#F4E2B7]/60 hover:text-[#FFD978] transition"
                aria-label={t(lang, 'pwaDismiss')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
