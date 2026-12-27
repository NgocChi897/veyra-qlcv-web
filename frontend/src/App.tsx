import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './app/AuthContext';
import { SocketProvider } from './app/SocketContext';
import { ToastProvider } from './app/ToastContext';
import { AppShell } from './components/AppShell';
import { ServerWarmupBanner } from './components/ServerWarmupBanner';
import type { VaiTroHeThong } from './types/qlcv';

const AdminPage = lazy(() =>
  import('./modules/admin/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AuditLogsPage = lazy(() =>
  import('./modules/reports/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const AssignmentsPage = lazy(() =>
  import('./modules/assignments/AssignmentsPage').then((m) => ({ default: m.AssignmentsPage }))
);
const LoginPage = lazy(() =>
  import('./modules/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ProfilePage = lazy(() =>
  import('./modules/auth/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const CoordinationPage = lazy(() =>
  import('./modules/coordination/CoordinationPage').then((m) => ({ default: m.CoordinationPage }))
);
const PlanningPage = lazy(() =>
  import('./modules/planning/PlanningPage').then((m) => ({ default: m.PlanningPage }))
);
const GuestPortalPage = lazy(() =>
  import('./modules/public/GuestPortalPage').then((m) => ({ default: m.GuestPortalPage }))
);
const DashboardPage = lazy(() =>
  import('./modules/reports/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const RequestsPage = lazy(() =>
  import('./modules/requests/RequestsPage').then((m) => ({ default: m.RequestsPage }))
);
const WorkspacePage = lazy(() =>
  import('./modules/tracking/WorkspacePage').then((m) => ({ default: m.WorkspacePage }))
);

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center text-xs font-semibold text-slate-500">
      Đang tải giao diện...
    </div>
  );
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F7FF] text-sm text-slate-600">
        Đang xác thực phiên làm việc...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function RoleGuard({
  allowedRoles,
  children
}: {
  allowedRoles: VaiTroHeThong[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.vai_tro_he_thong)) {
    const fallback = user.vai_tro_he_thong === 'NGUOI_YEU_CAU' ? '/requests' : '/workspace';
    return <Navigate to={fallback} replace />;
  }
  return <>{children}</>;
}

const MANAGER_ROLES: VaiTroHeThong[] = ['ADMIN', 'LANH_DAO', 'DIEU_PHOI'];
const INTERNAL_ROLES: VaiTroHeThong[] = ['ADMIN', 'LANH_DAO', 'DIEU_PHOI', 'THUC_THI'];

function AppRoutes() {
  const { user } = useAuth();
  const isRequester = user?.vai_tro_he_thong === 'NGUOI_YEU_CAU';

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/portal" element={<GuestPortalPage />} />
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedLayout>
              {isRequester ? <Navigate to="/requests" replace /> : <DashboardPage />}
            </ProtectedLayout>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedLayout>
              <RequestsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/planning"
          element={
            <ProtectedLayout>
              <RoleGuard allowedRoles={MANAGER_ROLES}>
                <PlanningPage />
              </RoleGuard>
            </ProtectedLayout>
          }
        />
        <Route
          path="/assignments"
          element={
            <ProtectedLayout>
              <RoleGuard allowedRoles={MANAGER_ROLES}>
                <AssignmentsPage />
              </RoleGuard>
            </ProtectedLayout>
          }
        />
        <Route
          path="/workspace"
          element={
            <ProtectedLayout>
              <RoleGuard allowedRoles={INTERNAL_ROLES}>
                <WorkspacePage />
              </RoleGuard>
            </ProtectedLayout>
          }
        />
        <Route
          path="/coordination"
          element={
            <ProtectedLayout>
              <RoleGuard allowedRoles={MANAGER_ROLES}>
                <CoordinationPage />
              </RoleGuard>
            </ProtectedLayout>
          }
        />
        <Route
          path="/audit-logs"
          element={
            <ProtectedLayout>
              <RoleGuard allowedRoles={['ADMIN', 'LANH_DAO']}>
                <AuditLogsPage />
              </RoleGuard>
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedLayout>
              <RoleGuard allowedRoles={['ADMIN']}>
                <AdminPage />
              </RoleGuard>
            </ProtectedLayout>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedLayout>
              <ProfilePage />
            </ProtectedLayout>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <AppRoutes />
            <ServerWarmupBanner />
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
