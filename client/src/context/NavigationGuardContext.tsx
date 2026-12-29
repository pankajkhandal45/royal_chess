import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Play, LogOut } from 'lucide-react';
import { royalAudio } from '../utils/audio';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/i18n';

interface GuardState {
  active: boolean;
  title: string;
  message: string;
}

interface NavigationGuardValue {
  isGuarded: boolean;
  setGuard: (active: boolean, opts?: { title?: string; message?: string }) => void;
  confirmLeave: (onConfirm: () => void) => void;
  navigateSafe: (to: string) => void;
}

const NavigationGuardContext = createContext<NavigationGuardValue | null>(null);

const DEFAULT_GUARD: GuardState = {
  active: false,
  title: 'Leave Ongoing Match?',
  message:
    'Your royal chess match is still in progress. If you leave now, your current game progress may be lost.',
};

export const NavigationGuardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const { settings } = useAuth();
  const lang = settings.language;
  const [guard, setGuardState] = useState<GuardState>({
    active: false,
    title: '',
    message: '',
  });
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const guardRef = useRef<GuardState>(guard);
  const allowNextPopRef = useRef(false);

  useEffect(() => {
    guardRef.current = guard;
  }, [guard]);

  const setGuard = useCallback(
    (active: boolean, opts?: { title?: string; message?: string }) => {
      if (!active) {
        setGuardState(DEFAULT_GUARD);
        setPendingAction(null);
      } else {
        setGuardState({
          active: true,
          title: opts?.title || DEFAULT_GUARD.title,
          message: opts?.message || DEFAULT_GUARD.message,
        });
      }
    },
    []
  );

  const confirmLeave = useCallback((onConfirm: () => void) => {
    if (!guardRef.current.active) {
      onConfirm();
      return;
    }
    royalAudio.check();
    setPendingAction(() => onConfirm);
  }, []);

  const navigateSafe = useCallback(
    (to: string) => {
      confirmLeave(() => navigate(to));
    },
    [confirmLeave, navigate]
  );

  // Intercept browser tab close / reload
  useEffect(() => {
    if (!guard.active) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = guard.message;
      return guard.message;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [guard.active, guard.message]);

  // Intercept clicking any same-origin anchor/link while a match is active
  useEffect(() => {
    if (!guard.active) return;
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || anchor.target === '_blank') return;

      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      e.preventDefault();
      e.stopPropagation();
      confirmLeave(() => {
        setGuardState(DEFAULT_GUARD);
        navigate(url.pathname + url.search + url.hash);
      });
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [guard.active, confirmLeave, navigate]);

  // Intercept browser Back/Forward button
  useEffect(() => {
    if (!guard.active) return;
    window.history.pushState({ shatranjGuard: true }, '', window.location.href);

    const handlePopState = () => {
      if (allowNextPopRef.current) {
        allowNextPopRef.current = false;
        return;
      }
      if (!guardRef.current.active) return;
      window.history.pushState({ shatranjGuard: true }, '', window.location.href);
      confirmLeave(() => {
        setGuardState(DEFAULT_GUARD);
        allowNextPopRef.current = true;
        window.history.go(-2);
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [guard.active, confirmLeave]);

  const handleStay = () => {
    royalAudio.click();
    setPendingAction(null);
  };

  const handleConfirmLeave = () => {
    royalAudio.click();
    const action = pendingAction;
    setPendingAction(null);
    setGuardState(DEFAULT_GUARD);
    if (action) action();
  };

  return (
    <NavigationGuardContext.Provider
      value={{
        isGuarded: guard.active,
        setGuard,
        confirmLeave,
        navigateSafe,
      }}
    >
      {children}

      <AnimatePresence>
        {pendingAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-match-title"
          >
            <motion.div
              initial={{ scale: 0.88, y: 18, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="royal-panel w-full max-w-sm rounded-3xl p-6 text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#590D0D] border-2 border-[#FFD978] mx-auto flex items-center justify-center shadow-gold">
                <AlertTriangle className="w-8 h-8 text-[#FFD978]" />
              </div>

              <div>
                <h2 id="leave-match-title" className="font-royal text-xl sm:text-2xl font-bold gold-text">
                  {guard.title || t(lang, 'defaultLeaveTitle')}
                </h2>
                <p className="text-xs sm:text-sm text-[#F4E2B7]/85 mt-2 leading-relaxed">
                  {guard.message || t(lang, 'defaultLeaveMsg')}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleStay}
                  className="royal-btn-primary w-full py-3 rounded-full text-sm flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  {t(lang, 'continuePlaying')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLeave}
                  className="w-full py-2.5 rounded-full text-sm font-royal font-semibold border border-red-400/60 bg-red-950/70 hover:bg-red-900/80 text-red-200 flex items-center justify-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4" />
                  {t(lang, 'leaveMatch')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </NavigationGuardContext.Provider>
  );
};

export function useNavigationGuard() {
  const ctx = useContext(NavigationGuardContext);
  if (!ctx) throw new Error('useNavigationGuard must be used inside NavigationGuardProvider');
  return ctx;
}
