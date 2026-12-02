import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resendVerification } from '../../api/authApi.js';
import AuthLayout from '../../components/auth/AuthLayout.jsx';
import { useAuth } from '../../context/useAuth.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export default function RegisterPage() {
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [registeredEmail, setRegisteredEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  const validate = () => {
    if (!name.trim()) {
      return 'Full name is required.';
    }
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
    if (password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (password !== confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const normalizedEmail = email.trim().toLowerCase();
      await register({
        name: name.trim(),
        email: normalizedEmail,
        password,
      });

      // Do not auto-authenticate; show Check Your Email state.
      setRegisteredEmail(normalizedEmail);
    } catch (err) {
      setError(err?.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail || resending) return;
    setResending(true);
    setResendStatus('');
    try {
      const res = await resendVerification(registeredEmail);
      setResendStatus(res.message);
    } catch (err) {
      setResendStatus(err?.message || 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Create Account"
      title={registeredEmail ? 'Check your email' : 'Join the table'}
      subtitle={
        registeredEmail
          ? 'One quick step before you sign in and place your first order.'
          : 'Create a customer account to order fresh wood-fired pizza and track deliveries.'
      }
    >
      {registeredEmail ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 p-4 text-sm text-[var(--color-basil)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">Check your email</p>
              <p>
                We sent a verification link to <span className="font-semibold">{registeredEmail}</span>.
                Please verify your account before signing in.
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            Your verification link expires in <strong>24 hours</strong> and can only be used once.
          </p>

          {resendStatus && (
            <p role="status" className="text-xs font-medium text-[var(--color-basil)]">
              {resendStatus}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
            <button
              type="button"
              disabled={resending}
              onClick={handleResend}
              className="btn btn-outline py-2.5 text-xs"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{resending ? 'Sending...' : 'Resend Email'}</span>
            </button>

            <Link
              to="/login"
              state={{ email: registeredEmail }}
              className="btn btn-primary py-2.5"
            >
              Go to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 p-3.5 text-sm text-[var(--color-tomato)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="register-name" className="input-label">
              Full Name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Marco Bellini"
              className="input-field"
              disabled={submitting}
              required
            />
          </div>

          <div>
            <label htmlFor="register-email" className="input-label">
              Email Address
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="input-label">
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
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

          <div>
            <label htmlFor="register-confirm-password" className="input-label">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="input-field pr-11"
                disabled={submitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-tomato)]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>

          <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[var(--color-tomato)] hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
