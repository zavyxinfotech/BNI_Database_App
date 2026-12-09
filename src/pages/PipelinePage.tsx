import React, { useMemo, useState } from 'react';
import { PROSPECT_STATUSES } from '../constants/statuses';
import { useAuth } from '../context/AuthContext';
import { formatDisplayDate } from '../lib/formatters';
import type { Prospect, ProspectStatus } from '../types/crm';

interface PipelinePageProps {
  prospects: Prospect[];
  onEditProspect: (prospect: Prospect) => void;
  onQuickStatusChange: (prospect: Prospect, newStatus: ProspectStatus) => Promise<void> | void;
}

export function PipelinePage({
  prospects,
  onEditProspect,
  onQuickStatusChange,
}: PipelinePageProps) {
  const { profile, isAdmin } = useAuth();
  const currentUserId = profile?.id ?? '';
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProspectStatus | null>(null);

  const totalProspects = prospects.length;

  const grouped = useMemo(() => {
    const map: Record<ProspectStatus, Prospect[]> = {
      new_lead: [],
      contacted: [],
      interested: [],
      invited: [],
      confirmed: [],
      visited: [],
      application: [],
      inducted: [],
      not_interested: [],
    };
    for (const p of prospects) {
      if (map[p.status]) map[p.status].push(p);
    }
    return map;
  }, [prospects]);

  const canEdit = (p: Prospect) =>
    isAdmin || p.connected_by === currentUserId || p.created_by === currentUserId;

  const handleDrop = async (e: React.DragEvent, targetStage: ProspectStatus) => {
    e.preventDefault();
    setDragOverStage(null);
    const prospectId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    if (!prospectId) return;

    const item = prospects.find((p) => p.id === prospectId);
    if (!item || item.status === targetStage || !canEdit(item)) return;
    await onQuickStatusChange(item, targetStage);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Visual Pipeline</h1>
        <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
          All 9 BNI Tycoon stages · Drag or use the stage selector to update status
        </p>
      </div>

      {/* Desktop Kanban Board */}
      <div className="hidden lg:flex gap-3 overflow-x-auto pb-4">
        {PROSPECT_STATUSES.map((stage) => {
          const items = grouped[stage.value];
          const pct =
            totalProspects > 0 ? Math.round((items.length / totalProspects) * 100) : 0;

          return (
            <div
              key={stage.value}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.value);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => handleDrop(e, stage.value)}
              className={`w-72 shrink-0 rounded-xl border bg-[#FDFBF8] flex flex-col max-h-[72vh] transition-colors ${
                dragOverStage === stage.value ? 'border-[#7D1928]' : 'border-[#E6DFD5]'
              }`}
            >
              <div className="p-3 border-b border-[#E6DFD5] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-2 w-2 rounded-full ${stage.dotClass}`} />
                  <h2 className="text-xs font-semibold text-[#1F1A17] truncate">
                    {stage.label}
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-[#6E655F] whitespace-nowrap">
                  {items.length} ({pct}%)
                </span>
              </div>

              <div className="p-2.5 space-y-2 overflow-y-auto flex-1">
                {items.length === 0 ? (
                  <p className="text-xs text-[#9E948B] text-center py-6">No prospects</p>
                ) : (
                  items.map((p) => {
                    const editable = canEdit(p);
                    return (
                      <div
                        key={p.id}
                        draggable={editable}
                        onDragStart={(e) => {
                          setDraggingId(p.id);
                          e.dataTransfer.setData('text/plain', p.id);
                        }}
                        className="rounded-lg border border-[#E6DFD5] bg-white p-3 space-y-2 hover:border-[#CFC4B5]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onEditProspect(p)}
                            className="text-left text-sm font-medium text-[#1F1A17] hover:text-[#7D1928] cursor-pointer"
                          >
                            {p.prospect_name}
                          </button>
                          {p.connected_by === currentUserId && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F6EAEC] text-[#7D1928] shrink-0">
                              Yours
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6E655F]">
                          {p.business_category}
                          {p.company_name ? ` · ${p.company_name}` : ''}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#6E655F]">
                          <span>{p.connected_member?.full_name ?? '—'}</span>
                          <span>{formatDisplayDate(p.next_follow_up_date)}</span>
                        </div>
                        {editable && (
                          <select
                            aria-label={`Move ${p.prospect_name} to stage`}
                            value={p.status}
                            onChange={(e) =>
                              onQuickStatusChange(p, e.target.value as ProspectStatus)
                            }
                            className="w-full rounded-md border border-[#DCD3C7] bg-[#FAF8F5] px-2 py-1 text-xs text-[#1F1A17] focus:outline-none focus:border-[#7D1928]"
                          >
                            {PROSPECT_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile / Tablet Compact Stage Sections */}
      <div className="lg:hidden space-y-3">
        {PROSPECT_STATUSES.map((stage) => {
          const items = grouped[stage.value];
          const pct =
            totalProspects > 0 ? Math.round((items.length / totalProspects) * 100) : 0;

          return (
            <details
              key={stage.value}
              open={items.length > 0 && stage.value !== 'not_interested'}
              className="bg-white border border-[#E6DFD5] rounded-xl overflow-hidden"
            >
              <summary className="px-4 py-3 flex items-center justify-between cursor-pointer list-none bg-[#FDFBF8]">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#1F1A17]">
                  <span className={`h-2 w-2 rounded-full ${stage.dotClass}`} />
                  {stage.label}
                </span>
                <span className="text-xs font-medium text-[#6E655F]">
                  {items.length} · {pct}%
                </span>
              </summary>
              <div className="divide-y divide-[#EFEAE2]">
                {items.length === 0 ? (
                  <p className="px-4 py-4 text-xs text-[#8E877E]">No prospects in this stage.</p>
                ) : (
                  items.map((p) => (
                    <div key={p.id} className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onEditProspect(p)}
                          className="text-sm font-medium text-[#1F1A17] text-left"
                        >
                          {p.prospect_name}
                        </button>
                        <span className="text-xs text-[#6E655F]">
                          {p.connected_member?.full_name ?? '—'}
                        </span>
                      </div>
                      {canEdit(p) && (
                        <select
                          aria-label={`Change stage for ${p.prospect_name}`}
                          value={p.status}
                          onChange={(e) =>
                            onQuickStatusChange(p, e.target.value as ProspectStatus)
                          }
                          className="w-full min-h-[40px] rounded-lg border border-[#DCD3C7] bg-[#FAF8F5] px-2.5 text-xs"
                        >
                          {PROSPECT_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
