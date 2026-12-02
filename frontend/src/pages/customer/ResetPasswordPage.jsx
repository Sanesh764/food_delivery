import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/authApi.js';
import AuthLayout from '../../components/auth/AuthLayout.jsx';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  const validate = () => {
    if (!newPassword) {
      return 'New password is required.';
    }
    if (newPassword.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (newPassword !== confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setError('Invalid or missing password reset token.');
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await resetPassword(token, newPassword);
      setCompleted(true);
    } catch (err) {
      setError(err?.message || 'Invalid or expired password reset token.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout
        eyebrow="Account Recovery"
        title="Reset link invalid"
        subtitle="We could not verify a password reset token from this link."
      >
        <div className="space-y-5">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 p-4 text-sm text-[var(--color-tomato)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This password reset link is invalid, incomplete, or has expired. Please request a
              new reset link.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4 text-sm">
            <Link to="/login" className="font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
              Back to Sign In
            </Link>
            <Link to="/forgot-password" className="btn btn-primary py-2.5">
              Request New Link
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Account Recovery"
      title="Set a new password"
      subtitle="Choose a new password of at least 6 characters for your Forno & Foglia account."
    >
      {completed ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 p-4 text-sm text-[var(--color-basil)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">Password updated</p>
              <p>Your password has been reset successfully. You can now sign in with it.</p>
            </div>
          </div>

          <Link to="/login" className="btn btn-primary w-full py-3">
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 p-3.5 text-sm text-[var(--color-tomato)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <p>{error}</p>
                <Link
                  to="/forgot-password"
                  className="inline-block text-xs font-semibold underline hover:opacity-80"
                >
                  Request a new reset link
                </Link>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="reset-password" className="input-label">
              New Password
            </label>
            <div className="relative">
              <input
                id="reset-password"
                name="newPassword"
                type={showNewPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="input-field pr-11"
                disabled={submitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-tomato)]"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reset-confirm-password" className="input-label">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="reset-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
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
                <span>Updating password...</span>
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                <span>Update Password</span>
              </>
            )}
          </button>

          <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
            <Link to="/login" className="font-semibold text-[var(--color-tomato)] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
