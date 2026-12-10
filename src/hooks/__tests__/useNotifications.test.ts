import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useNotifications } from '../useNotifications';
import type { Prospect } from '../../types/crm';

const mockLogs = [
  {
    id: 'log-other',
    actor_id: 'other-user',
    action: 'prospect_created',
    entity_type: 'prospect',
    entity_id: 'prospect-vasuki',
    metadata: { prospect_name: 'Vasuki Thangaraj' },
    created_at: '2026-12-09T10:00:00Z',
  },
  {
    id: 'log-mine',
    actor_id: 'user-elangovan',
    action: 'prospect_created',
    entity_type: 'prospect',
    entity_id: 'prospect-mine',
    metadata: { prospect_name: 'My Own Lead' },
    created_at: '2026-12-09T11:00:00Z',
  },
];

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({
          limit: () => ({
            eq: async () => ({
              data: mockLogs.filter((l) => l.actor_id === 'user-elangovan'),
              error: null,
            }),
            or: async () => ({
              data: mockLogs,
              error: null,
            }),
          }),
        }),
      }),
    }),
  },
}));

const sampleProspects: Prospect[] = [
  {
    id: 'prospect-mine',
    prospect_name: 'My Own Lead',
    company_name: null,
    business_category: 'Consulting',
    mobile: '9087654321',
    connected_by: 'user-elangovan',
    status: 'contacted',
    last_contact_date: null,
    next_follow_up_date: '2026-12-01',
    visitor_meeting_date: null,
    notes: null,
    created_by: 'user-elangovan',
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'prospect-vasuki',
    prospect_name: 'Vasuki Thangaraj',
    company_name: null,
    business_category: 'Retail',
    mobile: '9111111111',
    connected_by: 'other-user',
    status: 'contacted',
    last_contact_date: null,
    next_follow_up_date: '2026-12-01',
    visitor_meeting_date: null,
    notes: null,
    created_by: 'other-user',
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
];

describe('useNotifications member scoping', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('excludes other members notifications such as Vasuki Thangaraj', async () => {
    const { result } = renderHook(() => useNotifications('user-elangovan', sampleProspects));

    await waitFor(() => {
      expect(result.current.notifications.some((n) => n.id === 'activity-log-mine')).toBe(true);
    });

    const titles = result.current.notifications.map((n) => n.title).join(' | ');
    expect(titles).toContain('MY OWN LEAD');
    expect(titles).not.toContain('VASUKI THANGARAJ');
  });

  it('immediately removes a notification on markAsRead and persists across refresh', async () => {
    const { result, unmount } = renderHook(() =>
      useNotifications('user-elangovan', sampleProspects)
    );

    await waitFor(() => {
      expect(result.current.notifications.some((n) => n.id === 'activity-log-mine')).toBe(true);
    });

    const initialCount = result.current.unreadCount;
    act(() => {
      result.current.markAsRead('activity-log-mine');
    });

    expect(result.current.notifications.some((n) => n.id === 'activity-log-mine')).toBe(false);
    expect(result.current.unreadCount).toBe(initialCount - 1);

    // Simulate page refresh / relogin
    unmount();
    const { result: reloaded } = renderHook(() =>
      useNotifications('user-elangovan', sampleProspects)
    );

    await waitFor(() => {
      expect(reloaded.current.loading).toBe(false);
    });
    expect(reloaded.current.notifications.some((n) => n.id === 'activity-log-mine')).toBe(false);
  });
});
