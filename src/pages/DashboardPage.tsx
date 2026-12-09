import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ClipboardList,
  Layers,
  PhoneCall,
  Plus,
  PlusCircle,
  RefreshCw,
  Sparkles,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import bniRocketImg from '../assets/bni-rocket.png';
import { ProspectList } from '../components/prospects/ProspectList';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { RevealSection } from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';
import { classifyFollowUp, getTodayIsoDate } from '../lib/prospectSorting';
import type { Profile, Prospect, ProspectStatus, TeamSettings } from '../types/crm';

interface DashboardPageProps {
  prospects: Prospect[];
  members: Profile[];
  teamSettings: TeamSettings | null;
  loading: boolean;
  refreshing?: boolean;
  error: string | null;
  onRefresh: () => Promise<void> | void;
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
  refreshing = false,
  error,
  onRefresh,
  onOpenAddProspect,
  onEditProspect,
  onDeleteProspect,
  onQuickStatusChange,
}: DashboardPageProps) {
  const { profile } = useAuth();
  const [localRefreshing, setLocalRefreshing] = useState(false);
  const currentUserId = profile?.id ?? '';
  const todayIso = getTodayIsoDate();
  const isRefreshing = refreshing || localRefreshing;

  const handleRefreshClick = async () => {
    setLocalRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setLocalRefreshing(false);
    }
  };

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

  const personalStages = [
    {
      label: 'Added',
      value: myStats.added,
      icon: PlusCircle,
      medallionClass: 'bg-gradient-to-br from-white to-[#F2EBFC] text-[#6D28D9]',
    },
    {
      label: 'Contacted',
      value: myStats.contacted,
      icon: PhoneCall,
      medallionClass: 'bg-gradient-to-br from-white to-[#E8F1FE] text-[#2563EB]',
    },
    {
      label: 'Interested',
      value: myStats.interested,
      icon: Users,
      medallionClass: 'bg-gradient-to-br from-white to-[#E6F6EC] text-[#15803D]',
    },
    {
      label: 'Invited',
      value: myStats.invited,
      icon: CalendarCheck,
      medallionClass: 'bg-gradient-to-br from-white to-[#FDF1DF] text-[#B45309]',
    },
    {
      label: 'Confirmed',
      value: myStats.confirmed,
      icon: CheckCircle2,
      medallionClass: 'bg-gradient-to-br from-white to-[#EFE8FC] text-[#6D28D9]',
    },
    {
      label: 'Visited',
      value: myStats.visited,
      icon: UserCheck,
      medallionClass: 'bg-gradient-to-br from-white to-[#E9F2FE] text-[#1D4ED8]',
    },
    {
      label: 'Application',
      value: myStats.application,
      icon: ClipboardList,
      medallionClass: 'bg-gradient-to-br from-white to-[#FCECF2] text-[#BE185D]',
    },
    {
      label: 'Inducted',
      value: myStats.inducted,
      icon: Target,
      medallionClass: 'bg-gradient-to-br from-white to-[#E5F5EB] text-[#166534]',
    },
  ];

  const kpiColumns = [
    {
      title: 'Total Prospects',
      value: teamStats.total,
      subtitle: 'Shared team pipeline',
      icon: Users,
      iconClass: 'bg-[#EFE8FC] text-[#6D28D9]',
    },
    {
      title: 'Contacted',
      value: teamStats.contacted,
      subtitle: 'Initial outreach done',
      icon: PhoneCall,
      iconClass: 'bg-[#E7F2FD] text-[#2563EB]',
    },
    {
      title: 'Invited / Confirmed',
      value: teamStats.invitedConfirmed,
      subtitle: 'Upcoming meeting guests',
      icon: CalendarCheck,
      iconClass: 'bg-[#FDF2E2] text-[#D97706]',
    },
    {
      title: 'Visitors Attended',
      value: teamStats.visited,
      subtitle: 'Visited & beyond',
      icon: UserCheck,
      iconClass: 'bg-[#EBF2FE] text-[#1D4ED8]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Welcome Section (Matches Image 3 Wave-Based Floating Layout) */}
      <RevealSection>
        <section
          aria-label="Your Personal Growth Summary"
          className="glass-flowing-hero rounded-3xl relative overflow-hidden px-4 py-5 sm:px-7 sm:py-6"
        >
          {/* Flowing decorative wave background */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 260"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-80"
          >
            <defs>
              <linearGradient id="welcomeWaveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F5EEFC" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#E1CEF9" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#F4D5EB" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="welcomeWaveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#EFE5FB" stopOpacity="0.35" />
                <stop offset="65%" stopColor="#DFC9F8" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#F8DCEB" stopOpacity="0.35" />
              </linearGradient>
            </defs>
            <path
              d="M620,0 C740,120 960,20 1200,115 L1200,0 Z"
              fill="url(#welcomeWaveGrad1)"
            />
            <path
              d="M0,175 C210,105 420,210 660,145 C890,85 1050,155 1200,110 L1200,260 L0,260 Z"
              fill="url(#welcomeWaveGrad2)"
            />
          </svg>

          <div className="relative z-10 space-y-5 sm:space-y-6">
            {/* Greeting + Follow-up Pill + Floating Rocket */}
            <div className="flex items-start justify-between gap-2 sm:gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <h2 className="text-lg sm:text-[26px] font-normal text-[#1F1A17] tracking-tight flex items-center gap-2 leading-snug">
                  <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-[#7D1928] shrink-0" aria-hidden="true" />
                  <span className="break-words">Welcome back, {profile?.full_name}</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#655C6E]">
                  Your personal pipeline contribution &amp; follow-up status
                </p>

                {/* Mobile follow-up pill sits cleanly under subtitle with zero blank gap */}
                <div className="pt-1.5 flex flex-wrap items-center gap-2 sm:hidden">
                  {myStats.overdue > 0 && (
                    <span className="rounded-full bg-[#F7ECEC] border border-[#EAD4D4] px-2.5 py-1 text-[11px] font-medium text-[#7D1928]">
                      {myStats.overdue} Overdue
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#E5DDF2] shadow-sm px-3 py-1 text-xs font-medium text-[#4A4254]">
                    <CalendarClock className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
                    {myStats.upcoming} Upcoming Follow-ups
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <img
                  src={bniRocketImg}
                  alt=""
                  aria-hidden="true"
                  className="rocket-gentle-float h-16 sm:h-24 w-auto object-contain select-none -mt-1"
                />

                {/* Desktop follow-up pill sits neatly below rocket above the timeline */}
                <div className="hidden sm:flex flex-wrap items-center justify-end gap-2">
                  {myStats.overdue > 0 && (
                    <span className="rounded-full bg-[#F7ECEC] border border-[#EAD4D4] px-3 py-1 text-xs font-medium text-[#7D1928]">
                      {myStats.overdue} Overdue
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#E5DDF2] shadow-[0_4px_14px_-4px_rgba(96,54,140,0.2)] px-3.5 py-1.5 text-xs font-medium text-[#4A4254]">
                    <CalendarClock className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
                    {myStats.upcoming} Upcoming Follow-ups
                  </span>
                </div>
              </div>
            </div>

            {/* 8 Pipeline Stages — Flowing Wave Timeline on Desktop, Balanced 4x2 Grid on Mobile */}
            <div className="relative pt-1">
              {/* Desktop flowing sine wave behind medallions */}
              <svg
                aria-hidden="true"
                viewBox="0 0 1000 44"
                preserveAspectRatio="none"
                className="hidden md:block pointer-events-none absolute left-10 right-10 top-[6px] h-9 w-[calc(100%-5rem)]"
              >
                <path
                  d="M0,22 Q70,4 140,22 T285,22 T430,22 T575,22 T720,22 T860,22 T1000,22"
                  fill="none"
                  stroke="#D5C2F0"
                  strokeWidth="1.75"
                />
              </svg>

              <div className="grid grid-cols-4 md:grid-cols-8 gap-y-4 gap-x-2 sm:gap-x-3 relative">
                {personalStages.map((stage, idx) => {
                  const Icon = stage.icon;
                  return (
                    <div
                      key={stage.label}
                      style={{ animationDelay: `${idx * 45}ms` }}
                      className="kpi-stagger-item flex flex-col items-center text-center min-w-0"
                    >
                      <div
                        className={`stage-medallion h-10 w-10 sm:h-11 sm:w-11 rounded-full border border-white/90 flex items-center justify-center shrink-0 ${stage.medallionClass}`}
                      >
                        <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.85} />
                      </div>
                      <span className="mt-2 text-base sm:text-lg font-medium text-[#1F1A17] leading-tight">
                        <AnimatedNumber value={stage.value} />
                      </span>
                      <span className="mt-0.5 text-[11px] sm:text-xs font-normal text-[#554C5E] truncate max-w-full">
                        {stage.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EAD4D4] bg-[#F7ECEC] px-4 py-3 text-sm text-[#7D1928]"
        >
          {error}
        </div>
      )}

      {/* 2. Growth Dashboard Section (Matches Image 3 Minimal Flowing Stats Layout) */}
      <RevealSection>
        <section
          aria-label="Team Pipeline Summary"
          className="glass-flowing-hero rounded-3xl relative overflow-hidden px-4 py-5 sm:px-7 sm:py-6 space-y-5"
        >
          {/* Subtle decorative top-right wave */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 170"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full opacity-60"
          >
            <defs>
              <linearGradient id="growthWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F5EEFC" stopOpacity="0.15" />
                <stop offset="55%" stopColor="#E1CEF9" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#F8DCEB" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <path
              d="M0,55 C320,120 620,15 920,80 C1040,105 1130,68 1200,48 L1200,0 L0,0 Z"
              fill="url(#growthWaveGrad)"
            />
          </svg>

          {/* Growth Dashboard Header */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 rounded-full bg-gradient-to-br from-white to-[#EFE6FC] border border-white/90 text-[#6D28D9] flex items-center justify-center shrink-0 shadow-[0_6px_16px_-6px_rgba(109,40,217,0.28)]">
                <ChartNoAxesColumnIncreasing className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-[22px] font-normal text-[#1F1A17] tracking-tight">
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
                onClick={handleRefreshClick}
                disabled={isRefreshing}
                aria-busy={isRefreshing}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#E2D9F3] bg-white/90 text-xs sm:text-sm font-medium text-[#4A4254] hover:bg-white disabled:opacity-70 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </button>
              <button
                type="button"
                onClick={onOpenAddProspect}
                className="min-h-[44px] px-4 rounded-xl bg-[#7D1928] hover:bg-[#641320] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Prospect
              </button>
            </div>
          </div>

          {/* Flowing Horizontal KPI Row (Desktop) / Compact Rows (Mobile) */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#E6DCF2]/80">
            {kpiColumns.map((kpi, idx) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.title}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  className="kpi-stagger-item py-3 first:pt-1 last:pb-1 lg:py-1 lg:px-4 first:lg:pl-0 last:lg:pr-0 flex items-center justify-between lg:flex-col lg:items-start lg:justify-between gap-2.5 min-w-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${kpi.iconClass}`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.85} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[#4A4254] truncate">
                        {kpi.title}
                      </p>
                      <p className="text-lg font-medium text-[#1F1A17] leading-tight lg:hidden mt-0.5">
                        <AnimatedNumber value={kpi.value} />
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end lg:items-start shrink-0">
                    <p className="hidden lg:block text-[28px] font-medium text-[#1F1A17] leading-none">
                      <AnimatedNumber value={kpi.value} />
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#73697D] lg:mt-1.5">
                      {kpi.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Inducted / Goal */}
            <div
              style={{ animationDelay: '220ms' }}
              className="kpi-stagger-item pt-3 pb-1 lg:py-1 lg:pl-4 flex flex-col justify-between gap-2.5 min-w-0"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-full bg-[#FCEAF1] text-[#7D1928] flex items-center justify-center shrink-0">
                  <Target className="h-4 w-4" strokeWidth={1.85} />
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#4A4254] truncate">
                  Inducted / Goal
                </p>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-lg sm:text-2xl lg:text-[28px] font-medium text-[#1F1A17] leading-none">
                    <AnimatedNumber value={teamStats.inducted} />{' '}
                    <span className="text-sm sm:text-base font-normal text-[#655C6E]">
                      / {inductionGoal}
                    </span>
                  </p>
                  <span className="text-xs font-medium text-[#7D1928]">{teamStats.pct}%</span>
                </div>
                <div className="mt-2 lg:mt-2.5 h-1.5 w-full rounded-full bg-[#E6DCF2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7D1928] to-[#DB2777] transition-all duration-700 ease-out"
                    style={{ width: `${teamStats.pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* 3. Shared Prospect Pipeline Table */}
      <RevealSection>
        <section aria-label="Shared Prospect Pipeline" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-medium text-[#1F1A17] flex items-center gap-2">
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
