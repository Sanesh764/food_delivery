import { ArrowDownRight, Flame, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function HeroSection({ featuredPizza }) {
  const hasImage = Boolean(featuredPizza?.imageUrl);

  return (
    <section
      id="top"
      className="border-b border-[var(--color-border)] bg-[var(--color-parchment)]"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
        {/* Left Editorial Column */}
        <div className="space-y-6 lg:col-span-7">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-basil)]">
            <Flame className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
            Wood-Fired Kitchen · Made to Order
          </p>

          <h1
            className="font-display font-semibold text-[var(--color-ink)]"
            style={{ fontSize: 'var(--text-display)' }}
          >
            Blistered crust, bright tomato, straight from the stone.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[var(--color-ink-muted)] sm:text-lg">
            Every dough ball is cold-fermented for seventy-two hours, stretched by hand when
            you order, and baked at 485°C so it arrives crisp at the edge and tender at the fold.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <a href="#menu" className="btn btn-primary">
              <span>Explore Menu</span>
              <ArrowDownRight className="h-4 w-4" />
            </a>

            <Link to="/custom-pizza" className="btn btn-secondary">
              Build Your Pizza
            </Link>
          </div>

          {/* Quiet Ledger Strip */}
          <dl className="grid grid-cols-3 gap-4 border-t border-[var(--color-border)] pt-6 sm:max-w-lg">
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Ferment
              </dt>
              <dd className="mt-1 font-display text-lg font-semibold text-[var(--color-ink)]">
                72 Hours
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Oven Temp
              </dt>
              <dd className="mt-1 font-display text-lg font-semibold text-[var(--color-ink)]">
                485°C Stone
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Bake Time
              </dt>
              <dd className="mt-1 font-display text-lg font-semibold text-[var(--color-ink)]">
                90 Seconds
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Editorial Frame */}
        <div className="lg:col-span-5">
          <div className="paper-surface overflow-hidden p-3">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-md)] bg-[#2D2621]">
              {hasImage ? (
                <img
                  src={featuredPizza.imageUrl}
                  alt={`${featuredPizza.name} — freshly baked artisanal pizza`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center text-[var(--color-ivory)]">
                  <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-[var(--color-cheese)]/60 bg-[var(--color-tomato)]/20">
                    <UtensilsCrossed className="h-11 w-11 text-[var(--color-cheese)]" />
                  </div>
                  <p className="mt-5 font-display text-2xl font-medium text-[var(--color-ivory)]">
                    {featuredPizza?.name || 'From the Wood-Fired Hearth'}
                  </p>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#DFD6C5]">
                    Hand-stretched sourdough, crushed San Marzano tomatoes, and fresh basil.
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-[#24221F]/85 px-4 py-3 text-[var(--color-ivory)] backdrop-blur-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--color-cheese)]">
                    {featuredPizza ? featuredPizza.category : 'House Bake'}
                  </span>
                  {featuredPizza && (
                    <span className="font-display text-base font-semibold">
                      ₹{featuredPizza.price}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate font-display text-sm font-medium text-[var(--color-ivory)]">
                  {featuredPizza ? featuredPizza.name : 'Daily Seasonal Pies'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
