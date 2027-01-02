import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './layout/AppShell.jsx';
import MastersArea from './pages/MastersArea.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import QuotesPage from './pages/QuotesPage.jsx';
import QuoteDetailPage from './pages/QuoteDetailPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { RequireAuth, RequirePermission } from './auth/guards.jsx';
import { ConfiguratorProvider } from './configurator/ConfiguratorContext.jsx';
import ConfiguratorLayout from './configurator/Layout.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import AuditLogPage from './pages/AuditLogPage.jsx';
import ProposalsPage from './pages/ProposalsPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/shared/:token" element={<QuoteDetailPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/quotes/:id" element={<QuoteDetailPage />} />
          <Route
            path="/configurator/:screen?"
            element={
              <RequirePermission permission="configurator:use">
                <ConfiguratorProvider>
                  <ConfiguratorLayout />
                </ConfiguratorProvider>
              </RequirePermission>
            }
          />
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/quotes" element={<QuotesPage />} />
            <Route
              path="/proposals"
              element={
                <RequirePermission permission="proposals:read_own">
                  <ProposalsPage />
                </RequirePermission>
              }
            />
            <Route
              path="/users"
              element={
                <RequirePermission permission="users:manage">
                  <UsersPage />
                </RequirePermission>
              }
            />
            <Route
              path="/audit-log"
              element={
                <RequirePermission permission="audit:read">
                  <AuditLogPage />
                </RequirePermission>
              }
            />
            <Route
              path="/masters/*"
              element={
                <RequirePermission permission="masters:read">
                  <MastersArea />
                </RequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
