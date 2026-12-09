import { useEffect, useMemo, useState } from 'react';
import { PROSPECT_STATUSES } from '../constants/statuses';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Reports</h1>
          <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
            Team conversion, member activity, and induction goal analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Report start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[40px] rounded-lg border border-[#DCD3C7] bg-white px-2.5 text-xs"
          />
          <span className="text-xs text-[#6E655F]">to</span>
          <input
            type="date"
            aria-label="Report end date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-[40px] rounded-lg border border-[#DCD3C7] bg-white px-2.5 text-xs"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="min-h-[40px] px-3 rounded-lg border border-[#DCD3C7] bg-white text-xs font-medium text-[#7D1928]"
            >
              Reset
            </button>
          )}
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

      {/* Status Distribution */}
      <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#1F1A17]">Prospect Status Distribution</h2>
        <div className="space-y-2.5">
          {PROSPECT_STATUSES.map((s) => {
            const count = filteredProspects.filter((p) => p.status === s.value).length;
            const pct =
              filteredProspects.length > 0
                ? Math.round((count / filteredProspects.length) * 100)
                : 0;
            return (
              <div key={s.value} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1F1A17]">{s.label}</span>
                  <span className="text-[#6E655F]">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F1ECE4] overflow-hidden">
                  <div className={`h-full rounded-full ${s.dotClass}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Member Breakdown Table */}
      <div className="bg-white border border-[#E6DFD5] rounded-xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E6DFD5] bg-[#FDFBF8]">
          <h2 className="text-sm font-semibold text-[#1F1A17]">
            Prospects &amp; Conversion by Member
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6DFD5] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-wider text-[#6E655F]">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-3 text-right">Prospects</th>
                <th className="py-3 px-3 text-right">Visited</th>
                <th className="py-3 px-3 text-right">Applications</th>
                <th className="py-3 px-3 text-right">Inducted</th>
                <th className="py-3 px-3 text-right">Overdue</th>
                <th className="py-3 px-4 text-right">Conversion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {memberRows.map((row) => (
                <tr key={row.member.id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3 px-4 font-medium text-[#1F1A17] whitespace-nowrap">
                    {row.member.full_name}
                  </td>
                  <td className="py-3 px-3 text-right">{row.total}</td>
                  <td className="py-3 px-3 text-right">{row.visited}</td>
                  <td className="py-3 px-3 text-right">{row.applications}</td>
                  <td className="py-3 px-3 text-right font-semibold text-[#1A5E34]">
                    {row.inducted}
                  </td>
                  <td className="py-3 px-3 text-right text-[#7D1928]">{row.overdue}</td>
                  <td className="py-3 px-4 text-right">{row.conversionRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
