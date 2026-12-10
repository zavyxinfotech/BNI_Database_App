import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { DonutChart } from '../components/charts/DonutChart';
import { MemberLineChart } from '../components/charts/MemberLineChart';
import { RevealSection } from '../components/ui/RevealSection';
import { PROSPECT_STATUSES } from '../constants/statuses';
import { downloadReportPdf } from '../lib/pdfReport';
import { classifyFollowUp, getTodayIsoDate } from '../lib/prospectSorting';
import { supabase } from '../lib/supabase';
import type { Profile, Prospect, TeamSettings } from '../types/crm';

interface ReportsPageProps {
  prospects: Prospect[];
  members: Profile[];
  teamSettings: TeamSettings | null;
}

export function ReportsPage({ prospects, members, teamSettings }: ReportsPageProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [completedCount, setCompletedCount] = useState(0);
  const todayIso = getTodayIsoDate();

  useEffect(() => {
    let query = supabase
      .from('follow_up_history')
      .select('id', { count: 'exact', head: true })
      .eq('action', 'completed');

    if (startDate) query = query.gte('created_at', `${startDate}T00:00:00`);
    if (endDate) query = query.lte('created_at', `${endDate}T23:59:59`);

    query.then(({ count }) => {
      setCompletedCount(count ?? 0);
    });
  }, [startDate, endDate]);

  const filteredProspects = useMemo(() => {
    return prospects.filter((p) => {
      const createdDay = p.created_at.slice(0, 10);
      if (startDate && createdDay < startDate) return false;
      if (endDate && createdDay > endDate) return false;
      return true;
    });
  }, [prospects, startDate, endDate]);

  const summary = useMemo(() => {
    const overdue = filteredProspects.filter(
      (p) => classifyFollowUp(p.next_follow_up_date, p.status, todayIso) === 'overdue'
    ).length;
    const visitors = filteredProspects.filter(
      (p) => p.status === 'visited' || p.status === 'application' || p.status === 'inducted'
    ).length;
    const applications = filteredProspects.filter((p) => p.status === 'application').length;
    const inductions = filteredProspects.filter((p) => p.status === 'inducted').length;
    const goal = teamSettings?.induction_goal ?? 10;
    const goalPct = goal > 0 ? Math.min(100, Math.round((inductions / goal) * 100)) : 0;

    return { overdue, visitors, applications, inductions, goal, goalPct };
  }, [filteredProspects, todayIso, teamSettings]);

  const memberRows = useMemo(() => {
    return members
      .filter((m) => m.active)
      .map((m) => {
        const mine = filteredProspects.filter((p) => p.connected_by === m.id);
        const visited = mine.filter(
          (p) => p.status === 'visited' || p.status === 'application' || p.status === 'inducted'
        ).length;
        const applications = mine.filter((p) => p.status === 'application').length;
        const inducted = mine.filter((p) => p.status === 'inducted').length;
        const overdue = mine.filter(
          (p) => classifyFollowUp(p.next_follow_up_date, p.status, todayIso) === 'overdue'
        ).length;
        const conversionRate = mine.length > 0 ? Math.round((inducted / mine.length) * 100) : 0;

        return {
          member: m,
          total: mine.length,
          visited,
          applications,
          inducted,
          overdue,
          conversionRate,
        };
      })
      .sort((a, b) => b.inducted - a.inducted || b.total - a.total);
  }, [members, filteredProspects, todayIso]);

  const handleDownloadPdf = () => {
    const dateRangeLabel =
      startDate || endDate
        ? `${startDate || 'Start'} to ${endDate || 'Present'}`
        : 'All Time';

    downloadReportPdf(
      {
        title: 'BNI Tycoon Growth Team Report',
        subtitle: 'Team conversion, status distribution, and member performance',
        generatedAt: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        dateRangeLabel,
        summary: [
          { label: 'Total Prospects', value: String(filteredProspects.length) },
          { label: 'Follow-ups Completed', value: String(completedCount) },
          { label: 'Overdue Follow-ups', value: String(summary.overdue) },
          { label: 'Visitors Attended', value: String(summary.visitors) },
          { label: 'Applications', value: String(summary.applications) },
          {
            label: 'Inductions vs Goal',
            value: `${summary.inductions} / ${summary.goal} (${summary.goalPct}%)`,
          },
        ],
        statusRows: PROSPECT_STATUSES.map((s) => {
          const count = filteredProspects.filter((p) => p.status === s.value).length;
          const pct =
            filteredProspects.length > 0
              ? Math.round((count / filteredProspects.length) * 100)
              : 0;
          return { label: s.label, count, pct };
        }),
        memberRows: memberRows.map((row) => ({
          name: row.member.full_name,
          total: row.total,
          visited: row.visited,
          applications: row.applications,
          inducted: row.inducted,
          overdue: row.overdue,
          conversionRate: row.conversionRate,
        })),
      },
      `bni-tycoon-report-${todayIso}.pdf`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Reports</h1>
            <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
              Team conversion, member activity, and induction goal analytics
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            aria-label="Download PDF Report"
            title="Download PDF Report"
            className="sm:hidden p-1.5 text-[#7D1928] hover:text-[#641320] bg-transparent border-0 shadow-none cursor-pointer shrink-0"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Report start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="crm-input !w-auto !min-h-[40px] !text-xs"
          />
          <span className="text-xs text-[#6E655F]">to</span>
          <input
            type="date"
            aria-label="Report end date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="crm-input !w-auto !min-h-[40px] !text-xs"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="min-h-[40px] px-3 rounded-lg border border-[#DCD3C7] bg-white text-xs font-medium text-[#7D1928] cursor-pointer"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            aria-label="Download PDF Report"
            title="Download PDF Report"
            className="hidden sm:inline-flex p-1.5 text-[#7D1928] hover:text-[#641320] bg-transparent border-0 shadow-none cursor-pointer"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Prospects', value: filteredProspects.length },
          { label: 'Follow-ups Completed', value: completedCount },
          { label: 'Overdue Follow-ups', value: summary.overdue },
          { label: 'Visitors Attended', value: summary.visitors },
          { label: 'Applications', value: summary.applications },
          { label: 'Inductions', value: `${summary.inductions} / ${summary.goal} (${summary.goalPct}%)` },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#E6DFD5] rounded-xl p-4">
            <p className="text-xs text-[#6E655F]">{card.label}</p>
            <p className="text-lg sm:text-xl font-semibold text-[#1F1A17] mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Status Distribution Donut Chart */}
      <RevealSection>
        <DonutChart
          title="Prospect Status Distribution"
          subtitle="Share of pipeline prospects across all 9 BNI stages"
          centerLabel="Prospects"
          centerValue={filteredProspects.length}
          slices={PROSPECT_STATUSES.map((s) => ({
            id: s.value,
            label: s.label,
            value: filteredProspects.filter((p) => p.status === s.value).length,
            color: s.hex,
          }))}
        />
      </RevealSection>

      {/* Prospects & Conversion by Member Line Graph */}
      <RevealSection>
        <MemberLineChart
          title="Prospects & Conversion by Member"
          subtitle="Member-wise total prospects, inductions, and conversion percentage"
          data={memberRows.map((row) => ({
            id: row.member.id,
            name: row.member.full_name,
            total: row.total,
            inducted: row.inducted,
            conversionRate: row.conversionRate,
          }))}
        />
      </RevealSection>
    </div>
  );
}
