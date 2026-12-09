import { useMemo } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { ProspectList } from '../components/prospects/ProspectList';
import { useAuth } from '../context/AuthContext';
import { classifyFollowUp, getTodayIsoDate } from '../lib/prospectSorting';
import type { Profile, Prospect, ProspectStatus, TeamSettings } from '../types/crm';

interface DashboardPageProps {
  prospects: Prospect[];
  members: Profile[];
  teamSettings: TeamSettings | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onOpenAddProspect: () => void;
  onEditProspect: (prospect: Prospect) => void;
  onDeleteProspect: (prospect: Prospect) => void;
  onQuickStatusChange: (prospect: Prospect, status: ProspectStatus) => void;
}

export function DashboardPage({
  prospects,
  members,
  teamSettings,
  loading,
  error,
  onRefresh,
  onOpenAddProspect,
  onEditProspect,
  onDeleteProspect,
  onQuickStatusChange,
}: DashboardPageProps) {
  const { profile } = useAuth();
  const currentUserId = profile?.id ?? '';
  const todayIso = getTodayIsoDate();

  const activeMembersCount = useMemo(
    () => members.filter((m) => m.active).length,
    [members]
  );

  const inductionGoal = teamSettings?.induction_goal ?? 10;
  const timeframeDays = teamSettings?.goal_timeframe_days ?? 60;

  const teamStats = useMemo(() => {
    const total = prospects.length;
    const contacted = prospects.filter((p) => p.status === 'contacted').length;
    const invitedConfirmed = prospects.filter(
      (p) => p.status === 'invited' || p.status === 'confirmed'
    ).length;
    const visited = prospects.filter(
      (p) =>
        p.status === 'visited' || p.status === 'application' || p.status === 'inducted'
    ).length;
    const inducted = prospects.filter((p) => p.status === 'inducted').length;
    const pct = inductionGoal > 0 ? Math.min(100, Math.round((inducted / inductionGoal) * 100)) : 0;

    return { total, contacted, invitedConfirmed, visited, inducted, pct };
  }, [prospects, inductionGoal]);

  const myStats = useMemo(() => {
    const mine = prospects.filter((p) => p.connected_by === currentUserId);
    let overdue = 0;
    let upcoming = 0;
    for (const p of mine) {
      const urgency = classifyFollowUp(p.next_follow_up_date, p.status, todayIso);
      if (urgency === 'overdue') overdue += 1;
      else if (urgency === 'due_today' || urgency === 'upcoming') upcoming += 1;
    }

    return {
      added: mine.length,
      contacted: mine.filter((p) => p.status === 'contacted').length,
      interested: mine.filter((p) => p.status === 'interested').length,
      invited: mine.filter((p) => p.status === 'invited').length,
      confirmed: mine.filter((p) => p.status === 'confirmed').length,
      visited: mine.filter((p) => p.status === 'visited').length,
      application: mine.filter((p) => p.status === 'application').length,
      inducted: mine.filter((p) => p.status === 'inducted').length,
      upcoming,
      overdue,
    };
  }, [prospects, currentUserId, todayIso]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17] tracking-tight">
            Growth Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655F] mt-1">
            One shared pipeline · {activeMembersCount} members · {inductionGoal} inductions in{' '}
            {timeframeDays} days
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="min-h-[44px] px-3.5 rounded-lg border border-[#DCD3C7] bg-white text-xs sm:text-sm font-medium text-[#4B433E] hover:bg-[#FAF8F5] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={onOpenAddProspect}
            className="min-h-[44px] px-4 rounded-lg bg-[#7D1928] hover:bg-[#641320] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Prospect
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EAD4D4] bg-[#F7ECEC] px-4 py-3 text-sm text-[#7D1928]"
        >
          {error}
        </div>
      )}

      {/* Team Summary KPI Cards (5 cards) */}
      <section aria-label="Team Pipeline Summary" className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4">
          <p className="text-xs font-medium text-[#6E655F]">Total Prospects</p>
          <p className="text-2xl font-semibold text-[#1F1A17] mt-1">{teamStats.total}</p>
          <p className="text-[11px] text-[#8E877E] mt-1">Shared team pipeline</p>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4">
          <p className="text-xs font-medium text-[#6E655F]">Contacted</p>
          <p className="text-2xl font-semibold text-[#1F1A17] mt-1">{teamStats.contacted}</p>
          <p className="text-[11px] text-[#8E877E] mt-1">Initial outreach done</p>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4">
          <p className="text-xs font-medium text-[#6E655F]">Invited / Confirmed</p>
          <p className="text-2xl font-semibold text-[#1F1A17] mt-1">
            {teamStats.invitedConfirmed}
          </p>
          <p className="text-[11px] text-[#8E877E] mt-1">Upcoming meeting guests</p>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4">
          <p className="text-xs font-medium text-[#6E655F]">Visitors Attended</p>
          <p className="text-2xl font-semibold text-[#1F1A17] mt-1">{teamStats.visited}</p>
          <p className="text-[11px] text-[#8E877E] mt-1">Visited &amp; beyond</p>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-[#FDFBF8] border border-[#E6DFD5] rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#6E655F]">Inducted / Goal</p>
            <span className="text-xs font-semibold text-[#7D1928]">{teamStats.pct}%</span>
          </div>
          <p className="text-2xl font-semibold text-[#1F1A17] mt-1">
            {teamStats.inducted} <span className="text-sm font-normal text-[#6E655F]">/ {inductionGoal}</span>
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#EAE3D8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#7D1928] transition-all"
              style={{ width: `${teamStats.pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Personalized Member Summary */}
      <section
        aria-label="Your Personal Growth Summary"
        className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-[#1F1A17]">
              Welcome back, {profile?.full_name}
            </h2>
            <p className="text-xs text-[#6E655F]">
              Your personal pipeline contribution &amp; follow-up status
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {myStats.overdue > 0 && (
              <span className="rounded-full bg-[#F7ECEC] border border-[#EAD4D4] px-2.5 py-1 font-medium text-[#7D1928]">
                {myStats.overdue} Overdue
              </span>
            )}
            <span className="rounded-full bg-[#FAF8F5] border border-[#E6DFD5] px-2.5 py-1 font-medium text-[#4B433E]">
              {myStats.upcoming} Upcoming Follow-ups
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center">
          {[
            { label: 'Added', value: myStats.added },
            { label: 'Contacted', value: myStats.contacted },
            { label: 'Interested', value: myStats.interested },
            { label: 'Invited', value: myStats.invited },
            { label: 'Confirmed', value: myStats.confirmed },
            { label: 'Visited', value: myStats.visited },
            { label: 'Application', value: myStats.application },
            { label: 'Inducted', value: myStats.inducted },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg bg-[#FAF8F5] border border-[#EFEAE2] px-2 py-2"
            >
              <div className="text-base font-semibold text-[#1F1A17]">{stat.value}</div>
              <div className="text-[11px] text-[#6E655F] truncate">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Shared Prospect Pipeline Table */}
      <section aria-label="Shared Prospect Pipeline" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1F1A17]">
            Shared Prospect Pipeline
          </h2>
          <span className="text-xs text-[#6E655F]">
            Prioritized: your urgent follow-ups first
          </span>
        </div>

        <ProspectList
          prospects={prospects}
          members={members}
          loading={loading}
          onEditProspect={onEditProspect}
          onDeleteProspect={onDeleteProspect}
          onQuickStatusChange={onQuickStatusChange}
        />
      </section>
    </div>
  );
}
