import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Flame, Plus, RefreshCw, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/useCart.js';
import PizzaCard from './PizzaCard.jsx';

function MenuSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading pizza menu">
      <div className="paper-surface grid animate-pulse overflow-hidden lg:grid-cols-12">
        <div className="h-64 bg-[#E6DDD0] lg:col-span-5" />
        <div className="space-y-4 p-8 lg:col-span-7">
          <div className="h-4 w-28 rounded bg-[#E6DDD0]" />
          <div className="h-8 w-2/3 rounded bg-[#E6DDD0]" />
          <div className="h-4 w-full rounded bg-[#E6DDD0]" />
          <div className="h-4 w-4/5 rounded bg-[#E6DDD0]" />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="paper-surface animate-pulse overflow-hidden">
            <div className="aspect-[16/11] bg-[#E6DDD0]" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-1/2 rounded bg-[#E6DDD0]" />
              <div className="h-4 w-full rounded bg-[#E6DDD0]" />
              <div className="h-4 w-3/4 rounded bg-[#E6DDD0]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MenuSection({ pizzas, loading, error, onRetry }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [featuredAdded, setFeaturedAdded] = useState(false);
  const { addMenuPizza } = useCart();

  useEffect(() => {
    if (!featuredAdded) return undefined;
    const timer = setTimeout(() => setFeaturedAdded(false), 1400);
    return () => clearTimeout(timer);
  }, [featuredAdded]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(pizzas.map((p) => p.category).filter(Boolean))
    );
    return unique.length > 1 ? ['All', ...unique] : [];
  }, [pizzas]);

  const filteredPizzas = useMemo(() => {
    if (selectedCategory === 'All') return pizzas;
    return pizzas.filter((p) => p.category === selectedCategory);
  }, [pizzas, selectedCategory]);

  const featuredPizza = useMemo(() => {
    return (
      filteredPizzas.find((p) => p.isAvailable !== false) ||
      filteredPizzas[0] ||
      null
    );
  }, [filteredPizzas]);

  const gridPizzas = useMemo(() => {
    if (!featuredPizza) return [];
    return filteredPizzas.filter((p) => p._id !== featuredPizza._id);
  }, [filteredPizzas, featuredPizza]);

  return (
    <section id="menu" className="border-b border-[var(--color-border)] bg-[var(--color-parchment)] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-10 px-5 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--color-border)] pb-6 md:flex-row md:items-end">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-olive)]">
              La Carta · Wood-Fired Selection
            </p>
            <h2 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              Today&apos;s Kitchen Menu
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
              Baked fresh to order on volcanic stone. Availability and prices update directly
              from our kitchen ledger.
            </p>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter pizzas by category">
              {categories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`ingredient-chip ${active ? 'ingredient-chip--active' : ''}`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && <MenuSkeleton />}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="paper-surface flex flex-col items-center justify-center gap-4 p-8 text-center sm:p-12"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]">
              <AlertCircle className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold">Unable to load the menu</h3>
              <p className="max-w-md text-sm text-[var(--color-ink-muted)]">{error}</p>
            </div>
            <button type="button" onClick={onRetry} className="btn btn-primary">
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredPizzas.length === 0 && (
          <div className="paper-surface flex flex-col items-center justify-center gap-3 p-10 text-center">
            <UtensilsCrossed className="h-8 w-8 text-[var(--color-olive)]" />
            <h3 className="font-display text-xl font-semibold">No pizzas on the board yet</h3>
            <p className="max-w-md text-sm text-[var(--color-ink-muted)]">
              Our ovens are warming up. Check back shortly for today&apos;s fresh pies.
            </p>
          </div>
        )}

        {/* Featured Pizza + Menu Grid */}
        {!loading && !error && featuredPizza && (
          <div className="space-y-8">
            {/* Featured Editorial Spread */}
            <article
              className={`paper-surface grid overflow-hidden lg:grid-cols-12 ${
                featuredPizza.isAvailable === false ? 'opacity-80' : ''
              }`}
            >
              <div className="relative min-h-[260px] bg-[#2D2621] lg:col-span-5">
                {featuredPizza.imageUrl ? (
                  <img
                    src={featuredPizza.imageUrl}
                    alt={`${featuredPizza.name} — featured pizza`}
                    className={`h-full w-full object-cover ${
                      featuredPizza.isAvailable === false ? 'grayscale-[40%]' : ''
                    }`}
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] flex-col items-center justify-center p-8 text-[var(--color-ivory)]">
                    <UtensilsCrossed className="h-12 w-12 text-[var(--color-cheese)]" />
                    <span className="mt-3 text-xs uppercase tracking-[0.18em] text-[#DFD6C5]">
                      Featured Bake
                    </span>
                  </div>
                )}

                <span className="absolute left-4 top-4 rounded-full bg-[var(--color-cheese)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)]">
                  Featured · {featuredPizza.category || 'House Special'}
                </span>
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-display text-2xl font-semibold sm:text-3xl">
                      {featuredPizza.name}
                    </h3>
                    <span className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
                      ₹{featuredPizza.price}
                    </span>
                  </div>

                  <p className="text-base leading-relaxed text-[var(--color-ink-muted)]">
                    {featuredPizza.description}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      featuredPizza.isAvailable !== false
                        ? 'bg-[var(--color-basil)]/12 text-[var(--color-basil)]'
                        : 'bg-[var(--color-ink)]/10 text-[var(--color-ink-muted)]'
                    }`}
                  >
                    {featuredPizza.isAvailable !== false
                      ? 'Available from the oven'
                      : 'Currently Unavailable'}
                  </span>

                  <button
                    type="button"
                    disabled={featuredPizza.isAvailable === false}
                    onClick={() => {
                      if (featuredPizza.isAvailable === false) return;
                      addMenuPizza(featuredPizza, 1);
                      setFeaturedAdded(true);
                    }}
                    className={`btn py-2 px-4 text-xs ${
                      featuredAdded ? 'btn-secondary' : 'btn-primary'
                    }`}
                  >
                    {featuredAdded ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>
                          {featuredPizza.isAvailable !== false ? 'Add to Cart' : 'Sold Out'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>

            {/* Remaining Pizzas Grid */}
            {gridPizzas.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {gridPizzas.map((pizza) => (
                  <PizzaCard key={pizza._id} pizza={pizza} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Custom Pizza Teaser Band */}
        <div
          id="custom-pizza-note"
          className="paper-surface flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8"
        >
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-basil)]">
              <Flame className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
              Craft Your Own
            </p>
            <h3 className="font-display text-xl font-semibold sm:text-2xl">
              Custom Pizza Builder
            </h3>
            <p className="max-w-xl text-sm text-[var(--color-ink-muted)]">
              Pair your choice of fermented base, tomato or white sauce, mozzarella, and seasonal
              vegetables—interactive builder arriving in the next release.
            </p>
          </div>
          <Link to="/custom-pizza" className="btn btn-outline shrink-0">
            Open Custom Builder
          </Link>
        </div>
      </div>
    </section>
  );
}
