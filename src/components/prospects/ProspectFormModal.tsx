import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle } from 'lucide-react';
import { PROSPECT_STATUSES } from '../../constants/statuses';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { normalizePhone, toSafeUserMessage } from '../../lib/formatters';
import { supabase } from '../../lib/supabase';
import type { Profile, Prospect, ProspectStatus } from '../../types/crm';
import { Modal } from '../ui/Modal';

const prospectSchema = z.object({
  prospect_name: z.string().trim().min(2, 'Prospect / owner name is required (min 2 chars)'),
  company_name: z.string().trim().optional(),
  business_category: z.string().trim().min(2, 'Business category is required'),
  mobile: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[+\d\s-]{8,20}$/.test(val),
      'Enter a valid mobile number (with optional country code)'
    ),
  connected_by: z.string().min(1, 'Connected by member is required'),
  status: z.enum([
    'new_lead',
    'contacted',
    'interested',
    'invited',
    'confirmed',
    'visited',
    'application',
    'inducted',
    'not_interested',
  ]),
  last_contact_date: z.string().optional(),
  next_follow_up_date: z.string().optional(),
  visitor_meeting_date: z.string().optional(),
  notes: z.string().trim().optional(),
});

type ProspectFormValues = z.infer<typeof prospectSchema>;

interface ProspectFormModalProps {
  open: boolean;
  onClose: () => void;
  prospect: Prospect | null;
  existingProspects: Prospect[];
  members: Profile[];
  onSaved: () => Promise<void> | void;
}

