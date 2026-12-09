import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../../context/ToastContext';
import { DashboardPage } from '../../pages/DashboardPage';
import { LoginPage } from '../../pages/LoginPage';
import { MembersPage } from '../../pages/MembersPage';
import { ReportsPage } from '../../pages/ReportsPage';
import { ProspectList } from '../prospects/ProspectList';
import type { Profile, Prospect, TeamSettings } from '../../types/crm';

let mockRole: 'admin' | 'member' = 'member';
let mockSignedIn = true;

const { mockInvoke, mockGetSession } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
  mockGetSession: vi.fn(),
}));

vi.mock('../../lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/supabase')>();
  return {
    ...actual,
    supabase: {
      auth: {
        getSession: mockGetSession,
      },
      functions: {
        invoke: mockInvoke,
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            then: (cb: (res: { count: number }) => void) => cb({ count: 3 }),
            gte: () => ({
              then: (cb: (res: { count: number }) => void) => cb({ count: 3 }),
            }),
          }),
        }),
      }),
    },
    invokeAdminMembers: async (body: Record<string, unknown>) => {
      const {
        data: { session },
      } = await mockGetSession();
      const { data, error } = await mockInvoke('admin-members', {
        body,
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      return data;
    },
  };
});

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    session: mockSignedIn ? { user: { id: 'u-1' } } : null,
    user: mockSignedIn ? { id: 'u-1' } : null,
    profile: mockSignedIn
      ? {
          id: 'u-1',
          full_name: 'Vimal Kumar V',
          mobile: '9942920082',
          email: null,
          role: mockRole,
          active: true,
          must_change_password: false,
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
        }
      : null,
    loading: false,
    isAdmin: mockSignedIn && mockRole === 'admin',
    signIn: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  }),
}));

