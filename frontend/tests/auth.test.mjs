import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { loginUser } from '../src/api/authApi.js';
import apiClient from '../src/api/client.js';
import {
  clearAuthStorage,
  getStoredToken,
  isTokenExpired,
  readAuthStorage,
  writeAuthStorage,
} from '../src/utils/authStorage.js';
import {
  resolveAdminRedirect,
  resolveCustomerRedirect,
  resolveGuestRedirect,
} from '../src/utils/routeGuards.js';

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function makeJwtWithExp(expSeconds) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ userId: 'u1', role: 'customer', exp: expSeconds })).toString('base64url');
  return `${header}.${payload}.sig`;
}

describe('Authentication storage, JWT expiry, and login flows', () => {
  beforeEach(() => {
    globalThis.localStorage = createMockLocalStorage();
    globalThis.window = { dispatchEvent: () => {} };
    globalThis.Event = class Event {
      constructor(type) {
        this.type = type;
      }
    };
  });

  it('1, 5 & 6. customer login persists token/user and restores session after refresh', async () => {
    const validJwt = makeJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    const originalPost = apiClient.post;
    apiClient.post = async () => ({
      data: {
        success: true,
        message: 'Login successful',
        token: validJwt,
        user: { _id: 'u1', name: 'Marco', email: 'marco@example.com', role: 'customer' },
      },
    });

    try {
      const res = await loginUser({ email: 'marco@example.com', password: 'Password123!' });
      writeAuthStorage(res.token, res.user);
      const restored = readAuthStorage();
      assert.equal(restored.token, validJwt);
      assert.equal(restored.user.role, 'customer');
      assert.equal(restored.user.name, 'Marco');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('2. admin login persists admin role', async () => {
    const validJwt = makeJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    const originalPost = apiClient.post;
    apiClient.post = async () => ({
      data: {
        success: true,
        message: 'Login successful',
        token: validJwt,
        user: { _id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' },
      },
    });

    try {
      const res = await loginUser({ email: 'admin@example.com', password: 'Password123!' });
      writeAuthStorage(res.token, res.user);
      const restored = readAuthStorage();
      assert.equal(restored.user.role, 'admin');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('3 & 4. incorrect credentials (401) and unverified customer (403) do not persist session', async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = async () => {
        const err = new Error('Invalid email or password');
        err.response = { status: 401, data: { message: 'Invalid email or password' } };
        throw err;
      };
      await assert.rejects(() => loginUser({ email: 'x@example.com', password: 'bad' }), (e) => e.status === 401);
      assert.deepEqual(readAuthStorage(), { token: null, user: null });

      apiClient.post = async () => {
        const err = new Error('Please verify your email address before signing in.');
        err.response = { status: 403, data: { code: 'EMAIL_NOT_VERIFIED', message: 'Please verify your email address before signing in.' } };
        throw err;
      };
      await assert.rejects(
        () => loginUser({ email: 'unverified@example.com', password: 'Password123!' }),
        (e) => e.status === 403 && e.data?.code === 'EMAIL_NOT_VERIFIED'
      );
      assert.deepEqual(readAuthStorage(), { token: null, user: null });
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('5 & 9. expired JWT is automatically cleared on restore and logout clears session', () => {
    const expiredJwt = makeJwtWithExp(Math.floor(Date.now() / 1000) - 60);
    writeAuthStorage(expiredJwt, { _id: 'u1', email: 'marco@example.com', role: 'customer' });

    assert.equal(isTokenExpired(expiredJwt), true);
    assert.deepEqual(readAuthStorage(), { token: null, user: null });
    assert.equal(getStoredToken(), null);

    const validJwt = makeJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    writeAuthStorage(validJwt, { _id: 'u1', email: 'marco@example.com', role: 'customer' });
    clearAuthStorage();
    assert.deepEqual(readAuthStorage(), { token: null, user: null });
  });

  it('12. HTTP 401 clears invalid session while HTTP 403 preserves valid session', async () => {
    let unauthorizedEvents = 0;
    globalThis.window = {
      dispatchEvent: (ev) => {
        if (ev?.type === 'auth:unauthorized') unauthorizedEvents += 1;
      },
    };

    const validJwt = makeJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    writeAuthStorage(validJwt, { _id: 'u1', email: 'marco@example.com', role: 'customer' });

    // Simulate response interceptor rejection for 403
    const onRejected = apiClient.interceptors.response.handlers[0].rejected;
    await assert.rejects(
      () => onRejected({ response: { status: 403 }, config: { url: '/orders/admin/all' } }),
      (e) => e.response.status === 403
    );
    assert.equal(getStoredToken(), validJwt);
    assert.equal(unauthorizedEvents, 0);

    // Simulate response interceptor rejection for 401 on protected endpoint
    await assert.rejects(
      () => onRejected({ response: { status: 401 }, config: { url: '/orders/my-orders' } }),
      (e) => e.response.status === 401
    );
    assert.equal(getStoredToken(), null);
    assert.equal(unauthorizedEvents, 1);
  });
});

describe('Route guards & redirect resolution', () => {
  it('7, 8, 9, 13 & 14. GuestRoute redirects cleanly without loops and preserves intended destinations', () => {
    // Logged-out users can access /login and /admin/login
    assert.equal(resolveGuestRedirect({ isAuthenticated: false, isAdmin: false }), null);

    // Customer defaults to '/' and preserves '/checkout' or '/orders?page=2'
    assert.equal(resolveGuestRedirect({ isAuthenticated: true, isAdmin: false }), '/');
    assert.equal(
      resolveGuestRedirect({ isAuthenticated: true, isAdmin: false, from: { pathname: '/checkout' } }),
      '/checkout'
    );
    assert.equal(
      resolveGuestRedirect({ isAuthenticated: true, isAdmin: false, from: { pathname: '/orders', search: '?page=2' } }),
      '/orders?page=2'
    );

    // Customer must never loop back to /login or redirect to /admin
    assert.equal(
      resolveGuestRedirect({ isAuthenticated: true, isAdmin: false, from: { pathname: '/login' } }),
      '/'
    );
    assert.equal(
      resolveGuestRedirect({ isAuthenticated: true, isAdmin: false, from: { pathname: '/admin/orders' } }),
      '/'
    );

    // Admin defaults to '/admin', preserves '/admin/orders', and never loops to '/admin/login'
    assert.equal(resolveGuestRedirect({ isAuthenticated: true, isAdmin: true }), '/admin');
    assert.equal(
      resolveGuestRedirect({ isAuthenticated: true, isAdmin: true, from: { pathname: '/admin/orders' } }),
      '/admin/orders'
    );
    assert.equal(
      resolveGuestRedirect({ isAuthenticated: true, isAdmin: true, from: { pathname: '/admin/login' } }),
      '/admin'
    );
  });

  it('10 & 11. CustomerRoute and AdminRoute enforce strict role separation', () => {
    // Unauthenticated
    assert.deepEqual(
      resolveCustomerRedirect({ isAuthenticated: false, isCustomer: false, isAdmin: false }),
      { to: '/login', preserveFrom: true }
    );
    assert.deepEqual(
      resolveAdminRedirect({ isAuthenticated: false, isAdmin: false }),
      { to: '/admin/login', preserveFrom: true }
    );

    // Customer cannot enter admin routes
    assert.deepEqual(
      resolveAdminRedirect({ isAuthenticated: true, isAdmin: false }),
      { to: '/', preserveFrom: false }
    );

    // Admin cannot be treated as customer on customer-only routes
    assert.deepEqual(
      resolveCustomerRedirect({ isAuthenticated: true, isCustomer: false, isAdmin: true }),
      { to: '/admin', preserveFrom: false }
    );

    // Valid roles pass
    assert.equal(
      resolveCustomerRedirect({ isAuthenticated: true, isCustomer: true, isAdmin: false }),
      null
    );
    assert.equal(
      resolveAdminRedirect({ isAuthenticated: true, isAdmin: true }),
      null
    );
  });
});
