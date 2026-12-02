import apiClient from './client.js';

function extractApiError(err, fallbackMessage) {
  const message = err?.response?.data?.message || err?.message || fallbackMessage;
  const error = new Error(message);
  error.status = err?.response?.status ?? null;
  error.data = err?.response?.data ?? null;
  return error;
}

/**
 * Register a new customer account via POST /api/auth/register.
 * Note: Registration does not return a JWT; the user must log in separately.
 */
export async function registerUser({ name, email, password }) {
  try {
    const response = await apiClient.post('/auth/register', {
      name,
      email,
      password,
    });
    const data = response.data;

    if (!data || data.success !== true || !data.user) {
      throw new Error(data?.message || 'Unexpected registration response');
    }

    return {
      success: true,
      message: data.message,
      user: data.user,
    };
  } catch (err) {
    throw extractApiError(err, 'Unable to create account');
  }
}

/**
 * Authenticate a customer or admin via POST /api/auth/login.
 * Returns { success, message, token, user }.
 */
export async function loginUser({ email, password }) {
  try {
    const response = await apiClient.post('/auth/login', {
      email,
      password,
    });
    const data = response.data;

    if (!data || data.success !== true || !data.token || !data.user) {
      throw new Error(data?.message || 'Unexpected login response');
    }

    return {
      success: true,
      message: data.message,
      token: data.token,
      user: data.user,
    };
  } catch (err) {
    throw extractApiError(err, 'Unable to sign in');
  }
}

/**
 * Request a password reset email via POST /api/auth/forgot-password.
 */
export async function requestPasswordReset(email) {
  try {
    const response = await apiClient.post('/auth/forgot-password', { email });
    const data = response.data;

    if (!data || data.success !== true) {
      throw new Error(data?.message || 'Unable to process password reset request');
    }

    return {
      success: true,
      message: data.message,
    };
  } catch (err) {
    throw extractApiError(err, 'Unable to process password reset request');
  }
}

/**
 * Reset password with a single-use token via POST /api/auth/reset-password.
 */
export async function resetPassword(token, newPassword) {
  try {
    const response = await apiClient.post('/auth/reset-password', {
      token,
      newPassword,
    });
    const data = response.data;

    if (!data || data.success !== true) {
      throw new Error(data?.message || 'Unable to reset password');
    }

    return {
      success: true,
      message: data.message,
    };
  } catch (err) {
    throw extractApiError(err, 'Unable to reset password');
  }
}

/**
 * Verify a customer's email address with a single-use token.
 * POST /api/auth/verify-email
 */
export async function verifyEmail(token) {
  try {
    const response = await apiClient.post('/auth/verify-email', { token });
    const data = response.data;

    if (!data || data.success !== true) {
      throw new Error(data?.message || 'Unable to verify email address');
    }

    return {
      success: true,
      message: data.message,
    };
  } catch (err) {
    throw extractApiError(err, 'Invalid or expired verification link.');
  }
}

/**
 * Resend email verification link for an unverified account.
 * POST /api/auth/resend-verification
 */
export async function resendVerification(email) {
  try {
    const response = await apiClient.post('/auth/resend-verification', { email });
    const data = response.data;

    if (!data || data.success !== true) {
      throw new Error(data?.message || 'Unable to resend verification email');
    }

    return {
      success: true,
      message: data.message,
    };
  } catch (err) {
    throw extractApiError(err, 'Unable to resend verification email.');
  }
}
