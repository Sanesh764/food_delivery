import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="bg-[var(--color-parchment)] py-12 text-[var(--color-ink)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-12">
        {/* Brand */}
        <div className="space-y-3 lg:col-span-5">
          <p className="font-display text-2xl font-semibold">Forno &amp; Foglia</p>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Wood-fired pizza kitchen crafting 72-hour fermented sourdough pies and custom
            seasonal combinations.
          </p>
        </div>

        {/* Navigation */}
        <div className="space-y-3 lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-olive)]">
            Explore
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <a href="/#menu" className="hover:text-[var(--color-tomato)]">
                Menu
              </a>
            </li>
            <li>
              <a href="/#story" className="hover:text-[var(--color-tomato)]">
                Our Story
              </a>
            </li>
            <li>
              <Link to="/custom-pizza" className="hover:text-[var(--color-tomato)]">
                Custom Pizza
              </Link>
            </li>
            <li>
              <Link to="/design-preview" className="text-[var(--color-ink-muted)] hover:text-[var(--color-tomato)]">
                Design System Preview
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Placeholders */}
        <div className="space-y-3 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-olive)]">
            Kitchen &amp; Hours
          </p>
          <ul className="space-y-2 text-sm text-[var(--color-ink-muted)]">
            <li>Kitchen: [Kitchen Address Placeholder]</li>
            <li>Inquiries: [Contact Email Placeholder]</li>
            <li>Phone: [Phone Placeholder]</li>
            <li>Hours: Daily, 11:00 – 23:00</li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] px-5 pt-6 text-xs text-[var(--color-ink-muted)] sm:px-8">
        <p>© {CURRENT_YEAR} Forno &amp; Foglia. All rights reserved.</p>
        <p>Crafted with patience &amp; stone fire.</p>
      </div>
    </footer>
  );
}
