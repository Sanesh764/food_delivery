import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Flame,
  RefreshCw,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchMyOrders } from '../../api/orderApi.js';
import Pagination from '../../components/common/Pagination.jsx';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/order/OrderStatusBadges.jsx';
import Footer from '../../components/storefront/Footer.jsx';
import Navbar from '../../components/storefront/Navbar.jsx';

const PAGE_LIMIT = 10;

function parsePageParam(raw) {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 1 ? num : 1;
}

function formatOrderDate(iso) {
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

function OrdersSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading orders">
      {[1, 2, 3].map((idx) => (
        <div key={idx} className="paper-surface animate-pulse space-y-4 p-6">
          <div className="flex justify-between gap-4">
            <div className="h-5 w-48 rounded bg-[#E6DDD0]" />
            <div className="h-5 w-32 rounded bg-[#E6DDD0]" />
          </div>
          <div className="h-4 w-3/4 rounded bg-[#E6DDD0]" />
          <div className="h-4 w-1/2 rounded bg-[#E6DDD0]" />
        </div>
      ))}
    </div>
  );
}

export default function MyOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parsePageParam(searchParams.get('page'));

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    totalOrders: 0,
    limit: PAGE_LIMIT,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    fetchMyOrders({ page: currentPage, limit: PAGE_LIMIT, signal: controller.signal })
      .then((res) => {
        setOrders(res.orders);
        setPagination(res.pagination);
        setError('');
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
        setError(err?.message || 'Unable to load your order history.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [currentPage]);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchMyOrders({ page: currentPage, limit: PAGE_LIMIT });
      setOrders(res.orders);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || 'Unable to load your order history.');
    } finally {
      setLoading(false);
    }
  }, [currentPage]);

  const handlePageChange = (nextPage) => {
    setLoading(true);
    setSearchParams({ page: String(nextPage) });
  };

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8 sm:py-14">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-6">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-basil)]">
              <ClipboardList className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
              Customer Ledger
            </p>
            <h1 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
              My Orders
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Track your wood-fired pizzas from kitchen preparation to dispatch.
            </p>
          </div>

          {!loading && !error && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
              {pagination.totalOrders} {pagination.totalOrders === 1 ? 'Order' : 'Orders'} Total
            </p>
          )}
        </header>

        {loading && <OrdersSkeleton />}

        {!loading && error && (
          <div
            role="alert"
            className="paper-surface flex flex-col items-center justify-center gap-4 p-8 text-center sm:p-12"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]">
              <AlertCircle className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold">Unable to load orders</h2>
              <p className="max-w-md text-sm text-[var(--color-ink-muted)]">{error}</p>
            </div>
            <button type="button" onClick={handleRetry} className="btn btn-primary">
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <section className="paper-surface mx-auto max-w-2xl px-6 py-14 text-center sm:px-10">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-[var(--color-border)] bg-[var(--color-parchment)]">
              <Flame className="h-10 w-10 text-[var(--color-tomato)]" />
            </div>
            <h2 className="mt-6 font-display text-2xl font-semibold sm:text-3xl">
              No orders on your ledger yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Once you place your first order, you can follow every stage here—from oven
              preparation to delivery.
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
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="space-y-6">
            <ul className="space-y-5">
              {orders.map((order) => (
                <li key={order._id} className="paper-surface space-y-4 p-5 sm:p-6">
                  {/* Top Row: ID, Date, Badges */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                        Order #{order._id}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {formatOrderDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <PaymentStatusBadge status={order.payment?.status} />
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>
                  </div>

                  {/* Ordered Items */}
                  <ul className="space-y-2.5 text-sm">
                    {(order.items || []).map((item, idx) => {
                      const isCustom = item.type === 'custom';
                      const vegNames = isCustom
                        ? (item.vegetables || [])
                            .map((v) => v?.name || v)
                            .filter(Boolean)
                        : [];

                      return (
                        <li
                          key={item._id || `${order._id}-item-${idx}`}
                          className="flex flex-wrap items-start justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[var(--color-ink)]">
                                {item.quantity} × {item.pizza?.name || item.name}
                              </span>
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
                          </div>

                          <span className="shrink-0 font-medium text-[var(--color-ink)]">
                            ₹{item.lineTotal}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Footer: Pricing & Track Action */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-4">
                    <div className="space-y-0.5 text-xs text-[var(--color-ink-muted)]">
                      <p>
                        Subtotal: <span className="font-semibold text-[var(--color-ink)]">₹{order.pricing?.subtotal ?? 0}</span>
                        {' · '}
                        Total:{' '}
                        <span className="font-display text-base font-semibold text-[var(--color-tomato)]">
                          ₹{order.pricing?.totalAmount ?? 0}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {order.payment?.status === 'pending' && (
                        <Link
                          to={`/payment/${order._id}`}
                          state={{ order }}
                          className="btn btn-secondary py-2 px-3.5 text-xs"
                        >
                          Complete Payment
                        </Link>
                      )}
                      <Link
                        to={`/orders/${order._id}`}
                        state={{ order }}
                        className="btn btn-outline py-2 px-3.5 text-xs"
                      >
                        <span>Track Order</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
              disabled={loading}
            />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
