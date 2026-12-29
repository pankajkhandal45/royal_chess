import React, { useState } from 'react';
import { Lock, KeyRound, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { royalAudio } from '../utils/audio';
import { t } from '../utils/i18n';

export const ChangePasswordCard: React.FC<{ title?: string }> = ({
  title,
}) => {
  const { settings, showToast } = useAuth();
  const lang = settings.language;
  const resolvedTitle = title || t(lang, 'changePassword');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError(t(lang, 'errPasswordLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t(lang, 'errPasswordMismatch'));
      return;
    }

    setBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      royalAudio.coin();
      showToast(t(lang, 'passwordUpdated'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="royal-panel-subtle rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-9 h-9 rounded-xl bg-[#590D0D] border border-[#DDAA43]/60 flex items-center justify-center">
          <KeyRound className="w-4 h-4 text-[#FFD978]" />
        </div>
        <div>
          <h3 className="font-royal text-base sm:text-lg font-bold text-[#FFD978]">{resolvedTitle}</h3>
          <p className="text-[11px] text-[#F4E2B7]/70">
            {t(lang, 'changePasswordSub')}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-3 p-2.5 rounded-xl border border-red-400/50 bg-red-950/60 text-xs text-red-200">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-3 p-2.5 rounded-xl border border-emerald-400/50 bg-emerald-950/60 text-xs text-emerald-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs text-[#FFD978] mb-1">{t(lang, 'currentPassword')}</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder={t(lang, 'enterCurrentPassword')}
              className="royal-input w-full pl-11 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs text-[#FFD978] mb-1">{t(lang, 'newPassword')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t(lang, 'min6Chars')}
                className="royal-input w-full pl-11 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#FFD978] mb-1">{t(lang, 'confirmNewPassword')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#DDAA43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t(lang, 'reenterNewPassword')}
                className="royal-input w-full pl-11 text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="royal-btn-primary px-6 py-2.5 rounded-full text-xs sm:text-sm disabled:opacity-60"
        >
          {busy ? t(lang, 'updating') : t(lang, 'updatePassword')}
        </button>
      </form>
    </div>
  );
};