export function ProspectFormModal({
  open,
  onClose,
  prospect,
  existingProspects,
  members,
  onSaved,
}: ProspectFormModalProps) {
  const { profile, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(prospect);
  const activeMembers = useMemo(() => {
    const list = members.filter(
      (m) => m.active || (prospect && m.id === prospect.connected_by)
    );
    return [...list].sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [members, prospect]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProspectFormValues>({
    resolver: zodResolver(prospectSchema),
    defaultValues: {
      prospect_name: '',
      company_name: '',
      business_category: '',
      mobile: '',
      connected_by: profile?.id ?? '',
      status: 'new_lead',
      last_contact_date: '',
      next_follow_up_date: '',
      visitor_meeting_date: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (prospect) {
      reset({
        prospect_name: prospect.prospect_name,
        company_name: prospect.company_name ?? '',
        business_category: prospect.business_category,
        mobile: prospect.mobile ?? '',
        connected_by: prospect.connected_by,
        status: prospect.status,
        last_contact_date: prospect.last_contact_date ?? '',
        next_follow_up_date: prospect.next_follow_up_date ?? '',
        visitor_meeting_date: prospect.visitor_meeting_date ?? '',
        notes: prospect.notes ?? '',
      });
    } else {
      reset({
        prospect_name: '',
        company_name: '',
        business_category: '',
        mobile: '',
        connected_by: profile?.id ?? activeMembers[0]?.id ?? '',
        status: 'new_lead',
        last_contact_date: '',
        next_follow_up_date: '',
        visitor_meeting_date: '',
        notes: '',
      });
    }
  }, [open, prospect, profile?.id, activeMembers, reset]);

  const watchedName = watch('prospect_name');
  const watchedMobile = watch('mobile');

  const duplicateWarning = useMemo(() => {
    const cleanName = (watchedName ?? '').trim().toLowerCase();
    const cleanMobile = normalizePhone(watchedMobile ?? '');
    if (!cleanName && cleanMobile.length < 8) return null;

    const match = existingProspects.find((p) => {
      if (prospect && p.id === prospect.id) return false;
      if (cleanMobile.length >= 8 && p.mobile && normalizePhone(p.mobile) === cleanMobile) {
        return true;
      }
      if (cleanName.length >= 3 && p.prospect_name.trim().toLowerCase() === cleanName) {
        return true;
      }
      return false;
    });

    if (!match) return null;
    return `Possible duplicate: "${match.prospect_name}" is already in the pipeline (${match.connected_member?.full_name ?? 'team member'}).`;
  }, [watchedName, watchedMobile, existingProspects, prospect]);

  const onSubmit = async (values: ProspectFormValues) => {
    if (!profile) return;
    setSubmitting(true);

    try {
      const payload = {
        prospect_name: values.prospect_name.trim(),
        company_name: values.company_name?.trim() || null,
        business_category: values.business_category.trim(),
        mobile: values.mobile?.trim() || null,
        connected_by: isAdmin ? values.connected_by : prospect?.connected_by ?? profile.id,
        status: values.status as ProspectStatus,
        last_contact_date: values.last_contact_date || null,
        next_follow_up_date: values.next_follow_up_date || null,
        visitor_meeting_date: values.visitor_meeting_date || null,
        notes: values.notes?.trim() || null,
      };

      if (isEditing && prospect) {
        const { error } = await supabase
          .from('prospects')
          .update(payload)
          .eq('id', prospect.id);
        if (error) throw error;

        if (
          payload.next_follow_up_date !== prospect.next_follow_up_date ||
          payload.status !== prospect.status
        ) {
          await supabase.from('follow_up_history').insert({
            prospect_id: prospect.id,
            member_id: profile.id,
            action:
              payload.next_follow_up_date !== prospect.next_follow_up_date
                ? 'rescheduled'
                : 'status_changed',
            previous_date: prospect.next_follow_up_date,
            new_date: payload.next_follow_up_date,
            notes: payload.notes,
          });
        }

        await supabase.from('activity_logs').insert({
          actor_id: profile.id,
          action: 'prospect_updated',
          entity_type: 'prospect',
          entity_id: prospect.id,
          metadata: { prospect_name: payload.prospect_name, status: payload.status },
        });

        showToast('Prospect updated.', 'success');
      } else {
        const { data: created, error } = await supabase
          .from('prospects')
          .insert({
            ...payload,
            created_by: profile.id,
          })
          .select('id')
          .single();

        if (error) throw error;

        await supabase.from('follow_up_history').insert({
          prospect_id: created.id,
          member_id: profile.id,
          action: 'created',
          new_date: payload.next_follow_up_date,
          notes: payload.notes,
        });

        await supabase.from('activity_logs').insert({
          actor_id: profile.id,
          action: 'prospect_created',
          entity_type: 'prospect',
          entity_id: created.id,
          metadata: { prospect_name: payload.prospect_name, status: payload.status },
        });

        showToast('Prospect added to shared pipeline.', 'success');
      }

      await onSaved();
      onClose();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not save prospect.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Prospect' : 'Add Prospect'}
      subtitle="Shared across the BNI Tycoon Growth Team pipeline"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {duplicateWarning && (
          <div className="rounded-lg border border-[#F5E1B8] bg-[#FDF4E2] px-3.5 py-2.5 text-xs text-[#8A5A12] flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{duplicateWarning}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prospect_name" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Prospect / owner name <span className="text-[#7D1928]">*</span>
            </label>
            <input
              id="prospect_name"
              type="text"
              {...register('prospect_name')}
              placeholder="Full name"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
            {errors.prospect_name && (
              <p className="mt-1 text-xs text-[#7D1928]">{errors.prospect_name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="company_name" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Company name
            </label>
            <input
              id="company_name"
              type="text"
              {...register('company_name')}
              placeholder="Business or firm name"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>

          <div>
            <label
              htmlFor="business_category"
              className="block text-xs font-medium text-[#1F1A17] mb-1"
            >
              Business category <span className="text-[#7D1928]">*</span>
            </label>
            <input
              id="business_category"
              type="text"
              {...register('business_category')}
              placeholder="e.g. Chartered Accountant, Architecture"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
            {errors.business_category && (
              <p className="mt-1 text-xs text-[#7D1928]">{errors.business_category.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="mobile" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Mobile number
            </label>
            <input
              id="mobile"
              type="tel"
              {...register('mobile')}
              placeholder="+91 9876543210"
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
            {errors.mobile && (
              <p className="mt-1 text-xs text-[#7D1928]">{errors.mobile.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="connected_by" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Connected by member <span className="text-[#7D1928]">*</span>
            </label>
            <select
              id="connected_by"
              disabled={!isAdmin}
              {...register('connected_by')}
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm disabled:bg-[#FAF8F5] disabled:text-[#6E655F] focus:outline-none focus:border-[#7D1928]"
            >
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name}
                </option>
              ))}
            </select>
            {!isAdmin && (
              <p className="mt-1 text-[11px] text-[#8E877E]">
                Prospects you add are attributed to your account.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="status" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Current status
            </label>
            <select
              id="status"
              {...register('status')}
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            >
              {PROSPECT_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="last_contact_date"
              className="block text-xs font-medium text-[#1F1A17] mb-1"
            >
              Last contact date
            </label>
            <input
              id="last_contact_date"
              type="date"
              {...register('last_contact_date')}
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>

          <div>
            <label
              htmlFor="next_follow_up_date"
              className="block text-xs font-medium text-[#1F1A17] mb-1"
            >
              Next follow-up date
            </label>
            <input
              id="next_follow_up_date"
              type="date"
              {...register('next_follow_up_date')}
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="visitor_meeting_date"
              className="block text-xs font-medium text-[#1F1A17] mb-1"
            >
              Visitor meeting date
            </label>
            <input
              id="visitor_meeting_date"
              type="date"
              {...register('visitor_meeting_date')}
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="notes" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Notes / next action
            </label>
            <textarea
              id="notes"
              rows={3}
              {...register('notes')}
              placeholder="What was discussed? What is the next step?"
              className="w-full rounded-lg border border-[#DCD3C7] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>
        </div>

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
            {submitting ? 'Saving...' : 'Save Prospect'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
