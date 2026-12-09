import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { toSafeUserMessage } from '../lib/formatters';

export function ChangePasswordPage() {
  const { profile, refreshProfile, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isForced = Boolean(profile?.must_change_password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: authErr } = await supabase.auth.updateUser({ password: newPassword });
      if (authErr) throw authErr;

      if (profile) {
        const { error: profileErr } = await supabase
          .from('profiles')
          .update({ must_change_password: false })
          .eq('id', profile.id);
        if (profileErr) throw profileErr;
      }

      await refreshProfile();
      showToast('Password updated successfully.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(toSafeUserMessage(err, 'Could not update password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-[#E6DFD5] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-lg bg-[#F6EAEC] text-[#7D1928] flex items-center justify-center">
            {isForced ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1F1A17]">
              {isForced ? 'Set Your New Password' : 'Change Password'}
            </h1>
            <p className="text-xs text-[#6E655F]">
              {isForced
                ? 'For your security, please replace your temporary password before continuing.'
                : 'Choose a strong password of at least 8 characters.'}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[#EAD4D4] bg-[#F7ECEC] px-3.5 py-2.5 text-sm text-[#7D1928]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-[#1F1A17] mb-1.5">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-[#DCD3C7] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-sm font-medium text-[#1F1A17] mb-1.5">
              Confirm Password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-[#DCD3C7] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            {!isForced ? (
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex-1 min-h-[44px] rounded-lg border border-[#DCD3C7] bg-white text-sm font-medium text-[#1F1A17] hover:bg-[#FAF8F5]"
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signOut()}
                className="flex-1 min-h-[44px] rounded-lg border border-[#DCD3C7] bg-white text-sm font-medium text-[#6E655F] hover:bg-[#FAF8F5]"
              >
                Sign Out
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 min-h-[44px] rounded-lg bg-[#7D1928] hover:bg-[#641320] disabled:opacity-60 text-white text-sm font-medium"
            >
              {submitting ? 'Updating...' : 'Save Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
