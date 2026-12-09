import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, renderHook, act, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../AuthContext';
import { ProtectedRoute } from '../../components/auth/ProtectedRoute';

const mockInvoke = vi.fn();
const mockSetSession = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockFrom = vi.fn();

vi.mock('../../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabaseUrl: 'https://nflhvdjsldhejuesmsxb.supabase.co',
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
    auth: {
      setSession: (...args: unknown[]) => mockSetSession(...args),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      getSession: () => mockGetSession(),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      signOut: vi.fn(),
    },
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

function wrapper({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

describe('AuthContext signIn flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  it('establishes session when member-login succeeds', async () => {
    mockInvoke.mockResolvedValue({
      data: {
        session: {
          access_token: 'acc-123',
          refresh_token: 'ref-123',
        },
      },
      error: null,
    });
    mockSetSession.mockResolvedValue({ error: null });

    const { result } = renderHook(() => useAuth(), { wrapper });

    let res: { error?: string } = {};
    await act(async () => {
      res = await result.current.signIn('9942920082', 'SecretPass1!');
    });

    expect(res.error).toBeUndefined();
    expect(mockInvoke).toHaveBeenCalledWith('member-login', {
      body: { identifier: '9942920082', password: 'SecretPass1!' },
    });
    expect(mockSetSession).toHaveBeenCalledWith({
      access_token: 'acc-123',
      refresh_token: 'ref-123',
    });
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });

  it('returns structured 401 error from member-login without triggering 400 fallback', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: {
        context: new Response(JSON.stringify({ error: 'Invalid mobile/email or password' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    let res: { error?: string } = {};
    await act(async () => {
      res = await result.current.signIn('9942920082', 'wrongpass');
    });

    expect(res.error).toBe('Invalid mobile/email or password');
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });

  it('returns deactivated message on 403 from member-login', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: {
        context: new Response(
          JSON.stringify({
            error: 'Your account has been deactivated. Please contact your chapter Admin.',
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        ),
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    let res: { error?: string } = {};
    await act(async () => {
      res = await result.current.signIn('9942920082', 'SecretPass1!');
    });

    expect(res.error).toBe(
      'Your account has been deactivated. Please contact your chapter Admin.'
    );
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });

  it('rejects empty credentials before calling Supabase', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    let res: { error?: string } = {};
    await act(async () => {
      res = await result.current.signIn('   ', '');
    });

    expect(res.error).toBe('Please enter your registered mobile number and password.');
    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it('rejects email addresses on phone-only login', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    let res: { error?: string } = {};
    await act(async () => {
      res = await result.current.signIn('member@example.com', 'SecretPass1!');
    });

    expect(res.error).toBe('Please sign in with your registered mobile number.');
    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it('normalizes mobile number formatting before calling member-login', async () => {
    mockInvoke.mockResolvedValue({
      data: { session: { access_token: 'acc', refresh_token: 'ref' } },
      error: null,
    });
    mockSetSession.mockResolvedValue({ error: null });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.signIn('75500 67707', 'SecretPass1!');
    });

    expect(mockInvoke).toHaveBeenCalledWith('member-login', {
      body: { identifier: '7550067707', password: 'SecretPass1!' },
    });
  });

  it('redirects to /change-password when must_change_password is true', async () => {
    const mockProfile = {
      id: 'u-admin',
      full_name: 'Sakthivel M',
      mobile: '7550067707',
      email: null,
      role: 'admin',
      active: true,
      must_change_password: true,
      created_at: '2026-12-09T00:00:00Z',
      updated_at: '2026-12-09T00:00:00Z',
    };

    mockGetSession.mockResolvedValue({
      data: { session: { user: { id: 'u-admin' } } },
    });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: mockProfile, error: null }),
        }),
      }),
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>Dashboard Content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/change-password" element={<div>Change Password Screen</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Change Password Screen')).toBeInTheDocument();
  });

  it('allows ordinary members (not just admin) to access /change-password', async () => {
    const memberProfile = {
      id: 'u-member',
      full_name: 'Vimal Kumar V',
      mobile: '9942920082',
      email: null,
      role: 'member',
      active: true,
      must_change_password: false,
      created_at: '2026-12-09T00:00:00Z',
      updated_at: '2026-12-09T00:00:00Z',
    };

    mockGetSession.mockResolvedValue({
      data: { session: { user: { id: 'u-member' } } },
    });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: memberProfile, error: null }),
        }),
      }),
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/change-password']}>
          <Routes>
            <Route
              path="/change-password"
              element={
                <ProtectedRoute allowPasswordChangePending>
                  <div>Member Change Password Allowed</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Member Change Password Allowed')).toBeInTheDocument();
  });
});
