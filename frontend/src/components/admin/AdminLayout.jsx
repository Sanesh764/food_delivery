import { useState } from 'react';
import {
  ClipboardList,
  ExternalLink,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Inventory', to: '/admin/inventory', icon: Package, end: false },
  { label: 'Order Management', to: '/admin/orders', icon: ClipboardList, end: false },
];

export default function AdminLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const renderNavLinks = (onNavigate) => (
    <ul className="space-y-1.5">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--color-basil)] text-[var(--color-ivory)]'
                    : 'text-[#DFD6C5] hover:bg-white/10 hover:text-[var(--color-ivory)]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#24221F] px-5 py-7 text-[var(--color-ivory)] lg:flex">
        <div className="space-y-8">
          <div className="space-y-1 border-b border-white/15 pb-5">
            <Link to="/admin" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-basil)] text-[var(--color-ivory)]">
                <Flame className="h-4 w-4" />
              </span>
              <span className="font-display text-xl font-semibold tracking-tight text-[var(--color-ivory)]">
                Forno &amp; Foglia
              </span>
            </Link>
            <p className="pl-10 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[var(--color-cheese)]">
              Kitchen &amp; Operations
            </p>
          </div>

          <nav aria-label="Admin navigation">{renderNavLinks()}</nav>
        </div>

        <div className="space-y-4 border-t border-white/15 pt-5">
          {user && (
            <div className="space-y-0.5 text-xs">
              <p className="truncate font-semibold text-[var(--color-ivory)]">{user.name}</p>
              <p className="truncate text-[#DFD6C5]">{user.email}</p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-white/15 px-3 py-2 text-xs font-medium text-[#DFD6C5] transition-colors hover:bg-white/10 hover:text-[var(--color-ivory)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View Storefront</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-white/20 px-3 py-2 text-xs font-semibold text-[var(--color-ivory)] transition-colors hover:bg-[var(--color-tomato)] hover:border-[var(--color-tomato)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="border-b border-white/15 bg-[#24221F] text-[var(--color-ivory)] lg:hidden">
        <div className="flex items-center justify-between px-4 py-3.5">
          <Link to="/admin" className="inline-flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-basil)]">
              <Flame className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold leading-none text-[var(--color-ivory)]">
                Forno &amp; Foglia
              </p>
              <p className="text-[0.65rem] uppercase tracking-[0.16em] text-[var(--color-cheese)]">
                Operations
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close admin menu' : 'Open admin menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-[var(--radius-md)] border border-white/20 p-2 text-[var(--color-ivory)]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="space-y-4 border-t border-white/15 px-4 py-4">
            <nav aria-label="Mobile admin navigation">
              {renderNavLinks(() => setMobileOpen(false))}
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3 text-xs">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--color-ivory)]">{user?.name}</p>
                <p className="truncate text-[#DFD6C5]">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-white/20 px-3 py-1.5 font-semibold text-[var(--color-ivory)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Operations Content */}
      <div className="flex-1">
        <main className="mx-auto max-w-6xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
          {(title || subtitle) && (
            <header className="border-b border-[var(--color-border)] pb-5">
              {title && (
                <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">{subtitle}</p>
              )}
            </header>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
