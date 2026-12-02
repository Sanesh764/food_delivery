const TOKEN_KEY = 'token';
const USER_KEY = 'user';
const VALID_ROLES = ['customer', 'admin'];

export function isValidUser(user) {
  return Boolean(
    user &&
      typeof user === 'object' &&
      typeof user._id === 'string' &&
      user._id.trim() &&
      typeof user.email === 'string' &&
      VALID_ROLES.includes(user.role)
  );
}

export function isTokenExpired(token) {
  if (typeof token !== 'string') return true;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(json);
    if (typeof payload?.exp === 'number' && Number.isFinite(payload.exp)) {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return false;
  }
}

export function getStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (typeof token !== 'string' || !token.trim()) return null;
    const trimmed = token.trim();
    if (isTokenExpired(trimmed)) {
      clearAuthStorage();
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

export function readAuthStorage() {
  try {
    const token = getStoredToken();
    const rawUser = localStorage.getItem(USER_KEY);

    if (!token || !rawUser) {
      if (token || rawUser) {
        clearAuthStorage();
      }
      return { token: null, user: null };
    }

    const parsedUser = JSON.parse(rawUser);
    if (!isValidUser(parsedUser)) {
      clearAuthStorage();
      return { token: null, user: null };
    }

    return { token, user: parsedUser };
  } catch {
    clearAuthStorage();
    return { token: null, user: null };
  }
}

export function writeAuthStorage(token, user) {
  if (typeof token !== 'string' || !token.trim() || !isValidUser(user)) {
    throw new Error('Cannot persist inconsistent authentication state');
  }

  localStorage.setItem(TOKEN_KEY, token.trim());
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthStorage() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage access errors
  }
}
