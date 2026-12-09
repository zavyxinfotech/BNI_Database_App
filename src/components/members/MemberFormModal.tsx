import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Copy, Check } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { normalizePhone, toSafeUserMessage } from '../../lib/formatters';
import { supabase } from '../../lib/supabase';
import type { Profile } from '../../types/crm';
import { Modal } from '../ui/Modal';

const memberSchema = z.object({
  full_name: z.string().trim().min(2, 'Full member name is required'),
  mobile: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, '');
        return digits.length >= 8 && digits.length <= 15;
      },
      'Enter a valid mobile number (8–15 digits)'
    ),
  email: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'Enter a valid email'),
  role: z.enum(['member', 'admin']),
  active: z.boolean(),
  initial_password: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 8,
      'Initial password must be at least 8 characters'
    ),
});

type MemberFormValues = z.infer<typeof memberSchema>;

interface MemberFormModalProps {
  open: boolean;
  onClose: () => void;
  member: Profile | null;
  existingMembers: Profile[];
  onSaved: () => Promise<void> | void;
}

export function MemberFormModal({
  open,
  onClose,
  member,
  existingMembers,
  onSaved,
}: MemberFormModalProps) {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [issuedPassword, setIssuedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isEditing = Boolean(member);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      full_name: '',
      mobile: '',
      email: '',
      role: 'member',
      active: true,
      initial_password: '',
    },
  });

  useEffect(() => {
    if (!open) {
      setIssuedPassword(null);
      setCopied(false);
      return;
    }
    if (member) {
      reset({
        full_name: member.full_name,
        mobile: member.mobile,
        email: member.email ?? '',
        role: member.role,
        active: member.active,
        initial_password: '',
      });
    } else {
      reset({
        full_name: '',
        mobile: '',
        email: '',
        role: 'member',
        active: true,
        initial_password: '',
      });
    }
  }, [open, member, reset]);

  const onSubmit = async (values: MemberFormValues) => {
    const cleanMobile = normalizePhone(values.mobile);
    const cleanEmail = values.email?.trim().toLowerCase() || null;

    // Client-side duplicate detection
    const dupMobile = existingMembers.find(
      (m) => m.mobile === cleanMobile && (!member || m.id !== member.id)
    );
    if (dupMobile) {
      showToast(`Mobile number already belongs to ${dupMobile.full_name}.`, 'error');
      return;
    }
    if (cleanEmail) {
      const dupEmail = existingMembers.find(
        (m) => m.email?.toLowerCase() === cleanEmail && (!member || m.id !== member.id)
      );
      if (dupEmail) {
        showToast(`Email already belongs to ${dupEmail.full_name}.`, 'error');
        return;
      }
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-members', {
        body: isEditing && member
          ? {
              action: 'update',
              id: member.id,
              full_name: values.full_name.trim(),
              mobile: cleanMobile,
              email: cleanEmail,
              role: values.role,
              active: values.active,
            }
          : {
              action: 'create',
              full_name: values.full_name.trim(),
              mobile: cleanMobile,
              email: cleanEmail,
              role: values.role,
              active: values.active,
              initial_password: values.initial_password?.trim() || undefined,
              must_change_password: true,
            },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      await onSaved();

      if (!isEditing && data?.temporaryPassword) {
        setIssuedPassword(data.temporaryPassword as string);
        showToast('Member created. Share the temporary password securely.', 'success');
      } else {
        showToast(isEditing ? 'Member updated.' : 'Member created.', 'success');
        onClose();
      }
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Failed to save member.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!issuedPassword) return;
    await navigator.clipboard.writeText(issuedPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Team Member' : 'Add Team Member'}
      subtitle="Admin-only provisioning with secure Supabase Auth credentials"
      maxWidthClass="max-w-lg"
    >
      {issuedPassword ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#BFE4CA] bg-[#EAF6EE] p-4 text-sm text-[#1A5E34]">
            <p className="font-semibold">Member Account Created</p>
            <p className="text-xs mt-1">
              Share this one-time temporary password with the member. They will be required to
              set a new password on their first login.
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-white border border-[#CEE8D7] px-3 py-2">
              <code className="font-mono text-sm font-semibold text-[#1F1A17]">
                {issuedPassword}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[36px] px-3 rounded-md bg-[#7D1928] text-white text-xs font-medium inline-flex items-center gap-1"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-lg bg-[#7D1928] text-white text-sm font-medium"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="member_full_name" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Full member name <span className="text-[#7D1928]">*</span>
            </label>
            <input
              id="member_full_name"
              type="text"
              {...register('full_name')}
              placeholder="e.g. Vimal Kumar V"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs text-[#7D1928]">{errors.full_name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="member_mobile" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Mobile number <span className="text-[#7D1928]">*</span>
            </label>
            <input
              id="member_mobile"
              type="tel"
              {...register('mobile')}
              placeholder="10-digit mobile number"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
            {errors.mobile && (
              <p className="mt-1 text-xs text-[#7D1928]">{errors.mobile.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="member_email" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Email address <span className="text-[#8E877E]">(optional)</span>
            </label>
            <input
              id="member_email"
              type="email"
              {...register('email')}
              placeholder="member@company.com"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-[#7D1928]">{errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="member_role" className="block text-xs font-medium text-[#1F1A17] mb-1">
                Role
              </label>
              <select
                id="member_role"
                {...register('role')}
                className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F1A17] mb-1">
                Account status
              </label>
              <label className="min-h-[42px] flex items-center gap-2.5 px-3 rounded-lg border border-[#DCD3C7] bg-[#FAF8F5] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  {...register('active')}
                  className="h-4 w-4 accent-[#7D1928]"
                />
                <span>Active member</span>
              </label>
            </div>
          </div>

          {!isEditing && (
            <div>
              <label
                htmlFor="member_initial_password"
                className="block text-xs font-medium text-[#1F1A17] mb-1"
              >
                Initial temporary password <span className="text-[#8E877E]">(leave blank to auto-generate)</span>
              </label>
              <input
                id="member_initial_password"
                type="text"
                {...register('initial_password')}
                placeholder="Auto-generates secure 12-char password if blank"
                className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
              />
              {errors.initial_password && (
                <p className="mt-1 text-xs text-[#7D1928]">{errors.initial_password.message}</p>
              )}
            </div>
          )}

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-[#EFEAE2]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-lg border border-[#DCD3C7] bg-white text-sm font-medium text-[#1F1A17] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-lg bg-[#7D1928] hover:bg-[#641320] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Member'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
