import { useEffect, useState } from 'react';
import { LogOut, Menu, ShoppingBag, User, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';
import { useCart } from '../../context/useCart.js';

const NAV_LINKS = [
  { label: 'Menu', to: '/#menu', isHash: true },
  { label: 'Our Story', to: '/#story', isHash: true },
  { label: 'Custom Pizza', to: '/custom-pizza', isHash: false },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isCustomer, user, logout } = useAuth();
  const { totalItems } = useCart();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-ivory)]/95 backdrop-blur-sm">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8"
      >
        {/* Text-based Editorial Brand Logo */}
        <Link
          to="/"
          className="group inline-flex flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-tomato)]"
        >
          <span className="font-display text-2xl font-semibold tracking-tight text-[var(--color-ink)] transition-colors group-hover:text-[var(--color-tomato)]">
            Forno &amp; Foglia
          </span>
          <span className="text-[0.65rem] font-medium uppercase tracking-[0.22em] text-[var(--color-olive)]">
            Pizzeria &amp; Forno
          </span>
        </Link>

        {/* Desktop Links */}
        <ul className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              {link.isHash ? (
                <a
                  href={link.to}
                  className="text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-tomato)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-tomato)]"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  to={link.to}
                  className="text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-tomato)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-tomato)]"
                >
                  {link.label}
                </Link>
              )}
            </li>
          ))}
          {isCustomer && (
            <li>
              <Link
                to="/orders"
                className="text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-tomato)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-tomato)]"
              >
                My Orders
              </Link>
            </li>
          )}
        </ul>

        {/* Desktop Utility Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/cart"
            aria-label={`Cart with ${totalItems} items`}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-olive)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-tomato)]"
          >
            <ShoppingBag className="h-4 w-4 text-[var(--color-basil)]" />
            <span>Cart</span>
            <span className="rounded-full bg-[var(--color-ivory)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-ink-muted)]">
              {totalItems}
            </span>
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-medium text-[var(--color-ink)]">
                Hi, {user?.name?.split(' ')[0] || 'Guest'}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline py-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-outline py-2">
              <User className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] text-[var(--color-ink)] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-tomato)]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--color-border)] bg-[var(--color-ivory)] px-5 py-5 md:hidden"
        >
          <ul className="space-y-3">
            {NAV_LINKS.map((link) => (
              <li key={link.label}>
                {link.isHash ? (
                  <a
                    href={link.to}
                    onClick={handleNavClick}
                    className="block rounded-[var(--radius-sm)] px-2 py-2 font-display text-lg font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-parchment)] hover:text-[var(--color-tomato)]"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    to={link.to}
                    onClick={handleNavClick}
                    className="block rounded-[var(--radius-sm)] px-2 py-2 font-display text-lg font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-parchment)] hover:text-[var(--color-tomato)]"
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
            {isCustomer && (
              <li>
                <Link
                  to="/orders"
                  onClick={handleNavClick}
                  className="block rounded-[var(--radius-sm)] px-2 py-2 font-display text-lg font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-parchment)] hover:text-[var(--color-tomato)]"
                >
                  My Orders
                </Link>
              </li>
            )}
          </ul>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--color-border)] pt-4">
            <Link
              to="/cart"
              onClick={handleNavClick}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] px-3 py-2.5 text-sm font-medium text-[var(--color-ink)]"
            >
              <ShoppingBag className="h-4 w-4 text-[var(--color-basil)]" />
              <span>Cart ({totalItems})</span>
            </Link>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline w-full py-2.5"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <Link
                to="/login"
                onClick={handleNavClick}
                className="btn btn-outline w-full py-2.5"
              >
                <User className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
