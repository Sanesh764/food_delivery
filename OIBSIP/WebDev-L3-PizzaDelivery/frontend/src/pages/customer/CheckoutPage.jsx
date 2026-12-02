import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Flame,
  Loader2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { createOrder } from '../../api/orderApi.js';
import Footer from '../../components/storefront/Footer.jsx';
import Navbar from '../../components/storefront/Navbar.jsx';
import { useAuth } from '../../context/useAuth.js';
import { useCart } from '../../context/useCart.js';
import { getLineTotal } from '../../utils/cartStorage.js';
import { buildCreateOrderPayload } from '../../utils/orderMapper.js';

export default function CheckoutPage() {
  const { items, totalItems, subtotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const inFlightRef = useRef(false);

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  const validateAddress = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Delivery address is required.';
    }
    if (trimmed.length < 5) {
      return 'Please enter a complete delivery address (at least 5 characters).';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlightRef.current || submitting) {
      return;
    }

    const addressError = validateAddress(deliveryAddress);
    if (addressError) {
      setError(addressError);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setError('');

    try {
      const payload = buildCreateOrderPayload(deliveryAddress, items);
      const result = await createOrder(payload);

      // Preserve cart until payment is successfully finalized in the next step.
      navigate(`/payment/${result.order._id}`, {
        replace: true,
        state: { order: result.order },
      });
    } catch (err) {
      setError(err?.message || 'Unable to place your order. Please try again.');
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 sm:py-14">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-6">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-basil)]">
              <Flame className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
              Kitchen Dispatch
            </p>
            <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              Checkout
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Confirm your delivery address to create your order with the kitchen.
            </p>
          </div>

          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink)] hover:text-[var(--color-tomato)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Cart</span>
          </Link>
        </header>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Delivery Address Form */}
          <section className="lg:col-span-7">
            <form onSubmit={handleSubmit} noValidate className="paper-surface space-y-6 p-6 sm:p-8">
              <div className="border-b border-[var(--color-border)] pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-olive)]">
                  Step 1 · Delivery Details
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold">Where should we deliver?</h2>
                {user?.name && (
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Ordering as <span className="font-semibold text-[var(--color-ink)]">{user.name}</span> ({user.email})
                  </p>
                )}
              </div>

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
                <label htmlFor="checkout-address" className="input-label">
                  Delivery Address
                </label>
                <div className="relative">
                  <textarea
                    id="checkout-address"
                    name="deliveryAddress"
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Flat No., Street, Landmark, City, PIN"
                    className="input-field resize-none pl-10"
                    disabled={submitting}
                    required
                  />
                  <MapPin className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--color-olive)]" />
                </div>
                <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                  Include apartment or gate instructions so our rider can reach you while the crust is crisp.
                </p>
              </div>

              <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] p-3.5 text-xs text-[var(--color-ink-muted)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-basil)]" />
                <span>
                  Your order total and ingredient availability are verified by the backend when
                  you submit. Your cart remains saved until payment is finalized.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-full py-3"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating Order...</span>
                  </>
                ) : (
                  <span>Create Order &amp; Continue</span>
                )}
              </button>
            </form>
          </section>

          {/* Right: Order Item Summary */}
          <aside className="lg:col-span-5">
            <div className="paper-surface space-y-5 p-6 lg:sticky lg:top-24">
              <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-olive)]">
                    Order Summary
                  </p>
                  <h2 className="font-display text-2xl font-semibold">
                    {totalItems} {totalItems === 1 ? 'Pizza' : 'Pizzas'}
                  </h2>
                </div>
                <span className="font-display text-xl font-semibold text-[var(--color-tomato)]">
                  ₹{subtotal}
                </span>
              </div>

              <ul className="divide-y divide-[var(--color-border)] text-sm">
                {items.map((item) => {
                  const isCustom = item.type === 'custom';
                  const vegLabels = isCustom
                    ? item.labels?.vegetables?.length
                      ? item.labels.vegetables
                      : item.vegetables || []
                    : [];

                  return (
                    <li key={item.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-semibold text-[var(--color-ink)]">
                          {item.quantity} × {item.name}
                        </p>
                        <span className="shrink-0 font-semibold text-[var(--color-ink)]">
                          ₹{getLineTotal(item)}
                        </span>
                      </div>

                      {isCustom && (
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          {item.labels?.base || item.base}, {item.labels?.sauce || item.sauce},{' '}
                          {item.labels?.cheese || item.cheese}
                          {vegLabels.length > 0 ? `, ${vegLabels.join(', ')}` : ''}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-[var(--color-border)] pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-[var(--color-ink)]">
                    Estimated Subtotal
                  </span>
                  <span className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
                    ₹{subtotal}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                  Authoritative pricing is returned by the server upon order creation.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
