import { lazy, Suspense, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { ProspectFormModal } from './components/prospects/ProspectFormModal';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { useCrmData } from './hooks/useCrmData';
import { useNotifications } from './hooks/useNotifications';
import { toSafeUserMessage } from './lib/formatters';
import { classifyFollowUp, getTodayIsoDate } from './lib/prospectSorting';
import { supabase } from './lib/supabase';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import type { Prospect, ProspectStatus } from './types/crm';

const ChangePasswordPage = lazy(() =>
  import('./pages/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage }))
);
const FollowUpsPage = lazy(() =>
  import('./pages/FollowUpsPage').then((m) => ({ default: m.FollowUpsPage }))
);
const LoginCredentialsPage = lazy(() =>
  import('./pages/LoginCredentialsPage').then((m) => ({ default: m.LoginCredentialsPage }))
);
const MembersPage = lazy(() =>
  import('./pages/MembersPage').then((m) => ({ default: m.MembersPage }))
);
const PipelinePage = lazy(() =>
  import('./pages/PipelinePage').then((m) => ({ default: m.PipelinePage }))
);
const ProspectsPage = lazy(() =>
  import('./pages/ProspectsPage').then((m) => ({ default: m.ProspectsPage }))
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const UnauthorizedPage = lazy(() =>
  import('./pages/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage }))
);

function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="h-7 w-7 rounded-full border-2 border-[#7D1928] border-t-transparent animate-spin" />
    </div>
  );
}

function AuthenticatedWorkspace() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const { prospects, members, teamSettings, loading, refreshing, error, refresh } = useCrmData();
  const {
    notifications,
    unreadCount: unreadNotificationCount,
    loading: notificationsLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications(profile?.id ?? '', prospects);

  const [prospectModalOpen, setProspectModalOpen] = useState(false);
  const [editingProspect, setEditingProspect] = useState<Prospect | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Prospect | null>(null);
  const [deleting, setDeleting] = useState(false);

  const todayIso = getTodayIsoDate();
  const urgentFollowUpCount = useMemo(() => {
    if (!profile) return 0;
    return prospects.filter((p) => {
      if (p.connected_by !== profile.id) return false;
      const urgency = classifyFollowUp(p.next_follow_up_date, p.status, todayIso);
      return urgency === 'overdue' || urgency === 'due_today';
    }).length;
  }, [prospects, profile, todayIso]);

  const handleOpenAddProspect = () => {
    setEditingProspect(null);
    setProspectModalOpen(true);
  };

  const handleEditProspect = (p: Prospect) => {
    setEditingProspect(p);
    setProspectModalOpen(true);
  };

  const handleQuickStatusChange = async (p: Prospect, newStatus: ProspectStatus) => {
    if (!profile || p.status === newStatus) return;
    try {
      const { error: updateErr } = await supabase
        .from('prospects')
        .update({ status: newStatus })
        .eq('id', p.id);
      if (updateErr) throw updateErr;

      await supabase.from('follow_up_history').insert({
        prospect_id: p.id,
        member_id: profile.id,
        action: 'status_changed',
        notes: `Status changed to ${newStatus}`,
      });

      await supabase.from('activity_logs').insert({
        actor_id: profile.id,
        action: 'prospect_status_changed',
        entity_type: 'prospect',
        entity_id: p.id,
        metadata: { from: p.status, to: newStatus },
      });

      showToast('Prospect status updated.', 'success');
      await refresh();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not update status.'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !profile) return;
    setDeleting(true);
    try {
      const { error: delErr } = await supabase
        .from('prospects')
        .delete()
        .eq('id', deleteTarget.id);
      if (delErr) throw delErr;

      showToast('Prospect removed.', 'success');
      setDeleteTarget(null);
      await refresh();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not delete prospect.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell
      onOpenAddProspect={handleOpenAddProspect}
      urgentFollowUpCount={urgentFollowUpCount}
      teamSettings={teamSettings}
      notifications={notifications}
      unreadNotificationCount={unreadNotificationCount}
      notificationsLoading={notificationsLoading}
      onRefreshNotifications={refreshNotifications}
      onMarkNotificationRead={markAsRead}
      onMarkAllNotificationsRead={markAllAsRead}
    >
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <DashboardPage
                prospects={prospects}
                members={members}
                teamSettings={teamSettings}
                loading={loading}
                refreshing={refreshing}
                error={error}
                onRefresh={refresh}
                onOpenAddProspect={handleOpenAddProspect}
                onEditProspect={handleEditProspect}
                onDeleteProspect={(p) => setDeleteTarget(p)}
                onQuickStatusChange={handleQuickStatusChange}
              />
            }
          />
          <Route
            path="/prospects"
            element={
              <ProspectsPage
                prospects={prospects}
                members={members}
                loading={loading}
                onOpenAddProspect={handleOpenAddProspect}
                onEditProspect={handleEditProspect}
                onDeleteProspect={(p) => setDeleteTarget(p)}
                onQuickStatusChange={handleQuickStatusChange}
              />
            }
          />
          <Route
            path="/follow-ups"
            element={
              <FollowUpsPage
                prospects={prospects}
                onEditProspect={handleEditProspect}
                onRefresh={refresh}
              />
            }
          />
          <Route
            path="/pipeline"
            element={
              <PipelinePage
                prospects={prospects}
                onEditProspect={handleEditProspect}
                onQuickStatusChange={handleQuickStatusChange}
              />
            }
          />
          <Route
            path="/members"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <MembersPage
                  members={members}
                  prospects={prospects}
                  loading={loading}
                  onRefresh={refresh}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/credentials"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <LoginCredentialsPage
                  members={members}
                  loading={loading}
                  onRefresh={refresh}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ReportsPage
                prospects={prospects}
                members={members}
                teamSettings={teamSettings}
              />
            }
          />
          <Route
            path="/settings"
            element={<SettingsPage teamSettings={teamSettings} onRefresh={refresh} />}
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>

      <ProspectFormModal
        open={prospectModalOpen}
        onClose={() => setProspectModalOpen(false)}
        prospect={editingProspect}
        existingProspects={prospects}
        members={members}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Prospect?"
        description={`Are you sure you want to permanently remove "${deleteTarget?.prospect_name ?? ''}" from the shared pipeline?`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/change-password"
                element={
                  <ProtectedRoute allowPasswordChangePending>
                    <ChangePasswordPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <AuthenticatedWorkspace />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
