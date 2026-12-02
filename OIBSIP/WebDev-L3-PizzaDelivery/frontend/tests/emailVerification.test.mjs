import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  loginUser,
  registerUser,
  resendVerification,
  verifyEmail,
} from '../src/api/authApi.js';
import apiClient from '../src/api/client.js';

describe('Frontend email verification API integration', () => {
  it('14. registerUser returns emailVerified: false without token so Check Your Email state renders', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async (url, body) => {
      assert.equal(url, '/auth/register');
      assert.equal(body.email, 'new@example.com');
      return {
        data: {
          success: true,
          message: 'Account created! Please check your email to verify your account before signing in.',
          user: {
            _id: 'u1',
            name: 'Marco',
            email: 'new@example.com',
            role: 'customer',
            emailVerified: false,
          },
        },
      };
    };

    try {
      const res = await registerUser({ name: 'Marco', email: 'new@example.com', password: 'Password123!' });
      assert.equal(res.success, true);
      assert.equal(res.user.emailVerified, false);
      assert.equal(res.token, undefined);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('15 & 16. verifyEmail handles success and invalid/expired token errors', async () => {
    const originalPost = apiClient.post;

    try {
      apiClient.post = async (url, body) => {
        assert.equal(url, '/auth/verify-email');
        assert.deepEqual(body, { token: 'valid-token' });
        return {
          data: {
            success: true,
            message: 'Email verified successfully. You can now sign in.',
          },
        };
      };
      const ok = await verifyEmail('valid-token');
      assert.equal(ok.success, true);

      apiClient.post = async () => {
        const err = new Error('Invalid or expired verification link');
        err.response = {
          status: 400,
          data: { success: false, message: 'Invalid or expired verification link' },
        };
        throw err;
      };
      await assert.rejects(() => verifyEmail('expired-token'), (err) => err.status === 400);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('17. resendVerification calls POST /auth/resend-verification and returns generic message', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async (url, body) => {
      assert.equal(url, '/auth/resend-verification');
      assert.deepEqual(body, { email: 'user@example.com' });
      return {
        data: {
          success: true,
          message: 'If an unverified account with that email exists, a new verification link has been sent.',
        },
      };
    };

    try {
      const res = await resendVerification('user@example.com');
      assert.equal(res.success, true);
      assert.match(res.message, /new verification link/i);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('18. loginUser surfaces 403 EMAIL_NOT_VERIFIED for unverified customers', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Please verify your email address before signing in.');
      err.response = {
        status: 403,
        data: {
          success: false,
          code: 'EMAIL_NOT_VERIFIED',
          message: 'Please verify your email address before signing in.',
        },
      };
      throw err;
    };

    try {
      await assert.rejects(
        () => loginUser({ email: 'unverified@example.com', password: 'Password123!' }),
        (err) => err.status === 403 && err.data?.code === 'EMAIL_NOT_VERIFIED'
      );
    } finally {
      apiClient.post = originalPost;
    }
  });
});
