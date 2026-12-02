import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  MapPin,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { fetchMyOrderById } from '../../api/orderApi.js';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/order/OrderStatusBadges.jsx';
import OrderStatusStepper from '../../components/order/OrderStatusStepper.jsx';
import Footer from '../../components/storefront/Footer.jsx';
import Navbar from '../../components/storefront/Navbar.jsx';
import { ORDER_POLL_INTERVAL_MS, startOrderPolling } from '../../utils/orderPolling.js';
import { isFinalOrderStatus } from '../../utils/orderStatus.js';

function formatDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function TrackingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading order details">
      <div className="paper-surface animate-pulse space-y-4 p-6">
        <div className="h-6 w-56 rounded bg-[#E6DDD0]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-20 rounded bg-[#E6DDD0]" />
          <div className="h-20 rounded bg-[#E6DDD0]" />
          <div className="h-20 rounded bg-[#E6DDD0]" />
        </div>
      </div>
      <div className="paper-surface h-48 animate-pulse bg-[#E6DDD0]/40 p-6" />
    </div>
  );
}

export default function OrderTrackingPage() {
  const { id } = useParams();
  const location = useLocation();
  const initialOrder = location.state?.order?._id === id ? location.state.order : null;

  const [order, setOrder] = useState(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [pollWarning, setPollWarning] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!id) {
      return undefined;
    }

    const controller = new AbortController();

    fetchMyOrderById(id, { signal: controller.signal })
      .then((fetched) => {
        setOrder(fetched);
        setError('');
        setErrorStatus(null);
        setPollWarning('');
        setLoading(false);
      })
      .catch((err) => {
        if (
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED'
        ) {
          return;
        }
        setError(err?.message || 'Unable to load order details.');
        setErrorStatus(err?.status ?? null);
        setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  const orderStatus = order?.orderStatus;
  const shouldPoll = Boolean(id && order && !isFinalOrderStatus(orderStatus));

  useEffect(() => {
    if (!shouldPoll) {
      return undefined;
    }

    const stop = startOrderPolling({
      intervalMs: ORDER_POLL_INTERVAL_MS,
      fetchOrder: () => fetchMyOrderById(id),
      onOrder: (updated) => {
        setOrder(updated);
        setPollWarning('');
      },
      onError: () => {
        setPollWarning('Live status refresh paused due to a network issue.');
      },
    });

    return stop;
  }, [id, shouldPoll]);

  const handleManualRefresh = useCallback(async () => {
    if (!id) return;
    setRefreshing(true);
    setPollWarning('');
    if (!order) {
      setLoading(true);
      setError('');
      setErrorStatus(null);
    }

    try {
      const updated = await fetchMyOrderById(id);
      setOrder(updated);
      setError('');
      setErrorStatus(null);
    } catch (err) {
      if (!order) {
        setError(err?.message || 'Unable to load order details.');
        setErrorStatus(err?.status ?? null);
      } else {
        setPollWarning(err?.message || 'Unable to refresh order status right now.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, order]);

  const isNotFound = errorStatus === 404 || errorStatus === 400;

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8 sm:py-14">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-6">
          <div className="space-y-1.5">
            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-basil)] hover:text-[var(--color-tomato)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to My Orders</span>
            </Link>
            <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              Order Tracking
            </h1>
            {id && (
              <p className="font-mono text-xs text-[var(--color-ink-muted)] sm:text-sm">
                Order #{id}
              </p>
            )}
          </div>

          {order && (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleManualRefresh}
              className="btn btn-outline py-2 px-3.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Status'}</span>
            </button>
          )}
        </header>

        {loading && <TrackingSkeleton />}

        {!loading && error && !order && (
          <section
            role="alert"
            className="paper-surface mx-auto max-w-xl space-y-4 p-8 text-center sm:p-10"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]">
              <AlertCircle className="h-6 w-6" />
            </span>
            <h2 className="font-display text-2xl font-semibold">
              {isNotFound ? 'Order not found' : 'Unable to load order'}
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              {isNotFound
                ? 'We could not find this order under your account.'
                : error}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link to="/orders" className="btn btn-outline">
                Back to My Orders
              </Link>
              {!isNotFound && (
                <button type="button" onClick={handleManualRefresh} className="btn btn-primary">
                  <RefreshCw className="h-4 w-4" />
                  <span>Try Again</span>
                </button>
              )}
            </div>
          </section>
        )}

        {!loading && order && (
          <div className="space-y-6">
            {pollWarning && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-cheese)] bg-[var(--color-cheese)]/20 px-4 py-3 text-xs text-[var(--color-ink)]"
              >
                <span>{pollWarning}</span>
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  className="font-semibold text-[var(--color-tomato)] hover:underline"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Status Stepper Card */}
            <section className="paper-surface space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-olive)]">
                    Live Kitchen Progress
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Placed on {formatDateTime(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={order.payment?.status} />
                  <OrderStatusBadge status={order.orderStatus} />
                </div>
              </div>

              <OrderStatusStepper orderStatus={order.orderStatus} />

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[var(--color-olive)]" />
                  {isFinalOrderStatus(order.orderStatus)
                    ? 'Order has been sent for delivery.'
                    : 'Status updates automatically every 10 seconds.'}
                </span>
                {order.updatedAt && (
                  <span>Last updated: {formatDateTime(order.updatedAt)}</span>
                )}
              </div>
            </section>

            {/* Items + Delivery & Pricing */}
            <div className="grid gap-6 lg:grid-cols-12">
              <section className="paper-surface space-y-4 p-6 lg:col-span-7">
                <h2 className="border-b border-[var(--color-border)] pb-3 font-display text-xl font-semibold">
                  Ordered Pizzas
                </h2>

                <ul className="divide-y divide-[var(--color-border)]">
                  {(order.items || []).map((item, idx) => {
                    const isCustom = item.type === 'custom';
                    const vegNames = isCustom
                      ? (item.vegetables || []).map((v) => v?.name || v).filter(Boolean)
                      : [];

                    return (
                      <li
                        key={item._id || `${order._id}-item-${idx}`}
                        className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          {item.pizza?.imageUrl ? (
                            <img
                              src={item.pizza.imageUrl}
                              alt={item.pizza?.name || item.name}
                              className="h-14 w-14 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-parchment)] text-[var(--color-tomato)]">
                              <UtensilsCrossed className="h-5 w-5" />
                            </div>
                          )}

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-[var(--color-ink)]">
                                {item.quantity} × {item.pizza?.name || item.name}
                              </p>
                              <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-parchment)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-ink-muted)]">
                                {isCustom ? 'Custom' : 'Menu'}
                              </span>
                            </div>

                            {isCustom && (
                              <p className="text-xs text-[var(--color-ink-muted)]">
                                {[
                                  item.base?.name,
                                  item.sauce?.name,
                                  item.cheese?.name,
                                  ...vegNames,
                                ]
                                  .filter(Boolean)
                                  .join(', ')}
                              </p>
                            )}

                            <p className="text-xs text-[var(--color-ink-muted)]">
                              Unit price: ₹{item.unitPrice}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 font-semibold text-[var(--color-ink)]">
                          ₹{item.lineTotal}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <aside className="space-y-6 lg:col-span-5">
                <section className="paper-surface space-y-3 p-6">
                  <h2 className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3 font-display text-xl font-semibold">
                    <MapPin className="h-4 w-4 text-[var(--color-tomato)]" />
                    <span>Delivery Address</span>
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                    {order.deliveryAddress}
                  </p>
                </section>

                <section className="paper-surface space-y-4 p-6">
                  <h2 className="border-b border-[var(--color-border)] pb-3 font-display text-xl font-semibold">
                    Payment &amp; Totals
                  </h2>

                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-ink-muted)]">Subtotal</dt>
                      <dd className="font-semibold text-[var(--color-ink)]">
                        ₹{order.pricing?.subtotal ?? 0}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-ink-muted)]">Delivery Fee</dt>
                      <dd className="font-semibold text-[var(--color-ink)]">
                        ₹{order.pricing?.deliveryFee ?? 0}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-[var(--color-border)] pt-3">
                      <dt className="font-semibold text-[var(--color-ink)]">Total Amount</dt>
                      <dd className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
                        ₹{order.pricing?.totalAmount ?? 0}
                      </dd>
                    </div>
                  </dl>

                  {order.payment?.status === 'pending' && (
                    <Link
                      to={`/payment/${order._id}`}
                      state={{ order }}
                      className="btn btn-primary w-full py-2.5"
                    >
                      Complete Payment
                    </Link>
                  )}
                </section>
              </aside>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
