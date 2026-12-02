import { useCallback, useEffect, useMemo, useState } from 'react';
import { loginUser, registerUser } from '../api/authApi.js';
import {
  clearAuthStorage,
  isValidUser,
  readAuthStorage,
  writeAuthStorage,
} from '../utils/authStorage.js';
import { AuthContext } from './useAuth.js';

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => readAuthStorage());

  const logout = useCallback(() => {
    clearAuthStorage();
    setAuthState({ token: null, user: null });
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthStorage();
      setAuthState({ token: null, user: null });
    };

    const handleStorageSync = (event) => {
      if (event.key === 'token' || event.key === 'user' || event.key === null) {
        setAuthState(readAuthStorage());
      }
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    window.addEventListener('storage', handleStorageSync);

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const login = useCallback(async (credentials, { allowedRole } = {}) => {
    const result = await loginUser(credentials);
    if (!result.token || !isValidUser(result.user)) {
      throw new Error('Invalid authentication payload received from server');
    }

    if (allowedRole && result.user.role !== allowedRole) {
      const error = new Error(
        allowedRole === 'admin'
          ? 'Access denied. Customer accounts cannot sign in to Kitchen & Operations.'
          : 'Admin accounts cannot sign in on the customer login page. Please use the dedicated Admin portal.'
      );
      error.code = 'ROLE_MISMATCH';
      throw error;
    }

    writeAuthStorage(result.token, result.user);
    setAuthState({ token: result.token, user: result.user });
    return result;
  }, []);

  const register = useCallback(async (payload) => {
    // Registration does not return a JWT; caller must navigate to login separately.
    return registerUser(payload);
  }, []);

  const value = useMemo(() => {
    const { token, user } = authState;
    const isAuthenticated = Boolean(token && isValidUser(user));
    const isAdmin = isAuthenticated && user.role === 'admin';
    const isCustomer = isAuthenticated && user.role === 'customer';

    return {
      user: isAuthenticated ? user : null,
      token: isAuthenticated ? token : null,
      isAuthenticated,
      isAdmin,
      isCustomer,
      login,
      register,
      logout,
    };
  }, [authState, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