const members: Profile[] = [
  {
    id: 'u-1',
    full_name: 'Vimal Kumar V',
    mobile: '9942920082',
    email: null,
    role: 'member',
    active: true,
    must_change_password: false,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'u-12',
    full_name: 'Sakthivel M',
    mobile: '7550067707',
    email: null,
    role: 'admin',
    active: true,
    must_change_password: false,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
];

const prospects: Prospect[] = [
  {
    id: 'p-1',
    prospect_name: 'Ramesh Textiles',
    company_name: 'Ramesh Mills',
    business_category: 'Textiles',
    mobile: '9876543210',
    connected_by: 'u-12',
    status: 'inducted',
    last_contact_date: '2026-12-01',
    next_follow_up_date: null,
    visitor_meeting_date: '2026-12-05',
    notes: 'Inducted successfully',
    created_by: 'u-12',
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    connected_member: { id: 'u-12', full_name: 'Sakthivel M', mobile: '7550067707' },
  },
  {
    id: 'p-2',
    prospect_name: 'Kavin Logistics',
    company_name: 'Kavin Freight',
    business_category: 'Logistics',
    mobile: '9123456789',
    connected_by: 'u-1',
    status: 'contacted',
    last_contact_date: '2026-12-02',
    next_follow_up_date: '2026-12-15',
    visitor_meeting_date: null,
    notes: 'Follow up next week',
    created_by: 'u-1',
    created_at: '2026-12-02T00:00:00Z',
    updated_at: '2026-12-02T00:00:00Z',
    connected_member: { id: 'u-1', full_name: 'Vimal Kumar V', mobile: '9942920082' },
  },
];

const sampleSettings: TeamSettings = {
  id: 'ts-1',
  team_name: 'BNI Tycoon Growth Team',
  induction_goal: 10,
  goal_timeframe_days: 60,
  goal_start_date: '2026-12-01',
  goal_end_date: '2027-01-30',
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

describe('CRM Updates Verification', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    mockGetSession.mockReset();
    mockGetSession.mockResolvedValue({ data: { session: { access_token: 'jwt-token-123' } } });
  });

  it('swaps Welcome Back above Growth Dashboard and animates Refresh icon', () => {
    mockSignedIn = true;
    mockRole = 'member';
    const { container } = render(
      <MemoryRouter>
        <ToastProvider>
          <DashboardPage
            prospects={prospects}
            members={members}
            teamSettings={sampleSettings}
            loading={false}
            refreshing
            error={null}
            onRefresh={vi.fn()}
            onOpenAddProspect={vi.fn()}
            onEditProspect={vi.fn()}
            onDeleteProspect={vi.fn()}
            onQuickStatusChange={vi.fn()}
          />
        </ToastProvider>
      </MemoryRouter>
    );

    const welcomeEl = screen.getByText(/Welcome back, Vimal Kumar V/i);
    const dashboardEl = screen.getByText('Growth Dashboard');
    expect(
      Boolean(welcomeEl.compareDocumentPosition(dashboardEl) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true);

    const refreshBtn = screen.getByRole('button', { name: /refresh/i });
    expect(refreshBtn).toBeDisabled();
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('removes password reset admin notice from LoginPage', () => {
    mockSignedIn = false;
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );
    expect(
      screen.queryByText(/Need a password reset\? Contact your BNI Tycoon Growth Team Admin\./i)
    ).not.toBeInTheDocument();
  });

  it('searches by connected member name, enables shared edit/delete for members, renders mobile status selects and solid green call icon', async () => {
    mockSignedIn = true;
    mockRole = 'member';
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onStatus = vi.fn();

    render(
      <MemoryRouter>
        <ProspectList
          prospects={prospects}
          members={members}
          onEditProspect={onEdit}
          onDeleteProspect={onDelete}
          onQuickStatusChange={onStatus}
        />
      </MemoryRouter>
    );

    // Non-admin member can edit & delete another member's prospect (p-1 owned by u-12)
    const deleteButtons = screen.getAllByRole('button', { name: /Delete Ramesh Textiles/i });
    expect(deleteButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(deleteButtons[0]);
    expect(onDelete).toHaveBeenCalledWith(prospects[0]);

    // Both desktop and mobile render functional status selects
    const statusSelects = screen.getAllByLabelText('Change status for Ramesh Textiles');
    expect(statusSelects).toHaveLength(2);
    fireEvent.change(statusSelects[1], { target: { value: 'visited' } });
    expect(onStatus).toHaveBeenCalledWith(prospects[0], 'visited');

    // Call icon is solid green with no glow/shadow
    const callLinks = screen.getAllByRole('link', { name: /Call Ramesh Textiles/i });
    expect(callLinks[0]).toHaveClass('text-[#15803D]');
    expect(callLinks[0]).toHaveClass('shadow-none');

    // Search by connected member name ("Sakthivel")
    const searchInput = screen.getByLabelText('Search prospects');
    fireEvent.change(searchInput, { target: { value: 'Sakthivel' } });
    await waitFor(() => {
      expect(screen.queryByText('Kavin Logistics')).not.toBeInTheDocument();
    });
    expect(screen.getAllByText('Ramesh Textiles').length).toBeGreaterThanOrEqual(1);
  });

  it('handles Admin key-icon credential reset via admin-members with Authorization header', async () => {
    mockSignedIn = true;
    mockRole = 'admin';
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, temporaryPassword: '9942920082', mustChangePassword: false },
      error: null,
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <MembersPage
            members={members}
            prospects={prospects}
            loading={false}
            onRefresh={vi.fn()}
          />
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reset password for Vimal Kumar V' }));
    expect(screen.getByText('Manage Member Credentials')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(mockInvoke).toHaveBeenCalledWith('admin-members', {
        body: {
          action: 'reset_password',
          id: 'u-1',
          mode: 'mobile',
          new_password: undefined,
        },
        headers: { Authorization: 'Bearer jwt-token-123' },
      });
    });

    expect(await screen.findByText('Member Credentials Updated')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText('9942920082')).toBeInTheDocument();
  });

  it('renders donut charts with accurate labels and legends in ReportsPage', () => {
    mockSignedIn = true;
    mockRole = 'admin';
    render(
      <MemoryRouter>
        <ReportsPage prospects={prospects} members={members} teamSettings={sampleSettings} />
      </MemoryRouter>
    );

    const statusSection = screen.getByLabelText('Prospect Status Distribution');
    expect(within(statusSection).getByRole('img', { name: /donut chart/i })).toBeInTheDocument();
    expect(within(statusSection).getByText('Inducted')).toBeInTheDocument();
    expect(within(statusSection).getByText('Contacted')).toBeInTheDocument();

    const memberSection = screen.getByLabelText('Prospects & Conversion by Member');
    expect(within(memberSection).getByRole('img', { name: /line graph/i })).toBeInTheDocument();
    expect(within(memberSection).getByText('Sakthivel M')).toBeInTheDocument();
    expect(within(memberSection).getAllByText(/100%/).length).toBeGreaterThanOrEqual(1);
  });
});
