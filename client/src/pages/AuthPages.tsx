import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Crown, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GoldParticles, OrnamentalDivider } from '../components/RoyalChrome';
import { apiRequest, GOOGLE_AUTH_URL } from '../services/api';
import { t } from '../utils/i18n';

const AuthShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen royal-mandala-bg relative flex items-center justify-center p-4">
    <GoldParticles count={16} />
    <img
      src="/assets/Sunset%20Palace%20Chessboard.png"
      alt=""
      className="hidden md:block fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
    />
    <img
      src="/assets/Crimson%20Palace%20Chessboard%20Sunset.png"
      alt=""
      className="block md:hidden fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
    />
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="royal-panel relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-8"
    >
      <div className="text-center mb-6">
        <Link to="/" className="inline-block">
          <img
            src="/assets/shatranj-logo.png"
            alt="SHATRANJ"
            className="w-20 h-20 rounded-2xl border-2 border-[#FFD978] mx-auto shadow-gold object-cover"
          />
        </Link>
        <h1 className="font-royal text-2xl sm:text-3xl font-bold gold-text mt-3">{title}</h1>
        <p className="text-xs text-[#F4E2B7]/75 mt-1">{subtitle}</p>
      </div>
      {children}
    </motion.div>
  </div>
);

export const LoginPage: React.FC = () => {
  const { login, settings, googleOAuthEnabled, acceptOAuthToken, showToast } = useAuth();
  const lang = settings.language;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = params.get('token');
    if (token) {
      acceptOAuthToken(token).then(() => {
        showToast(t(lang, 'googleSignInSuccess'), 'success');
        navigate('/');
      });
    } else if (params.get('error')) {
      setError(t(lang, 'googleAuthFailed'));
    }
  }, [params, acceptOAuthToken, navigate, showToast, lang]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const signedIn = await login(email, password);
      showToast(t(lang, 'welcomeBack'));
      navigate(signedIn.role === 'admin' ? '/admin' : '/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t(lang, 'royalSignIn')} subtitle={t(lang, 'signInSub')}>
      {error && (
        <div className="mb-4 p-3 rounded-xl border border-red-400/50 bg-red-950/60 text-xs text-red-200">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-[#FFD978] mb-1 font-medium">{t(lang, 'email')}</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maharaja@palace.in"
              className="royal-input w-full pl-11 text-sm"
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs text-[#FFD978] font-medium">{t(lang, 'password')}</label>
            <Link to="/forgot-password" className="text-[11px] text-[#DDAA43] hover:underline">
              {t(lang, 'forgotPassword')}
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="royal-input w-full pl-11 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="royal-btn-primary w-full py-3 rounded-full text-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy ? t(lang, 'enteringCourt') : t(lang, 'signIn')}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <OrnamentalDivider label={t(lang, 'or')} />

      {googleOAuthEnabled ? (
        <a
          href={GOOGLE_AUTH_URL}
          className="royal-btn-secondary w-full py-2.5 rounded-full text-sm flex items-center justify-center gap-2"
        >
          <Crown className="w-4 h-4 text-[#FFD978]" />
          {t(lang, 'continueWithGoogle')}
        </a>
      ) : (
        <p className="text-center text-[11px] text-[#F4E2B7]/55 px-2">
          {t(lang, 'oauthReadyMsg')}
        </p>
      )}

      <p className="text-center text-xs text-[#F4E2B7]/80 mt-6">
        {t(lang, 'newToShatranj')}{' '}
        <Link to="/register" className="text-[#FFD978] font-semibold hover:underline">
          {t(lang, 'createRoyalAccount')}
        </Link>
      </p>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, settings, showToast } = useAuth();
  const lang = settings.language;
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(username, email, password);
      showToast(t(lang, 'accountCreatedToast'), 'coin');
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t(lang, 'joinDarbar')}
      subtitle={t(lang, 'joinDarbarSub')}
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl border border-red-400/50 bg-red-950/60 text-xs text-red-200">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-[#FFD978] mb-1 font-medium">{t(lang, 'royalUsername')}</label>
          <div className="relative">
            <User className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              required
              minLength={3}
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Vikramaditya"
              className="royal-input w-full pl-11 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-[#FFD978] mb-1 font-medium">{t(lang, 'email')}</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="strategist@palace.in"
              className="royal-input w-full pl-11 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-[#FFD978] mb-1 font-medium">{t(lang, 'password')}</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t(lang, 'atLeast6Chars')}
              className="royal-input w-full pl-11 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="royal-btn-primary w-full py-3 rounded-full text-sm disabled:opacity-60"
        >
          {busy ? t(lang, 'creatingAccount') : t(lang, 'createAccount')}
        </button>
      </form>
      <p className="text-center text-xs text-[#F4E2B7]/80 mt-6">
        {t(lang, 'alreadyHaveAccount')}{' '}
        <Link to="/login" className="text-[#FFD978] font-semibold hover:underline">
          {t(lang, 'signIn')}
        </Link>
      </p>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { settings } = useAuth();
  const lang = settings.language;
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devUrl, setDevUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      if (res.devResetUrl) setDevUrl(res.devResetUrl);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t(lang, 'forgotPasswordTitle')} subtitle={t(lang, 'forgotPasswordSub')}>
      {error && (
        <div className="mb-4 p-3 rounded-xl border border-red-400/50 bg-red-950/60 text-xs text-red-200">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 p-3 rounded-xl border border-[#FFD978]/50 bg-[#DDAA43]/15 text-xs text-[#FFD978]">
          <p>{message}</p>
          {devUrl && (
            <a href={devUrl} className="block mt-2 underline break-all text-amber-200">
              {devUrl}
            </a>
          )}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t(lang, 'registeredEmailPlaceholder')}
          className="royal-input w-full text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="royal-btn-primary w-full py-3 rounded-full text-sm"
        >
          {busy ? t(lang, 'sending') : t(lang, 'requestResetLink')}
        </button>
      </form>
      <p className="text-center text-xs mt-5">
        <Link to="/login" className="text-[#FFD978] hover:underline">
          {t(lang, 'backToSignIn')}
        </Link>
      </p>
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { settings } = useAuth();
  const lang = settings.language;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const token = params.get('token') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setMessage(res.message);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AuthShell title={t(lang, 'resetPasswordTitle')} subtitle={t(lang, 'resetPasswordSub')}>
      {error && (
        <div className="mb-4 p-3 rounded-xl border border-red-400/50 bg-red-950/60 text-xs text-red-200">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 p-3 rounded-xl border border-emerald-400/50 bg-emerald-950/60 text-xs text-emerald-200">
          {message}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t(lang, 'newPasswordPlaceholder')}
          className="royal-input w-full text-sm"
        />
        <button type="submit" className="royal-btn-primary w-full py-3 rounded-full text-sm">
          {t(lang, 'updatePassword')}
        </button>
      </form>
    </AuthShell>
  );
};
