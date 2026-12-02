import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchInventory, fetchLowStockInventory } from '../../api/adminInventoryApi.js';
import { fetchAdminOrders } from '../../api/adminOrderApi.js';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/order/OrderStatusBadges.jsx';

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="paper-surface h-24 animate-pulse bg-[#E6DDD0]/45 p-5" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="paper-surface h-64 animate-pulse bg-[#E6DDD0]/45 p-6" />
        <div className="paper-surface h-64 animate-pulse bg-[#E6DDD0]/45 p-6" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalInventory: 0,
    lowStockCount: 0,
    totalOrders: 0,
    pendingPaymentOrders: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async (signal) => {
    const [invRes, lowRes, ordersRes, pendingRes] = await Promise.all([
      fetchInventory({ signal }),
      fetchLowStockInventory({ signal }),
      fetchAdminOrders({ page: 1, limit: 5, signal }),
      fetchAdminOrders({ page: 1, limit: 1, paymentStatus: 'pending', signal }),
    ]);

    return {
      stats: {
        totalInventory: invRes.count,
        lowStockCount: lowRes.count,
        totalOrders: ordersRes.pagination.totalOrders,
        pendingPaymentOrders: pendingRes.pagination.totalOrders,
      },
      recentOrders: ordersRes.orders,
      lowStockItems: lowRes.inventory,
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchDashboardData(controller.signal)
      .then((data) => {
        setStats(data.stats);
        setRecentOrders(data.recentOrders);
        setLowStockItems(data.lowStockItems);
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
        setError(err?.message || 'Unable to load operations overview.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [fetchDashboardData]);

  const handleRetry = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardData();
      setStats(data.stats);
      setRecentOrders(data.recentOrders);
      setLowStockItems(data.lowStockItems);
    } catch (err) {
      setError(err?.message || 'Unable to load operations overview.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout
      title="Operations Overview"
      subtitle="Live pantry inventory levels and kitchen order queue."
    >
      {loading && <DashboardSkeleton />}

      {!loading && error && (
        <div
          role="alert"
          className="paper-surface flex flex-col items-center justify-center gap-4 p-8 text-center"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]">
            <AlertCircle className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold">Unable to load dashboard</h2>
            <p className="max-w-md text-sm text-[var(--color-ink-muted)]">{error}</p>
          </div>
          <button type="button" onClick={handleRetry} className="btn btn-primary">
            <RefreshCw className="h-4 w-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-8">
          {/* Summary Figures */}
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="paper-surface p-5">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Inventory Items
              </dt>
              <dd className="mt-2 font-display text-3xl font-semibold text-[var(--color-ink)]">
                {stats.totalInventory}
              </dd>
            </div>

            <div className="paper-surface p-5">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Low-Stock Alerts
              </dt>
              <dd
                className={`mt-2 font-display text-3xl font-semibold ${
                  stats.lowStockCount > 0 ? 'text-[var(--color-tomato)]' : 'text-[var(--color-basil)]'
                }`}
              >
                {stats.lowStockCount}
              </dd>
            </div>

            <div className="paper-surface p-5">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Total Orders
              </dt>
              <dd className="mt-2 font-display text-3xl font-semibold text-[var(--color-ink)]">
                {stats.totalOrders}
              </dd>
            </div>

            <div className="paper-surface p-5">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Pending Payment
              </dt>
              <dd className="mt-2 font-display text-3xl font-semibold text-[var(--color-ink)]">
                {stats.pendingPaymentOrders}
              </dd>
            </div>
          </dl>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recent Orders Ledger */}
            <section className="paper-surface space-y-4 p-6 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                <h2 className="font-display text-xl font-semibold">Recent Orders</h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-basil)] hover:underline"
                >
                  <span>Manage Orders</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <p className="py-4 text-sm text-[var(--color-ink-muted)]">
                  No orders placed yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-border)] text-sm">
                  {recentOrders.map((order) => (
                    <li key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                          #{order._id}
                        </p>
                        <p className="truncate text-xs text-[var(--color-ink-muted)]">
                          {order.user?.name || 'Customer'} · ₹{order.pricing?.totalAmount ?? 0}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PaymentStatusBadge status={order.payment?.status} />
                        <OrderStatusBadge status={order.orderStatus} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Low-Stock Ingredients List */}
            <section className="paper-surface space-y-4 p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                <h2 className="font-display text-xl font-semibold">Low-Stock Pantry</h2>
                <Link
                  to="/admin/inventory"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-basil)] hover:underline"
                >
                  <span>Manage Stock</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {lowStockItems.length === 0 ? (
                <p className="py-4 text-sm text-[var(--color-basil)]">
                  All ingredients are stocked above their thresholds.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-border)] text-sm">
                  {lowStockItems.map((item) => (
                    <li
                      key={item._id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--color-ink)]">
                          {item.name}
                        </p>
                        <p className="text-xs capitalize text-[var(--color-ink-muted)]">
                          {item.category} · Threshold: {item.lowStockThreshold}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-tomato)]/12 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-tomato)]">
                        <AlertTriangle className="h-3 w-3" />
                        {item.stockQuantity} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
