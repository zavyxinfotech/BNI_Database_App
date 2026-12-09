import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Phone,
  Search,
  Trash2,
} from 'lucide-react';
import { getStatusConfig, PROSPECT_STATUSES } from '../../constants/statuses';
import { useAuth } from '../../context/AuthContext';
import { formatDisplayDate, normalizeUpperName, toTelHref } from '../../lib/formatters';
import { classifyFollowUp, getTodayIsoDate, sortProspects } from '../../lib/prospectSorting';
import type { Profile, Prospect, ProspectStatus, SortMode } from '../../types/crm';
import { StatusBadge } from '../ui/StatusBadge';

interface ProspectListProps {
  prospects: Prospect[];
  members: Profile[];
  loading?: boolean;
  onEditProspect: (prospect: Prospect) => void;
  onDeleteProspect?: (prospect: Prospect) => void;
  onQuickStatusChange?: (prospect: Prospect, newStatus: ProspectStatus) => void;
  initialScope?: 'all' | 'mine';
}

const PAGE_SIZE = 20;

export function ProspectList({
  prospects,
  members,
  loading = false,
  onEditProspect,
  onDeleteProspect,
  onQuickStatusChange,
  initialScope = 'all',
}: ProspectListProps) {
  const { profile } = useAuth();
  const currentUserId = profile?.id ?? '';

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'mine' | 'overdue'>(initialScope);
  const [dateFilter, setDateFilter] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('smart');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
      setPage(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const todayIso = getTodayIsoDate();

  const memberNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      map.set(m.id, m.full_name);
    }
    return map;
  }, [members]);

  const filteredAndSorted = useMemo(() => {
    const filtered = prospects.filter((p) => {
      if (scopeFilter === 'mine' && p.connected_by !== currentUserId) return false;
      if (
        scopeFilter === 'overdue' &&
        classifyFollowUp(p.next_follow_up_date, p.status, todayIso) !== 'overdue'
      ) {
        return false;
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (memberFilter !== 'all' && p.connected_by !== memberFilter) return false;
      if (dateFilter && p.next_follow_up_date !== dateFilter) return false;

      if (debouncedSearch) {
        const nameMatch = p.prospect_name.toLowerCase().includes(debouncedSearch);
        const companyMatch = (p.company_name ?? '').toLowerCase().includes(debouncedSearch);
        const mobileMatch = (p.mobile ?? '').toLowerCase().includes(debouncedSearch);
        const categoryMatch = p.business_category.toLowerCase().includes(debouncedSearch);
        const connectedName = (
          p.connected_member?.full_name ??
          memberNameById.get(p.connected_by) ??
          ''
        ).toLowerCase();
        const memberMatch = connectedName.includes(debouncedSearch);
        if (!nameMatch && !companyMatch && !mobileMatch && !categoryMatch && !memberMatch) {
          return false;
        }
      }

      return true;
    });

    return sortProspects(filtered, currentUserId, sortMode, todayIso);
  }, [
    prospects,
    memberNameById,
    scopeFilter,
    currentUserId,
    todayIso,
    statusFilter,
    memberFilter,
    dateFilter,
    debouncedSearch,
    sortMode,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredAndSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const canEditProspect = (_p: Prospect) => Boolean(currentUserId);

  const renderFollowUpBadge = (p: Prospect) => {
    const urgency = classifyFollowUp(p.next_follow_up_date, p.status, todayIso);
    const formatted = formatDisplayDate(p.next_follow_up_date);
    if (!p.next_follow_up_date) {
      return <span className="text-xs text-[#8E877E]">—</span>;
    }
    if (urgency === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-[#F7ECEC] border border-[#EAD4D4] px-2 py-0.5 text-xs font-medium text-[#7D1928]">
          Overdue · {formatted}
        </span>
      );
    }
    if (urgency === 'due_today') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF4E2] border border-[#F5E1B8] px-2 py-0.5 text-xs font-medium text-[#8A5A12]">
          Today · {formatted}
        </span>
      );
    }
    return <span className="text-xs text-[#4B433E]">{formatted}</span>;
  };

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar (Borderless, clean) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#6E655F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search prospect, company, category, mobile, or member..."
              aria-label="Search prospects"
              className="crm-input !pl-9 !min-h-[40px]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Prospects' },
                { id: 'mine', label: 'My Prospects' },
                { id: 'overdue', label: 'Overdue' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setScopeFilter(tab.id);
                  setPage(1);
                }}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  scopeFilter === tab.id
                    ? 'bg-[#7D1928] text-white border-[#7D1928]'
                    : 'bg-white text-[#4B433E] border-[#DCD3C7] hover:bg-[#FAF8F5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="crm-input !min-h-[40px] !text-xs"
          >
            <option value="all">All Statuses</option>
            {PROSPECT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by connected member"
            value={memberFilter}
            onChange={(e) => {
              setMemberFilter(e.target.value);
              setPage(1);
            }}
            className="crm-input !min-h-[40px] !text-xs"
          >
            <option value="all">All Members</option>
            {members
              .filter((m) => m.active)
              .sort((a, b) => a.full_name.localeCompare(b.full_name))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {normalizeUpperName(m.full_name)}
                </option>
              ))}
          </select>

          <div className="relative">
            <Calendar className="h-3.5 w-3.5 text-[#6E655F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              aria-label="Filter by follow-up date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="crm-input !min-h-[40px] !pl-8 !text-xs"
            />
          </div>

          <select
            aria-label="Sort prospects"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="crm-input !min-h-[40px] !text-xs"
          >
            <option value="smart">Sort: Priority (My Urgent First)</option>
            <option value="follow_up_date">Sort: Next Follow-up Date</option>
            <option value="prospect_name">Sort: Prospect Name (A–Z)</option>
            <option value="status">Sort: Pipeline Stage</option>
            <option value="connected_by">Sort: Connected By</option>
            <option value="created_at">Sort: Recently Added</option>
          </select>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="p-6 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-14 rounded-lg bg-[#F5F1EB] animate-pulse" />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-[#1F1A17]">No prospects match your filters</p>
          <p className="text-xs text-[#6E655F] mt-1">
            Try clearing your search or add a new prospect to the shared pipeline.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD5] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-wider text-[#6E655F]">
                  <th className="py-3 pl-4 pr-2 w-10">#</th>
                  <th className="py-3 px-3">Prospect</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Connected By</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Next Follow-up</th>
                  <th className="py-3 px-3">Next Action / Notes</th>
                  <th className="py-3 pl-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2] text-sm">
                {paginated.map((p, idx) => {
                  const rowNum = (safePage - 1) * PAGE_SIZE + idx + 1;
                  const isMine = p.connected_by === currentUserId;
                  const editable = canEditProspect(p);
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-[#FAF8F5] transition-colors ${
                        isMine ? 'bg-[#FDFBFA]' : 'bg-white'
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-2 text-xs text-[#8E877E] align-top">
                        {rowNum}
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        <div className="font-medium text-[#1F1A17] flex items-center gap-1.5">
                          <span>{normalizeUpperName(p.prospect_name)}</span>
                          {isMine && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F6EAEC] text-[#7D1928]">
                              Yours
                            </span>
                          )}
                        </div>
                        {(p.company_name || p.mobile) && (
                          <div className="text-xs text-[#6E655F] mt-0.5 flex flex-wrap items-center gap-x-2">
                            {p.company_name && <span>{p.company_name}</span>}
                            {p.mobile && (
                              <a
                                href={toTelHref(p.mobile)}
                                className="text-[#7D1928] hover:underline"
                              >
                                {p.mobile}
                              </a>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#4B433E] align-top">
                        {p.business_category}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#4B433E] align-top whitespace-nowrap">
                        {p.connected_member?.full_name
                          ? normalizeUpperName(p.connected_member.full_name)
                          : '—'}
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        {editable && onQuickStatusChange ? (
                          <select
                            aria-label={`Change status for ${p.prospect_name}`}
                            value={p.status}
                            onChange={(e) =>
                              onQuickStatusChange(p, e.target.value as ProspectStatus)
                            }
                            className={`rounded-full px-2.5 py-1 text-xs font-medium focus:outline-none focus:border-[#7D1928] cursor-pointer ${getStatusConfig(p.status).badgeClass}`}
                          >
                            {PROSPECT_STATUSES.map((s) => (
                              <option key={s.value} value={s.value} className="bg-white text-[#1F1A17]">
                                {s.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge status={p.status} />
                        )}
                      </td>
                      <td className="py-3.5 px-3 align-top whitespace-nowrap">
                        {renderFollowUpBadge(p)}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#4B433E] align-top max-w-xs">
                        <p className="line-clamp-2">{p.notes || '—'}</p>
                      </td>
                      <td className="py-3.5 pl-2 pr-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {p.mobile && (
                            <a
                              href={toTelHref(p.mobile)}
                              className="p-2 rounded-lg text-[#15803D] hover:bg-[#EAF6EE] shadow-none"
                              aria-label={`Call ${p.prospect_name}`}
                              title="Call prospect"
                            >
                              <Phone className="h-4 w-4 text-[#15803D] fill-[#15803D]" />
                            </a>
                          )}
                          {editable && (
                            <button
                              type="button"
                              onClick={() => onEditProspect(p)}
                              className="p-2 rounded-lg text-[#6E655F] hover:text-[#1F1A17] hover:bg-[#F3EFE9] cursor-pointer"
                              aria-label={`Edit ${p.prospect_name}`}
                              title="Edit prospect"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                          {editable && onDeleteProspect && (
                            <button
                              type="button"
                              onClick={() => onDeleteProspect(p)}
                              className="p-2 rounded-lg text-[#6E655F] hover:text-[#8B1E2E] hover:bg-[#F7ECEC] cursor-pointer"
                              aria-label={`Delete ${p.prospect_name}`}
                              title="Delete prospect"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Prospect Cards */}
          <div className="md:hidden divide-y divide-[#EFEAE2]">
            {paginated.map((p) => {
              const isMine = p.connected_by === currentUserId;
              const editable = canEditProspect(p);
              return (
                <div
                  key={p.id}
                  className={`p-4 space-y-3 overflow-hidden ${isMine ? 'bg-[#FDFBFA]' : 'bg-white'}`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-semibold text-[#1F1A17] break-normal">
                            {normalizeUpperName(p.prospect_name)}
                          </h3>
                          {isMine && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F6EAEC] text-[#7D1928] shrink-0">
                              Yours
                            </span>
                          )}
                        </div>
                        {p.company_name && (
                          <p className="text-xs text-[#6E655F] break-words mt-0.5">
                            {p.company_name}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0">
                        {editable && onQuickStatusChange ? (
                          <select
                            aria-label={`Change status for ${p.prospect_name}`}
                            value={p.status}
                            onChange={(e) =>
                              onQuickStatusChange(p, e.target.value as ProspectStatus)
                            }
                            className={`max-w-[140px] rounded-full px-2.5 py-1 text-xs font-medium focus:outline-none focus:border-[#7D1928] cursor-pointer ${getStatusConfig(p.status).badgeClass}`}
                          >
                            {PROSPECT_STATUSES.map((s) => (
                              <option key={s.value} value={s.value} className="bg-white text-[#1F1A17]">
                                {s.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge status={p.status} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs text-[#4B433E]">
                    <div className="min-w-0">
                      <span className="text-[#8E877E] block text-[11px]">Category</span>
                      <span className="font-medium break-words block">{p.business_category}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[#8E877E] block text-[11px]">Connected By</span>
                      <span className="font-medium break-normal block">
                        {p.connected_member?.full_name
                          ? normalizeUpperName(p.connected_member.full_name)
                          : '—'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="min-w-0">
                      <span className="text-[#8E877E] block text-[11px]">Next Follow-up</span>
                      {renderFollowUpBadge(p)}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {p.mobile && (
                        <a
                          href={toTelHref(p.mobile)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#15803D] hover:bg-[#EAF6EE] shadow-none"
                          aria-label={`Call ${p.prospect_name}`}
                        >
                          <Phone className="h-4 w-4 text-[#15803D] fill-[#15803D]" />
                        </a>
                      )}
                      {editable && (
                        <button
                          type="button"
                          onClick={() => onEditProspect(p)}
                          className="min-h-[44px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#1F1A17] hover:bg-[#F3EFE9] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      )}
                      {editable && onDeleteProspect && (
                        <button
                          type="button"
                          onClick={() => onDeleteProspect(p)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#7D1928] hover:bg-[#F7ECEC] cursor-pointer"
                          aria-label={`Delete ${p.prospect_name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {p.notes && (
                    <p className="text-xs text-[#6E655F] bg-[#FAF8F5] rounded-lg px-3 py-2 border border-[#EFEAE2] break-words">
                      {p.notes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-[#E6DFD5] bg-[#FDFBF8] flex items-center justify-between gap-3 text-xs text-[#6E655F]">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredAndSorted.length)} of{' '}
              {filteredAndSorted.length} prospects
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#DCD3C7] bg-white disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium text-[#1F1A17]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#DCD3C7] bg-white disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
