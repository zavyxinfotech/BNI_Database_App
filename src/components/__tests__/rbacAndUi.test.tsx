import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../../context/ToastContext';
import { MembersPage } from '../../pages/MembersPage';
import { DashboardPage } from '../../pages/DashboardPage';
import { LoginPage } from '../../pages/LoginPage';
import { AppShell } from '../layout/AppShell';
import { ProspectFormModal } from '../prospects/ProspectFormModal';
import type { Profile, Prospect, TeamSettings } from '../../types/crm';

let mockRole: 'admin' | 'member' = 'member';
let mockSignedIn = true;

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    session: mockSignedIn ? { user: { id: 'u-12' } } : null,
    user: mockSignedIn ? { id: 'u-12' } : null,
    profile: mockSignedIn
      ? {
          id: 'u-12',
          full_name: 'Sakthivel M',
          mobile: '7550067707',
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

const all12Members: Profile[] = [
  ['u-1', 'Vimal Kumar V', '9942920082', 'member'],
  ['u-2', 'AtchayaRagavan R', '9952261324', 'member'],
  ['u-3', 'KishoreKumar G', '8825844141', 'member'],
  ['u-4', 'Bharanitharan Subramaniam', '9597375126', 'member'],
  ['u-5', 'Er.S.Gugan', '8903617702', 'member'],
  ['u-6', 'Maheswaran Somasundaram', '8438084287', 'member'],
  ['u-7', 'Santhosh Kumar S', '9578685266', 'member'],
  ['u-8', 'Arun Kumar V V', '9976252072', 'member'],
  ['u-9', 'Nandhini V', '9976282133', 'member'],
  ['u-10', 'Vignesh A', '9940445736', 'member'],
  ['u-11', 'Elangovan', '9842508477', 'member'],
  ['u-12', 'Sakthivel M', '7550067707', 'admin'],
].map(([id, full_name, mobile, role]) => ({
  id,
  full_name,
  mobile,
  email: null,
  role: role as 'admin' | 'member',
  active: true,
  must_change_password: false,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
}));

const sampleProspects: Prospect[] = [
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

describe('RBAC, UI/UX, Sidebar Goal, Connected By & Footer', () => {
  it('blocks ordinary members from MembersPage and hides Members nav item', () => {
    mockSignedIn = true;
    mockRole = 'member';
    render(
      <MemoryRouter initialEntries={['/members']}>
        <ToastProvider>
          <Routes>
            <Route
              path="/members"
              element={
                <AppShell onOpenAddProspect={vi.fn()} teamSettings={sampleSettings}>
                  <MembersPage
                    members={all12Members}
                    prospects={sampleProspects}
                    loading={false}
                    onRefresh={vi.fn()}
                  />
                </AppShell>
              }
            />
            <Route path="/unauthorized" element={<div>Unauthorized Redirect</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Unauthorized Redirect')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Members' })).not.toBeInTheDocument();
  });

  it('shows Add Member button for admins', () => {
    mockSignedIn = true;
    mockRole = 'admin';
    render(
      <MemoryRouter>
        <ToastProvider>
          <MembersPage
            members={all12Members}
            prospects={sampleProspects}
            loading={false}
            onRefresh={vi.fn()}
          />
        </ToastProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /add member/i })).toBeInTheDocument();
  });

  it('renders dynamic Growth Dashboard subtitle and induction goal progress', () => {
    mockSignedIn = true;
    mockRole = 'member';
    render(
      <MemoryRouter>
        <ToastProvider>
          <DashboardPage
            prospects={sampleProspects}
            members={all12Members}
            teamSettings={sampleSettings}
            loading={false}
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
    expect(screen.getByText('Growth Dashboard')).toBeInTheDocument();
    expect(
      screen.getByText('One shared pipeline · 12 members · 10 inductions in 60 days')
    ).toBeInTheDocument();
    expect(screen.getByText('10%')).toBeInTheDocument();
  });

  it('renders phone-only login and branded footer without Supabase URL', () => {
    mockSignedIn = false;
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText('Mobile Number')).toHaveAttribute('type', 'tel');
    expect(screen.getByLabelText('Mobile Number')).toHaveAttribute('placeholder', 'e.g. 9087654321');
    expect(screen.queryByText(/or email/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/supabase\.co/i)).not.toBeInTheDocument();
    expect(screen.getByAltText('BNI')).toBeInTheDocument();
    expect(screen.getByAltText('Secure member authentication shield')).toBeInTheDocument();

    expect(
      screen.getByText('© 2026 BNI Tycoon Growth Team. All rights reserved.')
    ).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'ZAVYX InfoTech' });
    expect(link).toHaveAttribute('href', 'https://zavyx.in/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveClass('text-[#0F2C59]');
  });

  it('renders Our Goal card in AppShell sidebar and branded footer', () => {
    mockSignedIn = true;
    mockRole = 'admin';
    render(
      <MemoryRouter>
        <AppShell onOpenAddProspect={vi.fn()} teamSettings={sampleSettings}>
          <div>Main Content</div>
        </AppShell>
      </MemoryRouter>
    );

    const goalCard = screen.getByLabelText('Our Goal');
    expect(within(goalCard).getByText('Our Goal')).toBeInTheDocument();
    expect(within(goalCard).getByText('10')).toBeInTheDocument();
    expect(within(goalCard).getByText('New Members in 60 Days')).toBeInTheDocument();
    expect(screen.queryByText(/supabase\.co/i)).not.toBeInTheDocument();
  });

  it('populates all 12 BNI team members in the Connected By dropdown for both Admin and Member', () => {
    for (const role of ['admin', 'member'] as const) {
      mockSignedIn = true;
      mockRole = role;
      const { unmount } = render(
        <MemoryRouter>
          <ToastProvider>
            <ProspectFormModal
              open
              onClose={vi.fn()}
              prospect={null}
              existingProspects={sampleProspects}
              members={all12Members}
              onSaved={vi.fn()}
            />
          </ToastProvider>
        </MemoryRouter>
      );

      const select = screen.getByLabelText(/connected by member/i);
      expect(select).not.toBeDisabled();
      const options = within(select).getAllByRole('option');
      expect(options).toHaveLength(12);
      for (const m of all12Members) {
        expect(
          within(select).getByRole('option', { name: m.full_name.toUpperCase() })
        ).toBeInTheDocument();
      }
      unmount();
    }
  });
});
