import { ArrowLeft, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthLayout({ eyebrow, title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)] lg:grid lg:grid-cols-12">
      {/* Left Editorial Brand Column */}
      <aside className="flex flex-col justify-between bg-[#2D2621] px-6 py-8 text-[var(--color-ivory)] sm:px-10 lg:col-span-5 lg:px-12 lg:py-12">
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-cheese)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-tomato)] text-[var(--color-ivory)]">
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
              <span>Back to Menu</span>
            </Link>
          </div>

          <div className="hidden space-y-4 pt-6 lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-cheese)]">
              Neighborhood Pizzeria
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight text-[var(--color-ivory)]">
              From our wood-fired stone to your table, still crackling.
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#DFD6C5]">
              Sign in to save your delivery address, track your pie from the dough bench to
              your door, and reorder your favorites in seconds.
            </p>
          </div>
        </div>

        <div className="mt-8 hidden border-t border-white/15 pt-6 text-xs text-[#DFD6C5] lg:block">
          <p className="font-medium text-[var(--color-ivory)]">72-Hour Fermented Sourdough</p>
          <p className="mt-1">Hand-stretched to order · Baked at 485°C</p>
        </div>
      </aside>

      {/* Right Form Column */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-8 sm:py-14 lg:col-span-7 lg:px-14">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-basil)]">
              {eyebrow}
            </p>
            <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">{subtitle}</p>
          </div>

          <div className="paper-surface p-6 sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
