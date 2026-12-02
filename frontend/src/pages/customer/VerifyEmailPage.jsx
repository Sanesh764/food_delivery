import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { resendVerification, verifyEmail } from '../../api/authApi.js';
import AuthLayout from '../../components/auth/AuthLayout.jsx';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const verificationRequests = new Map();

function runVerifyOnce(token) {
  if (!verificationRequests.has(token)) {
    verificationRequests.set(token, verifyEmail(token));
  }
  return verificationRequests.get(token);
}

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() || '';

  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState('');
  const [resendSuccess, setResendSuccess] = useState('');

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let cancelled = false;
    runVerifyOnce(token)
      .then((res) => {
        if (cancelled) return;
        setStatus('verified');
        setMessage(res.message || 'Email verified successfully. You can now sign in.');
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(err?.message || 'Invalid or expired verification link.');
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    const trimmed = resendEmail.trim();
    if (!trimmed) {
      setResendError('Email address is required.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setResendError('Please enter a valid email address.');
      return;
    }

    setResending(true);
    setResendError('');
    setResendSuccess('');

    try {
      const res = await resendVerification(trimmed);
      setResendSuccess(
        res.message ||
          'If an unverified account with that email exists, a new verification link has been sent.'
      );
    } catch (err) {
      setResendError(err?.message || 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Email Verification"
      title={
        status === 'verified'
          ? 'Email verified'
          : status === 'verifying'
            ? 'Verifying your email'
            : 'Verification link invalid'
      }
      subtitle={
        status === 'verified'
          ? 'Your account is confirmed and ready to order from Forno & Foglia.'
          : status === 'verifying'
            ? 'Please wait while we confirm your verification link.'
            : 'This link may have expired or already been used. Request a fresh link below.'
      }
    >
      {status === 'verifying' && (
        <div role="status" className="flex items-center justify-center gap-3 py-8 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--color-tomato)]" />
          <span>Confirming your email address...</span>
        </div>
      )}

      {status === 'verified' && (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 p-4 text-sm text-[var(--color-basil)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>

          <Link to="/login" className="btn btn-primary w-full py-3">
            Sign In to Continue
          </Link>
        </div>
      )}

      {(status === 'error' || status === 'missing') && (
        <div className="space-y-5">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 p-4 text-sm text-[var(--color-tomato)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {status === 'missing'
                ? 'No verification token was found in this link.'
                : message}
            </span>
          </div>

          <form onSubmit={handleResend} noValidate className="space-y-4 border-t border-[var(--color-border)] pt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
              Resend Verification Email
            </p>

            {resendError && (
              <p role="alert" className="text-xs font-medium text-[var(--color-tomato)]">
                {resendError}
              </p>
            )}

            {resendSuccess && (
              <p role="status" className="text-xs font-medium text-[var(--color-basil)]">
                {resendSuccess}
              </p>
            )}

            <div>
              <label htmlFor="resend-email" className="input-label">
                Email Address
              </label>
              <input
                id="resend-email"
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
                disabled={resending}
                required
              />
            </div>

            <button type="submit" disabled={resending} className="btn btn-secondary w-full py-2.5">
              {resending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>Resend Verification Link</span>
                </>
              )}
            </button>
          </form>

          <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
            <Link to="/login" className="font-semibold text-[var(--color-tomato)] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
