import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function GuestRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const fromPath = location.state?.from?.pathname;
    if (isAdmin) {
      const target = fromPath && fromPath.startsWith('/admin') ? fromPath : '/admin';
      return <Navigate to={target} replace />;
    }

    const target = fromPath && !fromPath.startsWith('/admin') ? fromPath : '/';
    return <Navigate to={target} replace />;
  }

  return children ?? <Outlet />;
}
