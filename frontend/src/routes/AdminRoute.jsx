import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { resolveAdminRedirect } from '../utils/routeGuards.js';

export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  const redirect = resolveAdminRedirect({ isAuthenticated, isAdmin });
  if (redirect) {
    return (
      <Navigate
        to={redirect.to}
        state={redirect.preserveFrom ? { from: location } : undefined}
        replace
      />
    );
  }

  return children ?? <Outlet />;
}
