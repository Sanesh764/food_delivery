import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { resolveGuestRedirect } from '../utils/routeGuards.js';

export default function GuestRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  const redirectTarget = resolveGuestRedirect({
    isAuthenticated,
    isAdmin,
    from: location.state?.from,
  });

  if (redirectTarget) {
    return <Navigate to={redirectTarget} replace />;
  }

  return children ?? <Outlet />;
}
