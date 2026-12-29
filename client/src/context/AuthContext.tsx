import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DEFAULT_SETTINGS, UserProfile, UserSettings } from '../types';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  settings: UserSettings;
  googleOAuthEnabled: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUserDirect: (user: UserProfile) => void;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  acceptOAuthToken: (token: string) => Promise<void>;
  toast: { message: string; type: 'success' | 'error' | 'coin' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'coin') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_SETTINGS_KEY = 'shatranj_settings';

function loadLocalSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(loadLocalSettings);
  const [googleOAuthEnabled, setGoogleOAuthEnabled] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'coin';
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'coin' = 'success') => {
      setToast({ message, type });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3600);
    },
    []
  );

  useEffect(() => {
    royalAudio.configure(settings.sound, settings.music, settings.volume);
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
    document.documentElement.lang = settings.language;
    document.documentElement.dataset.theme = settings.darkMode ? 'dark' : 'light';
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.darkMode ? '#190604' : '#FBF3E4');
    }
    document.title = `${t(settings.language, 'brand')} — ${t(settings.language, 'tagline')}`;
  }, [settings]);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: UserProfile; googleOAuthEnabled?: boolean }>(
        '/auth/me'
      );
      setUser(data.user);
      if (data.user.settings) {
        setSettings((prev) => ({ ...prev, ...data.user.settings }));
      }
      if (typeof data.googleOAuthEnabled === 'boolean') {
        setGoogleOAuthEnabled(data.googleOAuthEnabled);
      }
    } catch {
      setUser(null);
      setStoredToken(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const status = await apiRequest<{ googleOAuthEnabled: boolean }>('/auth/status');
        setGoogleOAuthEnabled(status.googleOAuthEnabled);
      } catch {
        // backend may be offline
      }
      if (getStoredToken()) {
        await refreshUser();
      }
      setLoading(false);
    })();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user.settings) setSettings((prev) => ({ ...prev, ...data.user.settings }));
    royalAudio.coin();
    return data.user;
  };

  const register = async (username: string, email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user.settings) setSettings((prev) => ({ ...prev, ...data.user.settings }));
    royalAudio.victory();
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    royalAudio.click();
  };

  const acceptOAuthToken = async (token: string) => {
    setStoredToken(token);
    await refreshUser();
  };

  const updateSettings = async (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (user) {
      try {
        const res = await apiRequest<{ settings: UserSettings; user: UserProfile }>(
          '/users/settings',
          {
            method: 'PUT',
            body: JSON.stringify(patch),
          }
        );
        setUser(res.user);
      } catch {
        // persisted locally
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        settings,
        googleOAuthEnabled,
        login,
        register,
        logout,
        refreshUser,
        setUserDirect: setUser,
        updateSettings,
        acceptOAuthToken,
        toast,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
