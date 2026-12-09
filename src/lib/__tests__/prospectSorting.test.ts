import { describe, expect, it } from 'vitest';
import { classifyFollowUp, getPriorityTier, sortProspects } from '../prospectSorting';
import type { Prospect } from '../../types/crm';

function makeProspect(overrides: Partial<Prospect>): Prospect {
  return {
    id: overrides.id ?? 'p-1',
    prospect_name: overrides.prospect_name ?? 'Test Prospect',
    company_name: overrides.company_name ?? null,
    business_category: overrides.business_category ?? 'Consulting',
    mobile: overrides.mobile ?? '9999999999',
    connected_by: overrides.connected_by ?? 'user-1',
    status: overrides.status ?? 'new_lead',
    last_contact_date: overrides.last_contact_date ?? null,
    next_follow_up_date: overrides.next_follow_up_date ?? null,
    visitor_meeting_date: overrides.visitor_meeting_date ?? null,
    notes: overrides.notes ?? null,
    created_by: overrides.created_by ?? 'user-1',
    created_at: overrides.created_at ?? '2026-12-01T10:00:00Z',
    updated_at: overrides.updated_at ?? '2026-12-01T10:00:00Z',
    connected_member: overrides.connected_member ?? {
      id: overrides.connected_by ?? 'user-1',
      full_name: 'Member',
      mobile: '9942920082',
    },
  };
}

describe('prospectSorting', () => {
  const today = '2026-12-09';
  const currentUser = 'user-me';

  it('classifies follow-ups accurately relative to today', () => {
    expect(classifyFollowUp('2026-12-08', 'contacted', today)).toBe('overdue');
    expect(classifyFollowUp('2026-12-09', 'contacted', today)).toBe('due_today');
    expect(classifyFollowUp('2026-12-10', 'contacted', today)).toBe('upcoming');
    expect(classifyFollowUp(null, 'new_lead', today)).toBe('none');
    expect(classifyFollowUp('2026-12-01', 'inducted', today)).toBe('none');
    expect(classifyFollowUp('2026-12-01', 'not_interested', today)).toBe('none');
  });

  it('sorts using the exact 8-tier priority hierarchy deterministically', () => {
    const items: Prospect[] = [
      makeProspect({ id: '8', connected_by: 'other', next_follow_up_date: null, prospect_name: 'Other None' }),
      makeProspect({ id: '7', connected_by: 'other', next_follow_up_date: '2026-12-12', prospect_name: 'Other Upcoming' }),
      makeProspect({ id: '6', connected_by: 'other', next_follow_up_date: '2026-12-09', prospect_name: 'Other Today' }),
      makeProspect({ id: '5', connected_by: 'other', next_follow_up_date: '2026-12-05', prospect_name: 'Other Overdue' }),
      makeProspect({ id: '4', connected_by: currentUser, next_follow_up_date: null, prospect_name: 'My None' }),
      makeProspect({ id: '3', connected_by: currentUser, next_follow_up_date: '2026-12-15', prospect_name: 'My Upcoming' }),
      makeProspect({ id: '2', connected_by: currentUser, next_follow_up_date: '2026-12-09', prospect_name: 'My Today' }),
      makeProspect({ id: '1', connected_by: currentUser, next_follow_up_date: '2026-12-07', prospect_name: 'My Overdue' }),
    ];

    const sorted = sortProspects(items, currentUser, 'smart', today);
    expect(sorted.map((p) => p.id)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    expect(sorted.map((p) => getPriorityTier(p, currentUser, today))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });

  it('sorts by next follow-up date ascending within the same tier', () => {
    const items: Prospect[] = [
      makeProspect({ id: 'b', connected_by: currentUser, next_follow_up_date: '2026-12-08' }),
      makeProspect({ id: 'a', connected_by: currentUser, next_follow_up_date: '2026-12-02' }),
    ];
    const sorted = sortProspects(items, currentUser, 'smart', today);
    expect(sorted.map((p) => p.id)).toEqual(['a', 'b']);
  });
});
