import { useMemo } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  Layers,
  PhoneCall,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import bniRocketImg from '../assets/bni-rocket.png';
import growthChartImg from '../assets/growth-chart.png';
import { ProspectList } from '../components/prospects/ProspectList';
import { RevealSection } from '../components/ui/RevealSection';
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

  const personalBadges = [
    { label: 'Added', value: myStats.added, boxClass: 'bg-[#F4EFFC]/90 border-[#E4D8F8] text-[#5B21B6]' },
    { label: 'Contacted', value: myStats.contacted, boxClass: 'bg-[#EEF5FC]/90 border-[#D7E6F8] text-[#1D4ED8]' },
    { label: 'Interested', value: myStats.interested, boxClass: 'bg-[#ECF8F1]/90 border-[#CEEBD9] text-[#15803D]' },
    { label: 'Invited', value: myStats.invited, boxClass: 'bg-[#FDF4E7]/90 border-[#F5E0BC] text-[#B45309]' },
    { label: 'Confirmed', value: myStats.confirmed, boxClass: 'bg-[#F3EEFC]/90 border-[#DFD3F6] text-[#6D28D9]' },
    { label: 'Visited', value: myStats.visited, boxClass: 'bg-[#EEF4FC]/90 border-[#D4E3F7] text-[#1E40AF]' },
    { label: 'Application', value: myStats.application, boxClass: 'bg-[#FDEFF4]/90 border-[#F7D4E0] text-[#BE185D]' },
    { label: 'Inducted', value: myStats.inducted, boxClass: 'bg-[#E9F7EF]/90 border-[#C5E8D3] text-[#166534]' },
  ];

  const kpiCards = [
    {
      title: 'Total Prospects',
      value: teamStats.total,
      subtitle: 'Shared team pipeline',
      icon: Users,
      iconBg: 'bg-[#EFE8FC] text-[#6D28D9]',
    },
    {
      title: 'Contacted',
      value: teamStats.contacted,
      subtitle: 'Initial outreach done',
      icon: PhoneCall,
      iconBg: 'bg-[#E7F2FD] text-[#2563EB]',
    },
    {
      title: 'Invited / Confirmed',
      value: teamStats.invitedConfirmed,
      subtitle: 'Upcoming meeting guests',
      icon: CalendarCheck,
      iconBg: 'bg-[#FDF2E2] text-[#D97706]',
    },
    {
      title: 'Visitors Attended',
      value: teamStats.visited,
      subtitle: 'Visited & beyond',
      icon: UserCheck,
      iconBg: 'bg-[#EBF2FE] text-[#1D4ED8]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header — Transparent icon directly beside Growth Dashboard */}
      <RevealSection>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={growthChartImg}
              alt=""
              aria-hidden="true"
              className="h-10 w-10 sm:h-11 sm:w-11 object-contain shrink-0 select-none"
            />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17] tracking-tight">
                Growth Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-[#655C6E] mt-0.5 break-words">
                One shared pipeline · {activeMembersCount} members · {inductionGoal} inductions in{' '}
                {timeframeDays} days
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E2D9F3] bg-white/85 text-xs sm:text-sm font-medium text-[#4A4254] hover:bg-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={onOpenAddProspect}
              className="min-h-[44px] px-4 rounded-xl bg-[#7D1928] hover:bg-[#641320] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Prospect
            </button>
          </div>
        </div>
      </RevealSection>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EAD4D4] bg-[#F7ECEC] px-4 py-3 text-sm text-[#7D1928]"
        >
          {error}
        </div>
      )}

      {/* Team Summary KPI Cards — Title aligned top-right, medium weight, larger counts */}
      <RevealSection>
        <section
          aria-label="Team Pipeline Summary"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="glass-kpi-card rounded-2xl p-4 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-medium text-[#5A5163] text-right leading-snug">
                    {card.title}
                  </p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-[#1F1A17] leading-none">{card.value}</p>
                  <p className="text-xs text-[#7A7085] mt-1.5">{card.subtitle}</p>
                </div>
              </div>
            );
          })}

          <div className="sm:col-span-2 lg:col-span-1 glass-kpi-card rounded-2xl p-4 flex flex-col justify-between gap-3 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="h-9 w-9 rounded-xl bg-[#FCEAF1] text-[#7D1928] flex items-center justify-center shrink-0">
                <Target className="h-4 w-4" />
              </div>
              <p className="text-sm font-medium text-[#5A5163] text-right leading-snug">
                Inducted / Goal
              </p>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-bold text-[#1F1A17] leading-none">
                  {teamStats.inducted}{' '}
                  <span className="text-base font-normal text-[#655C6E]">/ {inductionGoal}</span>
                </p>
                <span className="text-xs font-semibold text-[#7D1928]">{teamStats.pct}%</span>
              </div>
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#E8E0F2] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7D1928] to-[#DB2777] transition-all"
                  style={{ width: `${teamStats.pct}%` }}
                />
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Personalized Member Summary — Seamless blend (no card container) with non-overlapping Rocket */}
      <RevealSection>
        <section aria-label="Your Personal Growth Summary" className="py-1 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-[#1F1A17] flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#7D1928] shrink-0" aria-hidden="true" />
                <span className="break-words">Welcome back, {profile?.full_name}</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#655C6E] mt-0.5">
                Your personal pipeline contribution &amp; follow-up status
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {myStats.overdue > 0 && (
                  <span className="rounded-full bg-[#F7ECEC] border border-[#EAD4D4] px-2.5 py-1 font-medium text-[#7D1928]">
                    {myStats.overdue} Overdue
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-[#E2D9F3] px-3 py-1 font-medium text-[#4A4254]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
                  {myStats.upcoming} Upcoming Follow-ups
                </span>
              </div>

              <img
                src={bniRocketImg}
                alt=""
                aria-hidden="true"
                className="rocket-gentle-float h-14 sm:h-16 w-auto object-contain shrink-0 select-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center">
            {personalBadges.map((stat) => (
              <div
                key={stat.label}
                className={`rounded-xl border px-1.5 sm:px-2 py-2.5 min-w-0 ${stat.boxClass}`}
              >
                <div className="text-base sm:text-lg font-bold leading-tight">{stat.value}</div>
                <div className="text-[11px] font-medium text-[#4A4254] truncate mt-0.5">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      </RevealSection>

      {/* Shared Prospect Pipeline Table */}
      <RevealSection>
        <section aria-label="Shared Prospect Pipeline" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-[#1F1A17] flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
              <span>Shared Prospect Pipeline</span>
            </h2>
            <span className="text-xs text-[#655C6E] inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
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
      </RevealSection>
    </div>
  );
}
