import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Footer from '../../components/storefront/Footer.jsx';
import Navbar from '../../components/storefront/Navbar.jsx';
import { useCart } from '../../context/useCart.js';
import { getLineTotal } from '../../utils/cartStorage.js';

function CustomPizzaThumb({ hasVegetables }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] p-2"
    >
      <div className="relative flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-[#B8894A] bg-[#E8D2A6]" />
        <span className="absolute inset-1.5 rounded-full bg-[#C74632]/85" />
        <span className="absolute inset-3 rounded-full border border-[#E2B65D] bg-[#FFF5D6]/90" />
        {hasVegetables && (
          <span className="relative z-10 h-2.5 w-2.5 rounded-full bg-[var(--color-basil)]" />
        )}
      </div>
    </div>
  );
}

export default function CartPage() {
  const { items, totalItems, subtotal, removeItem, updateQuantity, clearCart } = useCart();
  const location = useLocation();
  const addedMessage = location.state?.addedMessage || '';
  const [confirmClear, setConfirmClear] = useState(false);

  const handleConfirmClear = () => {
    clearCart();
    setConfirmClear(false);
  };

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 sm:py-14">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-6">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-basil)]">
              <ShoppingBag className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
              Order Ledger
            </p>
            <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              Your Pizza Cart
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Review your hand-stretched pies and custom creations before checkout.
            </p>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink)] hover:text-[var(--color-tomato)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Continue Browsing</span>
          </Link>
        </header>

        {addedMessage && items.length > 0 && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 px-4 py-3 text-sm text-[var(--color-basil)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{addedMessage}</span>
          </div>
        )}

        {/* Empty Cart State */}
        {items.length === 0 ? (
          <section className="paper-surface mx-auto max-w-2xl px-6 py-14 text-center sm:px-10">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-[var(--color-border)] bg-[var(--color-parchment)]">
              <Flame className="h-10 w-10 text-[var(--color-tomato)]" />
            </div>

            <h2 className="mt-6 font-display text-2xl font-semibold sm:text-3xl">
              Your pizza tray is empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--color-ink-muted)]">
              The stone oven is hot and ready. Pick a signature pie from today&apos;s menu or
              compose your own combination from our fresh pantry.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/" className="btn btn-primary">
                Explore Menu
              </Link>
              <Link to="/custom-pizza" className="btn btn-secondary">
                Build Your Pizza
              </Link>
            </div>
          </section>
        ) : (
          /* Cart Items + Order Summary */
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Cart Items */}
            <section aria-label="Cart items" className="space-y-4 lg:col-span-8">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-olive)]">
                  {totalItems} {totalItems === 1 ? 'Pizza' : 'Pizzas'} Selected
                </p>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-tomato)]"
                  >
                    Clear Cart
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-[var(--color-ink)]">Clear all items?</span>
                    <button
                      type="button"
                      onClick={handleConfirmClear}
                      className="rounded px-2 py-1 font-semibold text-[var(--color-tomato)] hover:bg-[var(--color-tomato)]/10"
                    >
                      Yes, clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded px-2 py-1 font-medium text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory)]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              <ul className="space-y-4">
                {items.map((item) => {
                  const lineTotal = getLineTotal(item);
                  const isCustom = item.type === 'custom';
                  const vegLabels = isCustom
                    ? item.labels?.vegetables?.length
                      ? item.labels.vegetables
                      : item.vegetables || []
                    : [];

                  return (
                    <li
                      key={item.id}
                      className="paper-surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        {/* Thumbnail */}
                        {isCustom ? (
                          <CustomPizzaThumb hasVegetables={vegLabels.length > 0} />
                        ) : item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-24 w-24 shrink-0 rounded-[var(--radius-md)] border border-[var(--color-border)] object-cover"
                          />
                        ) : (
                          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[#2D2621] text-[var(--color-cheese)]">
                            <UtensilsCrossed className="h-7 w-7" />
                          </div>
                        )}

                        {/* Details */}
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                              {item.name}
                            </h2>
                            <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-parchment)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-ink-muted)]">
                              {isCustom ? 'Custom Build' : item.category || 'Menu'}
                            </span>
                          </div>

                          {isCustom && (
                            <div className="space-y-0.5 text-xs text-[var(--color-ink-muted)]">
                              <p>
                                <span className="font-semibold text-[var(--color-ink)]">Base:</span>{' '}
                                {item.labels?.base || item.base}
                                {' · '}
                                <span className="font-semibold text-[var(--color-ink)]">
                                  Sauce:
                                </span>{' '}
                                {item.labels?.sauce || item.sauce}
                              </p>
                              <p>
                                <span className="font-semibold text-[var(--color-ink)]">
                                  Cheese:
                                </span>{' '}
                                {item.labels?.cheese || item.cheese}
                              </p>
                              <p>
                                <span className="font-semibold text-[var(--color-ink)]">
                                  Vegetables:
                                </span>{' '}
                                {vegLabels.length > 0 ? vegLabels.join(', ') : 'None'}
                              </p>
                            </div>
                          )}

                          <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                            Unit price: ₹{item.unitPrice}
                          </p>
                        </div>
                      </div>

                      {/* Quantity, Line Total & Remove */}
                      <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border)] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <div className="flex items-center gap-3">
                          <div className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              disabled={item.quantity <= 1}
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="p-2 text-[var(--color-ink)] disabled:opacity-40 hover:text-[var(--color-tomato)]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span
                              aria-label="Quantity"
                              className="min-w-[2rem] text-center text-sm font-semibold"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="p-2 text-[var(--color-ink)] hover:text-[var(--color-tomato)]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => removeItem(item.id)}
                            className="rounded-[var(--radius-sm)] p-2 text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-tomato)]/10 hover:text-[var(--color-tomato)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="font-display text-lg font-semibold text-[var(--color-tomato)]">
                          ₹{lineTotal}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Right: Order Summary */}
            <aside className="lg:col-span-4">
              <div className="paper-surface space-y-5 p-6 lg:sticky lg:top-24">
                <div className="border-b border-[var(--color-border)] pb-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-olive)]">
                    Summary
                  </p>
                  <h2 className="font-display text-2xl font-semibold">Order Summary</h2>
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--color-ink-muted)]">Total Pizzas</dt>
                    <dd className="font-semibold text-[var(--color-ink)]">{totalItems}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--color-ink-muted)]">Subtotal (Preview)</dt>
                    <dd className="font-semibold text-[var(--color-ink)]">₹{subtotal}</dd>
                  </div>
                </dl>

                <div className="border-t border-[var(--color-border)] pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[var(--color-ink)]">
                      Estimated Total
                    </span>
                    <span className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
                      ₹{subtotal}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    Final order amount is calculated authoritatively by the backend at order
                    creation.
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <Link to="/checkout" className="btn btn-primary w-full py-3">
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <p className="text-center text-xs text-[var(--color-ink-muted)]">
                    Sign in as a customer to enter your delivery address and place the order.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
