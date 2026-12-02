import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../../api/authApi.js';
import AuthLayout from '../../components/auth/AuthLayout.jsx';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const GENERIC_SUCCESS_MESSAGE =
  'If an account with that email exists, a password reset link has been sent.';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError('Email address is required.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await requestPasswordReset(trimmedEmail);
      setSubmitted(true);
    } catch (err) {
      setError(err?.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account Recovery"
      title="Forgot your password?"
      subtitle="Enter the email address on your account and we will send you a single-use reset link."
    >
      {submitted ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 p-4 text-sm text-[var(--color-basil)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">Check your inbox</p>
              <p>{GENERIC_SUCCESS_MESSAGE}</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            Reset links expire after 15 minutes. If you do not see the email, check your spam
            folder or try again.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4 text-sm">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setError('');
              }}
              className="font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              Try another email
            </button>

            <Link to="/login" className="btn btn-primary py-2.5">
              Return to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
            <label htmlFor="forgot-email" className="input-label">
              Email Address
            </label>
            <input
              id="forgot-email"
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

          <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sending reset link...</span>
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" />
                <span>Send Reset Link</span>
              </>
            )}
          </button>

          <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[var(--color-tomato)] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
