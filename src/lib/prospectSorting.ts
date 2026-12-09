import { getStatusConfig } from '../constants/statuses';
import type { Prospect, SortMode } from '../types/crm';

export type FollowUpUrgency = 'overdue' | 'due_today' | 'upcoming' | 'none';

export function getTodayIsoDate(referenceDate = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function classifyFollowUp(
  nextFollowUpDate: string | null,
  status: Prospect['status'],
  todayIso = getTodayIsoDate()
): FollowUpUrgency {
  if (!nextFollowUpDate || status === 'inducted' || status === 'not_interested') {
    return 'none';
  }
  if (nextFollowUpDate < todayIso) return 'overdue';
  if (nextFollowUpDate === todayIso) return 'due_today';
  return 'upcoming';
}

/**
 * Deterministic 8-tier priority ranking for the shared prospect pipeline:
 * 1. Logged-in user's overdue follow-ups
 * 2. Logged-in user's follow-ups due today
 * 3. Logged-in user's upcoming follow-ups
 * 4. Logged-in user's remaining prospects
 * 5. Other members' overdue follow-ups
 * 6. Other members' follow-ups due today
 * 7. Other members' upcoming follow-ups
 * 8. Other members' remaining prospects
 */
export function getPriorityTier(
  prospect: Prospect,
  currentUserId: string,
  todayIso = getTodayIsoDate()
): number {
  const isMine = prospect.connected_by === currentUserId;
  const urgency = classifyFollowUp(prospect.next_follow_up_date, prospect.status, todayIso);

  const base = isMine ? 0 : 4;
  switch (urgency) {
    case 'overdue':
      return base + 1;
    case 'due_today':
      return base + 2;
    case 'upcoming':
      return base + 3;
    case 'none':
    default:
      return base + 4;
  }
}

function compareFollowUpDatesAsc(a: string | null, b: string | null): number {
  if (a && b) return a.localeCompare(b);
  if (a && !b) return -1;
  if (!a && b) return 1;
  return 0;
}

export function sortProspects(
  prospects: Prospect[],
  currentUserId: string,
  sortMode: SortMode = 'smart',
  todayIso = getTodayIsoDate()
): Prospect[] {
  const copy = [...prospects];

  copy.sort((a, b) => {
    if (sortMode === 'smart') {
      const tierA = getPriorityTier(a, currentUserId, todayIso);
      const tierB = getPriorityTier(b, currentUserId, todayIso);
      if (tierA !== tierB) return tierA - tierB;

      const dateCmp = compareFollowUpDatesAsc(a.next_follow_up_date, b.next_follow_up_date);
      if (dateCmp !== 0) return dateCmp;

      const nameCmp = a.prospect_name.localeCompare(b.prospect_name);
      if (nameCmp !== 0) return nameCmp;

      return a.id.localeCompare(b.id);
    }

    if (sortMode === 'follow_up_date') {
      const dateCmp = compareFollowUpDatesAsc(a.next_follow_up_date, b.next_follow_up_date);
      if (dateCmp !== 0) return dateCmp;
      return a.prospect_name.localeCompare(b.prospect_name);
    }

    if (sortMode === 'prospect_name') {
      return a.prospect_name.localeCompare(b.prospect_name);
    }

    if (sortMode === 'status') {
      const orderDiff = getStatusConfig(a.status).order - getStatusConfig(b.status).order;
      if (orderDiff !== 0) return orderDiff;
      return a.prospect_name.localeCompare(b.prospect_name);
    }

    if (sortMode === 'connected_by') {
      const nameA = a.connected_member?.full_name ?? '';
      const nameB = b.connected_member?.full_name ?? '';
      const cmp = nameA.localeCompare(nameB);
      if (cmp !== 0) return cmp;
      return a.prospect_name.localeCompare(b.prospect_name);
    }

    // created_at descending
    return b.created_at.localeCompare(a.created_at);
  });

  return copy;
}
