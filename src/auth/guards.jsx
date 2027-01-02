import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

// Redirects to /login when signed out.
export function RequireAuth() {
  const { user, loading, expired } = useAuth();
  const location = useLocation();
  if (loading) return <div className="center-page muted">Loading…</div>;
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search + location.hash, expired }}
      />
    );
  return <Outlet />;
}

// Shows a friendly message when the signed-in user lacks the permission (the API enforces it too).
export function RequirePermission({ permission, children }) {
  const { can } = useAuth();
  if (can(permission)) return children;
  return (
    <div className="content">
      <h1>Not allowed</h1>
      <p className="muted">Your account doesn’t have access to this page.</p>
    </div>
  );
}
