import { useMemo, useState } from 'react';
import { Check, Copy, KeyRound, Phone, RefreshCw, Shield, ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { RevealSection } from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { normalizeUpperName, toSafeUserMessage } from '../lib/formatters';
import { invokeAdminMembers } from '../lib/supabase';
import type { Profile } from '../types/crm';

interface LoginCredentialsPageProps {
  members: Profile[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

export function LoginCredentialsPage({
  members,
  loading,
  onRefresh,
}: LoginCredentialsPageProps) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [mobileResetTarget, setMobileResetTarget] = useState<Profile | null>(null);
  const [customTarget, setCustomTarget] = useState<Profile | null>(null);
  const [resetMode, setResetMode] = useState<'random' | 'custom'>('random');
  const [customPassword, setCustomPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [issuedResult, setIssuedResult] = useState<{
    name: string;
    password: string;
    mustChange: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...members].sort((a, b) => a.full_name.localeCompare(b.full_name));
    if (!q) return sorted;
    return sorted.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.mobile.toLowerCase().includes(q)
    );
  }, [members, search]);

  if (!isAdmin) {
    return (
      <div className="py-10 text-center text-sm text-[#7D1928]">
        Admin privileges are required to view member login credentials.
      </div>
    );
  }

  const handleConfirmMobileReset = async () => {
    if (!mobileResetTarget) return;
    setSubmitting(true);
    try {
      const data = await invokeAdminMembers<{
        temporaryPassword: string;
        mustChangePassword?: boolean;
      }>({
        action: 'reset_password',
        id: mobileResetTarget.id,
        mode: 'mobile',
        force_change: true,
      });

      setIssuedResult({
        name: normalizeUpperName(mobileResetTarget.full_name),
        password: data.temporaryPassword,
        mustChange: Boolean(data.mustChangePassword ?? true),
      });
      setMobileResetTarget(null);
      await onRefresh();
      showToast(
        `Password reset to mobile number for ${normalizeUpperName(mobileResetTarget.full_name)}.`,
        'success'
      );
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not reset member credentials.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCustomReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTarget) return;
    if (resetMode === 'custom' && customPassword.trim().length < 8) {
      showToast('Temporary password must be at least 8 characters.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const data = await invokeAdminMembers<{
        temporaryPassword: string;
        mustChangePassword?: boolean;
      }>({
        action: 'reset_password',
        id: customTarget.id,
        mode: resetMode,
        new_password: resetMode === 'custom' ? customPassword.trim() : undefined,
      });

      setIssuedResult({
        name: normalizeUpperName(customTarget.full_name),
        password: data.temporaryPassword,
        mustChange: Boolean(data.mustChangePassword ?? true),
      });
      setCustomTarget(null);
      setCustomPassword('');
      await onRefresh();
      showToast(
        `Temporary password issued for ${normalizeUpperName(customTarget.full_name)}.`,
        'success'
      );
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not update credentials.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!issuedResult) return;
    await navigator.clipboard.writeText(issuedResult.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <RevealSection>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-medium text-[#1F1A17] flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#7D1928]" aria-hidden="true" />
              <span>Login Credentials</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#655C6E] mt-0.5">
              Admin-only member login mobile directory &amp; audited credential resets. Existing
              passwords are never readable.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or mobile..."
              aria-label="Search member credentials"
              className="crm-input !min-h-[40px]"
            />
          </div>
        </div>
      </RevealSection>

      <RevealSection>
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 rounded-xl bg-white/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DCF0] text-[11px] font-semibold uppercase tracking-wider text-[#655C6E]">
                  <th className="py-3 pr-4">Member Name</th>
                  <th className="py-3 px-3">Login Mobile</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Password Status</th>
                  <th className="py-3 pl-3 text-right">Audited Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E2F2]">
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-white/50 transition-colors">
                    <td className="py-3.5 pr-4 font-medium text-[#1F1A17] whitespace-nowrap">
                      {normalizeUpperName(m.full_name)}
                      {!m.active && (
                        <span className="ml-2 text-[10px] font-medium text-[#8B1E2E]">
                          (Inactive)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-[#1F1A17] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-[#7D1928]" aria-hidden="true" />
                        {m.mobile}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          m.role === 'admin'
                            ? 'bg-[#F6EAEC] text-[#7D1928]'
                            : 'bg-[#F1EFEA] text-[#57524C]'
                        }`}
                      >
                        {m.role === 'admin' && <Shield className="h-3 w-3" />}
                        {m.role === 'admin' ? 'Admin' : 'Member'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                      {m.must_change_password ? (
                        <span className="inline-flex items-center gap-1 text-[#B45309] font-medium">
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Must change on next login
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Password set by member
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {m.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => setMobileResetTarget(m)}
                            className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#7D1928] hover:bg-[#F6EAEC] transition-colors cursor-pointer"
                          >
                            Reset to Mobile
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCustomTarget(m);
                            setResetMode('random');
                            setCustomPassword('');
                          }}
                          className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#4A4254] hover:bg-white/80 transition-colors cursor-pointer"
                        >
                          Issue Temp Password
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </RevealSection>

      {/* Confirm Reset to Mobile Number (with forced change at first login) */}
      <ConfirmDialog
        open={Boolean(mobileResetTarget)}
        title="Reset Password to Mobile Number?"
        description={
          mobileResetTarget
            ? `This will explicitly reset ${normalizeUpperName(mobileResetTarget.full_name)}'s password to their contact number (${mobileResetTarget.mobile}) and require them to change it on their next sign-in. This action is audited.`
            : ''
        }
        confirmLabel="Reset & Force Change"
        loading={submitting}
        onConfirm={handleConfirmMobileReset}
        onCancel={() => !submitting && setMobileResetTarget(null)}
      />

      {/* Random / Custom Temp Password Modal */}
      <Modal
        open={Boolean(customTarget)}
        onClose={() => !submitting && setCustomTarget(null)}
        title="Issue Temporary Password"
        subtitle={
          customTarget
            ? `For ${normalizeUpperName(customTarget.full_name)} (${customTarget.mobile})`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {customTarget && (
          <form onSubmit={handleConfirmCustomReset} className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 rounded-xl border border-[#D8CFE4] bg-white/80 p-3 cursor-pointer">
                <input
                  type="radio"
                  name="credMode"
                  value="random"
                  checked={resetMode === 'random'}
                  onChange={() => setResetMode('random')}
                  className="mt-0.5 accent-[#7D1928]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-[#1F1A17] block">
                    Auto-generate 12-character password
                  </span>
                  <span className="text-[#655C6E]">
                    Member will be forced to set a new password on first login.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#D8CFE4] bg-white/80 p-3 cursor-pointer">
                <input
                  type="radio"
                  name="credMode"
                  value="custom"
                  checked={resetMode === 'custom'}
                  onChange={() => setResetMode('custom')}
                  className="mt-0.5 accent-[#7D1928]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-[#1F1A17] block">
                    Set custom temporary password
                  </span>
                  <span className="text-[#655C6E]">
                    Minimum 8 characters; forced change on first login.
                  </span>
                </div>
              </label>
            </div>

            {resetMode === 'custom' && (
              <div>
                <label
                  htmlFor="cred_custom_password"
                  className="block text-sm font-medium text-[#1F1A17] mb-1.5"
                >
                  Temporary Password
                </label>
                <input
                  id="cred_custom_password"
                  type="text"
                  minLength={8}
                  required
                  value={customPassword}
                  onChange={(e) => setCustomPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="crm-input"
                />
              </div>
            )}

            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-[#EFEAE2]">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setCustomTarget(null)}
                className="min-h-[44px] px-4 rounded-xl border border-[#D8CFE4] bg-white text-sm font-medium text-[#1F1A17]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-xl bg-[#7D1928] hover:bg-[#641320] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
              >
                {submitting ? 'Updating...' : 'Issue Password'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* One-time Password Display */}
      <Modal
        open={Boolean(issuedResult)}
        onClose={() => {
          setIssuedResult(null);
          setCopied(false);
        }}
        title="One-Time Credential Issued"
        maxWidthClass="max-w-md"
      >
        {issuedResult && (
          <div className="space-y-4">
            <p className="text-sm text-[#4B433E]">
              Share this temporary password with <strong>{issuedResult.name}</strong>.
              {issuedResult.mustChange
                ? ' They will be required to change it upon signing in.'
                : ''}
            </p>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-3.5 py-2.5">
              <code className="font-mono text-sm font-semibold text-[#1F1A17] break-all">
                {issuedResult.password}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[36px] px-3 rounded-lg bg-[#7D1928] text-white text-xs font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIssuedResult(null)}
                className="min-h-[44px] px-5 rounded-xl bg-[#7D1928] text-white text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
