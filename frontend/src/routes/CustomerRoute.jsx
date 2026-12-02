import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { resolveCustomerRedirect } from '../utils/routeGuards.js';

export default function CustomerRoute({ children }) {
  const { isAuthenticated, isCustomer, isAdmin } = useAuth();
  const location = useLocation();

  const redirect = resolveCustomerRedirect({ isAuthenticated, isCustomer, isAdmin });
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
