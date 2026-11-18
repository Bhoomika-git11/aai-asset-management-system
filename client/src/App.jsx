import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import DashboardLayout from './components/layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ManagerDashboardPage from './pages/ManagerDashboardPage';
import UserDashboardPage from './pages/UserDashboardPage';
import AssetsPage from './pages/AssetsPage';
import AssetDetailPage from './pages/AssetDetailPage';
import AddAssetPage from './pages/AddAssetPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeDetailPage from './pages/EmployeeDetailPage';
import AIInsightsPage from './pages/AIInsightsPage';
import AICopilotPage from './pages/AICopilotPage';
import RequestsPage from './pages/RequestsPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import ImportAssetsPage from './pages/ImportAssetsPage';
import AuditLogPage from './pages/AuditLogPage';

function IndexRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'manager') return <Navigate to="/manager/dashboard" replace />;
  return <Navigate to="/user/dashboard" replace />;
}

function RoleGuard({ allowedRoles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  
  const userRole = user.role;
  const hasAccess = allowedRoles.includes(userRole);

  if (!hasAccess) {
    if (userRole === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (userRole === 'manager') return <Navigate to="/manager/dashboard" replace />;
    return <Navigate to="/user/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        
        {/* Sign-up/register redirect to root */}
        <Route path="/register" element={<Navigate to="/" replace />} />
        <Route path="/signup" element={<Navigate to="/" replace />} />
 
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<IndexRedirect />} />
          
          {/* Admin Dashboard */}
          <Route path="admin/dashboard" element={
            <RoleGuard allowedRoles={['admin']}>
              <DashboardPage />
            </RoleGuard>
          } />
 
          <Route path="audit-log" element={
            <RoleGuard allowedRoles={['admin']}>
              <AuditLogPage />
            </RoleGuard>
          } />
 
          {/* Manager Dashboard */}
          <Route path="manager/dashboard" element={
            <RoleGuard allowedRoles={['manager']}>
              <ManagerDashboardPage />
            </RoleGuard>
          } />
 
          {/* User/Staff Dashboard */}
          <Route path="user/dashboard" element={
            <RoleGuard allowedRoles={['employee']}>
              <UserDashboardPage />
            </RoleGuard>
          } />

          {/* Asset Routes (Admins & Managers) */}
          <Route path="assets" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <AssetsPage />
            </RoleGuard>
          } />
          <Route path="categories" element={<Navigate to="/assets" replace />} />
          <Route path="assets/new" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <AddAssetPage />
            </RoleGuard>
          } />
          <Route path="assets/import" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <ImportAssetsPage />
            </RoleGuard>
          } />
          <Route path="assets/:id" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <AssetDetailPage />
            </RoleGuard>
          } />

          {/* Employee Routes (Admins & Managers) */}
          <Route path="employees" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <EmployeesPage />
            </RoleGuard>
          } />
          <Route path="employees/:id" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <EmployeeDetailPage />
            </RoleGuard>
          } />

          {/* AI Insights & Copilot (Admins & Managers) */}
          <Route path="ai-insights" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <AIInsightsPage />
            </RoleGuard>
          } />
          <Route path="ai-copilot" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <AICopilotPage />
            </RoleGuard>
          } />

          {/* Requests, Reports & Notifications (Admins & Managers) */}
          <Route path="requests" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <RequestsPage />
            </RoleGuard>
          } />
          <Route path="reports" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <ReportsPage />
            </RoleGuard>
          } />
          <Route path="notifications" element={
            <RoleGuard allowedRoles={['admin', 'manager']}>
              <NotificationsPage />
            </RoleGuard>
          } />

          {/* Settings Route (All Authenticated Roles) */}
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
