import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChefHat,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const validate = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return 'Operations email address is required.';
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
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const result = await login({ email: email.trim(), password });

      if (result.user?.role !== 'admin') {
        logout();
        setError(
          'Access denied. Customer accounts cannot sign in to Kitchen & Operations.'
        );
        return;
      }

      const fromPath = location.state?.from?.pathname;
      const target =
        fromPath && fromPath.startsWith('/admin') && fromPath !== '/admin/login'
          ? fromPath
          : '/admin';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)] lg:grid lg:grid-cols-12">
      {/* Left Operations Brand Column */}
      <aside className="flex flex-col justify-between bg-[#24221F] px-6 py-8 text-[var(--color-ivory)] sm:px-10 lg:col-span-5 lg:px-12 lg:py-12">
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-cheese)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-basil)] text-[var(--color-ivory)]">
                <Flame className="h-4 w-4" />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight text-[var(--color-ivory)]">
                Forno &amp; Foglia
              </span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DFD6C5] transition-colors hover:text-[var(--color-ivory)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
          </div>

          <div className="hidden space-y-5 pt-6 lg:block">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[var(--color-basil)]/35 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-cheese)]">
              <ChefHat className="h-3.5 w-3.5" />
              Staff Portal
            </span>

            <h2 className="font-display text-3xl font-semibold leading-tight text-[var(--color-ivory)]">
              Kitchen &amp; Operations
            </h2>

            <p className="max-w-sm text-sm leading-relaxed text-[#DFD6C5]">
              Manage live pizza orders from the dough bench to dispatch, monitor ingredient
              stock thresholds, and keep the daily menu current.
            </p>
          </div>
        </div>

        <div className="mt-8 hidden border-t border-white/15 pt-6 text-xs text-[#DFD6C5] lg:block">
          <div className="flex items-center gap-2 text-[var(--color-ivory)]">
            <ShieldCheck className="h-4 w-4 text-[var(--color-basil)]" />
            <span className="font-medium">Authorized Kitchen &amp; Management Access Only</span>
          </div>
          <p className="mt-1">Sessions are role-verified against the backend API.</p>
        </div>
      </aside>

      {/* Right Operations Sign-In Column */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-8 sm:py-14 lg:col-span-7 lg:px-14">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-basil)]">
              Operations Access
            </p>
            <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              Kitchen &amp; Operations
            </h1>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Sign in with your administrator credentials to manage orders and inventory.
            </p>
          </div>

          <div className="paper-surface p-6 sm:p-8">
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
                <label htmlFor="admin-email" className="input-label">
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operations@fornoefoglia.example"
                  className="input-field"
                  disabled={submitting}
                  required
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="input-label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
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
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-basil)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-secondary w-full py-3">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying credentials...</span>
                  </>
                ) : (
                  <span>Sign In to Operations</span>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-ink-muted)]">
                <Link to="/" className="font-medium text-[var(--color-ink)] hover:text-[var(--color-tomato)]">
                  ← Back to customer storefront
                </Link>
                <Link to="/login" className="font-medium text-[var(--color-basil)] hover:underline">
                  Customer Sign In
                </Link>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
