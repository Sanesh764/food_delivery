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

export function getStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    return typeof token === 'string' && token.trim() ? token.trim() : null;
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
