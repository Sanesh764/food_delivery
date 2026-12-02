import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resendVerification } from '../../api/authApi.js';
import AuthLayout from '../../components/auth/AuthLayout.jsx';
import { useAuth } from '../../context/useAuth.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const registeredMessage = location.state?.registeredMessage || '';
  const initialEmail = location.state?.email || '';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const validate = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return 'Email address is required.';
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!password) {
      return 'Password is required.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      setNeedsVerification(false);
      return;
    }

    setSubmitting(true);
    setError('');
    setNeedsVerification(false);
    setResendMessage('');

    try {
      await login({ email: email.trim(), password }, { allowedRole: 'customer' });

      const from = location.state?.from;
      const fromPath = from?.pathname || '';
      const isSafeCustomerDest =
        fromPath &&
        !fromPath.startsWith('/admin') &&
        !['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'].includes(
          fromPath
        );
      const target = isSafeCustomerDest ? `${fromPath}${from?.search || ''}` : '/';
      navigate(target, { replace: true });
    } catch (err) {
      const isUnverified =
        err?.status === 403 ||
        err?.data?.code === 'EMAIL_NOT_VERIFIED' ||
        /verify your email/i.test(err?.message || '');
      setNeedsVerification(isUnverified);
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail) || resending) {
      return;
    }

    setResending(true);
    setResendMessage('');
    try {
      const res = await resendVerification(trimmedEmail);
      setResendMessage(res.message);
    } catch (err) {
      setResendMessage(err?.message || 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Customer Sign In"
      title="Welcome back"
      subtitle="Enter your email and password to order fresh wood-fired pizza."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {registeredMessage && !error && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 p-3.5 text-sm text-[var(--color-basil)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{registeredMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 p-3.5 text-sm text-[var(--color-tomato)]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>

            {needsVerification && (
              <div className="border-t border-[var(--color-tomato)]/20 pt-2.5">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendVerification}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)] underline hover:text-[var(--color-tomato)]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{resending ? 'Sending verification link...' : 'Resend verification email'}</span>
                </button>
                {resendMessage && (
                  <p role="status" className="mt-1.5 text-xs font-medium text-[var(--color-basil)]">
                    {resendMessage}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="input-label">
            Email Address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="input-field"
            disabled={submitting}
            required
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="input-label mb-0">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[var(--color-tomato)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-field pr-11"
              disabled={submitting}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-tomato)]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign In</span>
          )}
        </button>

        <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
          New to Forno &amp; Foglia?{' '}
          <Link to="/register" className="font-semibold text-[var(--color-tomato)] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
