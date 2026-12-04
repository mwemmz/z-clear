import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../layout/AppShell';
import { AgentsPage } from '../pages/AgentsPage';
import { CaseDetailPage } from '../pages/CaseDetailPage';
import { CasesPage } from '../pages/CasesPage';
import { CheckInPage } from '../pages/CheckInPage';
import { DashboardPage } from '../pages/DashboardPage';
import { DemoPage } from '../pages/DemoPage';
import { GuidancePage } from '../pages/GuidancePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { RequirementsPage } from '../pages/RequirementsPage';
import { ReviewsPage } from '../pages/ReviewsPage';
import { RewardsPage } from '../pages/RewardsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { SignInPage } from '../pages/SignInPage';
import { StatusPage } from '../pages/StatusPage';
import { FeaturePhonePage, ZamtelAgentCheckPage } from '../pages/FeaturePhonePage';
import { StatePanel } from '../ui';
import { STAFF_ROLES, useWorkspace } from './WorkspaceContext';

function RequireAuth({ children }: { children: ReactNode }) {
  const { token, user, loading } = useWorkspace();
  if (!token) return <Navigate to="/sign-in" replace />;
  if (!user || loading) {
    return (
      <main className="shell shell--login">
        <StatePanel variant="loading" />
      </main>
    );
  }
  return <>{children}</>;
}

function SignInRoute() {
  const { token, user } = useWorkspace();
  if (token && user) return <Navigate to="/" replace />;
  return <SignInPage />;
}

function RoleGuard({ allow, children }: { allow: readonly string[]; children: ReactNode }) {
  const { user } = useWorkspace();
  if (!user || !allow.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function DemoRoute() {
  const { sampleRole } = useWorkspace();
  if (!sampleRole) return <Navigate to="/" replace />;
  return <DemoPage />;
}

function HomeRoute() {
  const { user } = useWorkspace();
  if (user?.role === 'driver') return <Navigate to="/check-in" replace />;
  return <DashboardPage />;
}

/** Hash routes work on static hosting: no rewrites, real deep links and history. */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignInRoute />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<HomeRoute />} />
        <Route path="cases" element={<CasesPage />} />
        <Route path="cases/:caseId" element={<CaseDetailPage />} />
        <Route path="cases/:caseId/:tab" element={<CaseDetailPage />} />
        <Route
          path="agents"
          element={
            // `agent_directory:read` belongs to importers only; admins who land
            // here would otherwise trigger a guaranteed 403.
            <RoleGuard allow={['client_viewer']}>
              <AgentsPage />
            </RoleGuard>
          }
        />
        <Route
          path="rewards"
          element={
            <RoleGuard allow={['platform_admin', 'agency_owner', 'agent_staff', 'client_viewer']}>
              <RewardsPage />
            </RoleGuard>
          }
        />
        <Route
          path="reviews"
          element={
            <RoleGuard allow={STAFF_ROLES}>
              <ReviewsPage />
            </RoleGuard>
          }
        />
        <Route
          path="requirements"
          element={
            <RoleGuard allow={STAFF_ROLES}>
              <RequirementsPage />
            </RoleGuard>
          }
        />
        <Route
          path="guidance"
          element={
            <RoleGuard allow={['platform_admin', 'agency_owner', 'agent_staff', 'client_viewer']}>
              <GuidancePage />
            </RoleGuard>
          }
        />
        <Route
          path="notifications"
          element={
            <RoleGuard allow={['platform_admin', 'agency_owner', 'agent_staff', 'client_viewer']}>
              <NotificationsPage />
            </RoleGuard>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="status" element={<StatusPage />} />
        <Route path="ussd" element={<FeaturePhonePage />} />
        <Route path="agent-check" element={<ZamtelAgentCheckPage />} />
        <Route
          path="check-in"
          element={
            <RoleGuard allow={['driver']}>
              <CheckInPage />
            </RoleGuard>
          }
        />
        <Route path="demo" element={<DemoRoute />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
