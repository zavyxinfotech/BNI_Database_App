import { useMemo, useState } from 'react';
import { Edit3, KeyRound, Phone, Plus, Shield, UserCheck, UserX } from 'lucide-react';
import { MemberFormModal } from '../components/members/MemberFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials, toSafeUserMessage, toTelHref } from '../lib/formatters';
import { supabase } from '../lib/supabase';
import type { Profile, Prospect } from '../types/crm';

interface MembersPageProps {
  members: Profile[];
  prospects: Prospect[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

export function MembersPage({ members, prospects, loading, onRefresh }: MembersPageProps) {
  const { profile, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Profile | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Profile | null>(null);
  const [toggling, setToggling] = useState(false);
  const [resetTempPass, setResetTempPass] = useState<{ name: string; password: string } | null>(
    null
  );

  const prospectCounts = useMemo(() => {
    const map: Record<string, { total: number; inducted: number }> = {};
    for (const p of prospects) {
      if (!map[p.connected_by]) {
        map[p.connected_by] = { total: 0, inducted: 0 };
      }
      map[p.connected_by].total += 1;
      if (p.status === 'inducted') {
        map[p.connected_by].inducted += 1;
      }
    }
    return map;
  }, [prospects]);

  const handleConfirmToggleActive = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-members', {
        body: {
          action: 'update',
          id: toggleTarget.id,
          full_name: toggleTarget.full_name,
          mobile: toggleTarget.mobile,
          email: toggleTarget.email,
          role: toggleTarget.role,
          active: !toggleTarget.active,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      showToast(
        `${toggleTarget.full_name} ${toggleTarget.active ? 'deactivated' : 'activated'}.`,
        'success'
      );
      setToggleTarget(null);
      await onRefresh();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not update member status.'), 'error');
    } finally {
      setToggling(false);
    }
  };

  const handleResetPassword = async (m: Profile) => {
    try {
      const { data, error } = await supabase.functions.invoke('admin-members', {
        body: { action: 'reset_password', id: m.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setResetTempPass({ name: m.full_name, password: data.temporaryPassword as string });
      showToast(`Temporary password generated for ${m.full_name}.`, 'success');
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not reset password.'), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Team Members</h1>
          <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
            {members.filter((m) => m.active).length} active BNI Tycoon Growth Team members
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingMember(null);
              setFormOpen(true);
            }}
            className="min-h-[44px] px-4 rounded-lg bg-[#7D1928] hover:bg-[#641320] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Member
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-white border border-[#E6DFD5] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {members.map((m) => {
            const counts = prospectCounts[m.id] ?? { total: 0, inducted: 0 };
            const isSelf = m.id === profile?.id;

            return (
              <div
                key={m.id}
                className={`bg-white border border-[#E6DFD5] rounded-xl p-4 flex flex-col justify-between gap-3 ${
                  !m.active ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-[#F6EAEC] text-[#7D1928] font-semibold text-xs flex items-center justify-center shrink-0">
                      {getInitials(m.full_name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-[#1F1A17] truncate">
                        {m.full_name}
                      </h2>
                      <a
                        href={toTelHref(m.mobile)}
                        className="text-xs text-[#7D1928] hover:underline inline-flex items-center gap-1 mt-0.5"
                      >
                        <Phone className="h-3 w-3" />
                        {m.mobile}
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        m.role === 'admin'
                          ? 'bg-[#F6EAEC] text-[#7D1928] border border-[#E7C9CE]'
                          : 'bg-[#F1EFEA] text-[#57524C] border border-[#E2DDD5]'
                      }`}
                    >
                      {m.role === 'admin' && <Shield className="h-3 w-3" />}
                      {m.role === 'admin' ? 'Admin' : 'Member'}
                    </span>
                    {!m.active && (
                      <span className="text-[10px] font-medium text-[#8B1E2E]">Inactive</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-[#6E655F] pt-2 border-t border-[#EFEAE2]">
                  <span>
                    <strong className="text-[#1F1A17]">{counts.total}</strong> prospects ·{' '}
                    <strong className="text-[#1A5E34]">{counts.inducted}</strong> inducted
                  </span>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(m);
                          setFormOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[#F3EFE9] text-[#4B433E]"
                        title="Edit member"
                        aria-label={`Edit ${m.full_name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(m)}
                        className="p-1.5 rounded-lg hover:bg-[#F3EFE9] text-[#4B433E]"
                        title="Reset password"
                        aria-label={`Reset password for ${m.full_name}`}
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => setToggleTarget(m)}
                          className="p-1.5 rounded-lg hover:bg-[#F7ECEC] text-[#7D1928]"
                          title={m.active ? 'Deactivate member' : 'Activate member'}
                          aria-label={
                            m.active ? `Deactivate ${m.full_name}` : `Activate ${m.full_name}`
                          }
                        >
                          {m.active ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4 text-[#228B4E]" />
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <>
          <MemberFormModal
            open={formOpen}
            onClose={() => setFormOpen(false)}
            member={editingMember}
            existingMembers={members}
            onSaved={onRefresh}
          />

          <ConfirmDialog
            open={Boolean(toggleTarget)}
            title={toggleTarget?.active ? 'Deactivate Member?' : 'Activate Member?'}
            description={
              toggleTarget?.active
                ? `${toggleTarget.full_name} will immediately lose access to the CRM. Their historical prospects will remain in the shared pipeline.`
                : `Restore CRM access for ${toggleTarget?.full_name}?`
            }
            confirmLabel={toggleTarget?.active ? 'Deactivate' : 'Activate'}
            destructive={Boolean(toggleTarget?.active)}
            loading={toggling}
            onConfirm={handleConfirmToggleActive}
            onCancel={() => setToggleTarget(null)}
          />

          <Modal
            open={Boolean(resetTempPass)}
            onClose={() => setResetTempPass(null)}
            title="Temporary Password Generated"
            maxWidthClass="max-w-md"
          >
            {resetTempPass && (
              <div className="space-y-4">
                <p className="text-sm text-[#4B433E]">
                  Share this temporary password with <strong>{resetTempPass.name}</strong>. They
                  will be prompted to change it upon signing in.
                </p>
                <div className="rounded-lg border border-[#E6DFD5] bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#1F1A17]">
                  {resetTempPass.password}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setResetTempPass(null)}
                    className="min-h-[44px] px-5 rounded-lg bg-[#7D1928] text-white text-sm font-medium"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </Modal>
        </>
      )}
    </div>
  );
}
