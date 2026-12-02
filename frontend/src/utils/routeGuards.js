const AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/admin/login',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

export function resolveGuestRedirect({ isAuthenticated, isAdmin, from }) {
  if (!isAuthenticated) {
    return null;
  }

  const fromPath = from?.pathname || '';
  const fromFull = fromPath ? `${fromPath}${from?.search || ''}` : '';

  if (isAdmin) {
    if (fromPath && fromPath.startsWith('/admin') && fromPath !== '/admin/login') {
      return fromFull;
    }
    return '/admin';
  }

  if (fromPath && !fromPath.startsWith('/admin') && !AUTH_PATHS.has(fromPath)) {
    return fromFull;
  }
  return '/';
}

export function resolveCustomerRedirect({ isAuthenticated, isCustomer, isAdmin }) {
  if (!isAuthenticated) {
    return { to: '/login', preserveFrom: true };
  }
  if (isAdmin && !isCustomer) {
    return { to: '/admin', preserveFrom: false };
  }
  if (!isCustomer) {
    return { to: '/login', preserveFrom: true };
  }
  return null;
}

export function resolveAdminRedirect({ isAuthenticated, isAdmin }) {
  if (!isAuthenticated) {
    return { to: '/admin/login', preserveFrom: true };
  }
  if (!isAdmin) {
    return { to: '/', preserveFrom: false };
  }
  return null;
}
