import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Edit3, Phone } from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDisplayDate, toSafeUserMessage, toTelHref } from '../lib/formatters';
import { classifyFollowUp, getTodayIsoDate } from '../lib/prospectSorting';
import { supabase } from '../lib/supabase';
import type { FollowUpHistory, Prospect } from '../types/crm';

interface FollowUpsPageProps {
  prospects: Prospect[];
  onEditProspect: (prospect: Prospect) => void;
  onRefresh: () => Promise<void> | void;
}

type TabId = 'overdue' | 'due_today' | 'upcoming' | 'completed';

export function FollowUpsPage({ prospects, onEditProspect, onRefresh }: FollowUpsPageProps) {
  const { profile, isAdmin } = useAuth();
  const { showToast } = useToast();
  const currentUserId = profile?.id ?? '';
  const todayIso = getTodayIsoDate();

  const [activeTab, setActiveTab] = useState<TabId>('overdue');
  const [onlyMine, setOnlyMine] = useState(true);
  const [completedHistory, setCompletedHistory] = useState<FollowUpHistory[]>([]);
  const [rescheduleTarget, setRescheduleTarget] = useState<Prospect | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleNotes, setRescheduleNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('follow_up_history')
      .select('*')
      .eq('action', 'completed')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setCompletedHistory(data as FollowUpHistory[]);
      });
  }, [prospects]);

  const buckets = useMemo(() => {
    const overdue: Prospect[] = [];
    const dueToday: Prospect[] = [];
    const upcoming: Prospect[] = [];

    for (const p of prospects) {
      if (onlyMine && p.connected_by !== currentUserId) continue;
      const urgency = classifyFollowUp(p.next_follow_up_date, p.status, todayIso);
      if (urgency === 'overdue') overdue.push(p);
      else if (urgency === 'due_today') dueToday.push(p);
      else if (urgency === 'upcoming') upcoming.push(p);
    }

    const byDateAsc = (a: Prospect, b: Prospect) =>
      (a.next_follow_up_date ?? '').localeCompare(b.next_follow_up_date ?? '');

    overdue.sort(byDateAsc);
    dueToday.sort(byDateAsc);
    upcoming.sort(byDateAsc);

    return { overdue, dueToday, upcoming };
  }, [prospects, onlyMine, currentUserId, todayIso]);

  const canManage = (p: Prospect) =>
    isAdmin || p.connected_by === currentUserId || p.created_by === currentUserId;

  const handleMarkComplete = async (p: Prospect) => {
    if (!profile) return;
    setSaving(true);
    try {
      const { error: updateErr } = await supabase
        .from('prospects')
        .update({
          last_contact_date: todayIso,
          next_follow_up_date: null,
        })
        .eq('id', p.id);
      if (updateErr) throw updateErr;

      await supabase.from('follow_up_history').insert({
        prospect_id: p.id,
        member_id: profile.id,
        action: 'completed',
        previous_date: p.next_follow_up_date,
        new_date: null,
        completed_at: new Date().toISOString(),
        notes: p.notes,
      });

      await supabase.from('activity_logs').insert({
        actor_id: profile.id,
        action: 'follow_up_completed',
        entity_type: 'prospect',
        entity_id: p.id,
        metadata: { prospect_name: p.prospect_name },
      });

      showToast(`Follow-up marked complete for ${p.prospect_name}.`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not complete follow-up.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenReschedule = (p: Prospect) => {
    setRescheduleTarget(p);
    setRescheduleDate(p.next_follow_up_date || todayIso);
    setRescheduleNotes(p.notes || '');
  };

  const handleSaveReschedule = async () => {
    if (!rescheduleTarget || !profile || !rescheduleDate) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('prospects')
        .update({
          next_follow_up_date: rescheduleDate,
          notes: rescheduleNotes.trim() || null,
        })
        .eq('id', rescheduleTarget.id);
      if (error) throw error;

      await supabase.from('follow_up_history').insert({
        prospect_id: rescheduleTarget.id,
        member_id: profile.id,
        action: 'rescheduled',
        previous_date: rescheduleTarget.next_follow_up_date,
        new_date: rescheduleDate,
        notes: rescheduleNotes.trim() || null,
      });

      showToast('Follow-up rescheduled.', 'success');
      setRescheduleTarget(null);
      await onRefresh();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not reschedule follow-up.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const prospectMap = useMemo(() => {
    const map: Record<string, Prospect> = {};
    for (const p of prospects) map[p.id] = p;
    return map;
  }, [prospects]);

  const activeList =
    activeTab === 'overdue'
      ? buckets.overdue
      : activeTab === 'due_today'
      ? buckets.dueToday
      : buckets.upcoming;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Follow-ups</h1>
          <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
            Track overdue, today&apos;s, upcoming, and completed prospect follow-ups.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#DCD3C7] bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setOnlyMine(true)}
            className={`min-h-[36px] px-3 rounded-md text-xs font-medium cursor-pointer ${
              onlyMine ? 'bg-[#7D1928] text-white' : 'text-[#4B433E]'
            }`}
          >
            My Follow-ups
          </button>
          <button
            type="button"
            onClick={() => setOnlyMine(false)}
            className={`min-h-[36px] px-3 rounded-md text-xs font-medium cursor-pointer ${
              !onlyMine ? 'bg-[#7D1928] text-white' : 'text-[#4B433E]'
            }`}
          >
            All Team
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(
          [
            { id: 'overdue', label: 'Overdue', count: buckets.overdue.length, tone: 'text-[#7D1928]' },
            { id: 'due_today', label: 'Due Today', count: buckets.dueToday.length, tone: 'text-[#8A5A12]' },
            { id: 'upcoming', label: 'Upcoming', count: buckets.upcoming.length, tone: 'text-[#1F1A17]' },
            { id: 'completed', label: 'Completed', count: completedHistory.length, tone: 'text-[#1A5E34]' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#FDFBF8] border-[#7D1928]'
                : 'bg-white border-[#E6DFD5] hover:bg-[#FAF8F5]'
            }`}
          >
            <div className="text-xs text-[#6E655F]">{tab.label}</div>
            <div className={`text-xl font-semibold mt-0.5 ${tab.tone}`}>{tab.count}</div>
          </button>
        ))}
      </div>

      {/* List */}
      {activeTab === 'completed' ? (
        <div className="bg-white border border-[#E6DFD5] rounded-xl divide-y divide-[#EFEAE2]">
          {completedHistory.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6E655F]">
              No completed follow-ups recorded yet.
            </div>
          ) : (
            completedHistory
              .filter((item) => !onlyMine || item.member_id === currentUserId)
              .map((item) => {
                const p = prospectMap[item.prospect_id];
                return (
                  <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-[#1F1A17] flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#228B4E]" />
                        <span>{p?.prospect_name ?? 'Prospect'}</span>
                      </div>
                      <p className="text-xs text-[#6E655F] mt-0.5">
                        Completed on {formatDisplayDate(item.completed_at ?? item.created_at)}
                        {item.previous_date ? ` · Scheduled for ${formatDisplayDate(item.previous_date)}` : ''}
                      </p>
                      {item.notes && (
                        <p className="text-xs text-[#4B433E] mt-1.5">{item.notes}</p>
                      )}
                    </div>
                    {p && (
                      <button
                        type="button"
                        onClick={() => onEditProspect(p)}
                        className="min-h-[38px] px-3 rounded-lg border border-[#DCD3C7] text-xs font-medium text-[#1F1A17] hover:bg-[#FAF8F5]"
                      >
                        Details
                      </button>
                    )}
                  </div>
                );
              })
          )}
        </div>
      ) : activeList.length === 0 ? (
        <div className="bg-white border border-[#E6DFD5] rounded-xl p-10 text-center">
          <Clock className="h-7 w-7 text-[#8E877E] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#1F1A17]">Nothing in this queue</p>
          <p className="text-xs text-[#6E655F] mt-1">
            All caught up for this follow-up category.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeList.map((p) => {
            const isOverdue = activeTab === 'overdue';
            const editable = canManage(p);
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isOverdue ? 'border-[#E6C7CB] bg-[#FEFCFC]' : 'border-[#E6DFD5]'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-[#1F1A17]">{p.prospect_name}</h3>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-xs text-[#6E655F]">
                    {p.company_name ? `${p.company_name} · ` : ''}
                    Connected by <strong>{p.connected_member?.full_name ?? '—'}</strong> · Due{' '}
                    <span className={isOverdue ? 'text-[#7D1928] font-medium' : ''}>
                      {formatDisplayDate(p.next_follow_up_date)}
                    </span>
                  </p>
                  {p.notes && (
                    <p className="text-xs text-[#4B433E] bg-[#FAF8F5] border border-[#EFEAE2] rounded-lg px-2.5 py-1.5 mt-1">
                      {p.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {p.mobile && (
                    <a
                      href={toTelHref(p.mobile)}
                      className="min-h-[40px] px-3 rounded-lg border border-[#DCD3C7] bg-white text-xs font-medium text-[#7D1928] hover:bg-[#F6EAEC] inline-flex items-center gap-1.5"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </a>
                  )}
                  {editable && (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleMarkComplete(p)}
                        className="min-h-[40px] px-3 rounded-lg bg-[#EAF6EE] border border-[#CEE8D7] text-xs font-medium text-[#1A5E34] hover:bg-[#DCF0E3] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReschedule(p)}
                        className="min-h-[40px] px-3 rounded-lg border border-[#DCD3C7] bg-white text-xs font-medium text-[#1F1A17] hover:bg-[#FAF8F5] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditProspect(p)}
                        className="min-h-[40px] px-3 rounded-lg border border-[#DCD3C7] bg-white text-xs font-medium text-[#1F1A17] hover:bg-[#FAF8F5] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Details
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule Follow-up — ${rescheduleTarget?.prospect_name ?? ''}`}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="reschedule_date" className="block text-xs font-medium text-[#1F1A17] mb-1">
              New follow-up date
            </label>
            <input
              id="reschedule_date"
              type="date"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[#DCD3C7] bg-white px-3 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>
          <div>
            <label htmlFor="reschedule_notes" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Notes / next action
            </label>
            <textarea
              id="reschedule_notes"
              rows={3}
              value={rescheduleNotes}
              onChange={(e) => setRescheduleNotes(e.target.value)}
              className="w-full rounded-lg border border-[#DCD3C7] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7D1928]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="min-h-[42px] px-4 rounded-lg border border-[#DCD3C7] text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || !rescheduleDate}
              onClick={handleSaveReschedule}
              className="min-h-[42px] px-4 rounded-lg bg-[#7D1928] text-white text-sm font-medium disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Date'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
