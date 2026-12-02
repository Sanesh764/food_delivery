import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { fetchAdminOrders, updateAdminOrderStatus } from '../../api/adminOrderApi.js';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/order/OrderStatusBadges.jsx';
import { canAdvanceOrderStatus, getNextOrderStatus } from '../../utils/adminHelpers.js';
import { ORDER_STAGES } from '../../utils/orderStatus.js';

const PAGE_LIMIT = 20;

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

export default function AdminOrderManagementPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    totalOrders: 0,
    limit: PAGE_LIMIT,
  });
  const [page, setPage] = useState(1);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    fetchAdminOrders({
      page,
      limit: PAGE_LIMIT,
      orderStatus: orderStatusFilter || undefined,
      paymentStatus: paymentStatusFilter || undefined,
      signal: controller.signal,
    })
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
        setError(err?.message || 'Unable to load orders.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [page, orderStatusFilter, paymentStatusFilter]);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminOrders({
        page,
        limit: PAGE_LIMIT,
        orderStatus: orderStatusFilter || undefined,
        paymentStatus: paymentStatusFilter || undefined,
      });
      setOrders(res.orders);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [page, orderStatusFilter, paymentStatusFilter]);

  const handleAdvanceStatus = async (order) => {
    const nextStatus = getNextOrderStatus(order.orderStatus);
    if (!nextStatus || !canAdvanceOrderStatus(order)) return;

    setUpdatingOrderId(order._id);
    setActionError('');
    setActionMessage('');

    try {
      const updated = await updateAdminOrderStatus(order._id, nextStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === order._id
            ? {
                ...o,
                orderStatus: updated.orderStatus,
                payment: updated.payment || o.payment,
                updatedAt: updated.updatedAt,
              }
            : o
        )
      );
      setActionMessage(`Order #${order._id} moved to "${updated.orderStatus}".`);
    } catch (err) {
      setActionError(err?.message || 'Unable to update order status.');
    } finally {
      setUpdatingOrderId('');
    }
  };

  return (
    <AdminLayout
      title="Order Management"
      subtitle="Review customer orders, filter by payment or kitchen stage, and advance paid orders sequentially."
    >
      {actionMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 px-4 py-3 text-sm text-[var(--color-basil)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 px-4 py-3 text-sm text-[var(--color-tomato)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <section className="paper-surface flex flex-wrap items-end justify-between gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="filter-order-status" className="input-label">
              Order Status
            </label>
            <select
              id="filter-order-status"
              value={orderStatusFilter}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setOrderStatusFilter(e.target.value);
              }}
              className="input-field py-2 text-sm"
            >
              <option value="">All Order Statuses</option>
              {ORDER_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-payment-status" className="input-label">
              Payment Status
            </label>
            <select
              id="filter-payment-status"
              value={paymentStatusFilter}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setPaymentStatusFilter(e.target.value);
              }}
              className="input-field py-2 text-sm"
            >
              <option value="">All Payment Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-olive)]">
            {pagination.totalOrders} Orders
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={handleRefresh}
            className="btn btn-outline py-2 px-3.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {loading && (
        <div className="paper-surface h-64 animate-pulse bg-[#E6DDD0]/45 p-6" aria-busy="true" />
      )}

      {!loading && error && (
        <div role="alert" className="paper-surface space-y-3 p-8 text-center">
          <p className="font-display text-xl font-semibold">Unable to load orders</p>
          <p className="text-sm text-[var(--color-ink-muted)]">{error}</p>
          <button type="button" onClick={handleRefresh} className="btn btn-primary">
            <RefreshCw className="h-4 w-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="paper-surface p-8 text-center text-sm text-[var(--color-ink-muted)]">
          No orders match the selected filters.
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="space-y-6">
          <ul className="space-y-4">
            {orders.map((order) => {
              const nextStatus = getNextOrderStatus(order.orderStatus);
              const isPaid = order.payment?.status === 'paid';
              const isFinal = order.orderStatus === 'Sent to Delivery';
              const isUpdating = updatingOrderId === order._id;

              return (
                <li key={order._id} className="paper-surface space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                        Order #{order._id}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {order.user
                          ? `${order.user.name} (${order.user.email})`
                          : 'Customer account unavailable'}{' '}
                        · {formatOrderDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <PaymentStatusBadge status={order.payment?.status} />
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>
                  </div>

                  {/* Items & Address */}
                  <div className="grid gap-4 text-sm sm:grid-cols-12">
                    <div className="space-y-1.5 sm:col-span-7">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-olive)]">
                        Items
                      </p>
                      <ul className="space-y-1">
                        {(order.items || []).map((item, idx) => {
                          const vegNames =
                            item.type === 'custom'
                              ? (item.vegetables || []).map((v) => v?.name || v).filter(Boolean)
                              : [];
                          return (
                            <li key={item._id || `${order._id}-it-${idx}`}>
                              <span className="font-semibold">
                                {item.quantity} × {item.pizza?.name || item.name}
                              </span>
                              {item.type === 'custom' && (
                                <span className="block text-xs text-[var(--color-ink-muted)]">
                                  {[
                                    item.base?.name,
                                    item.sauce?.name,
                                    item.cheese?.name,
                                    ...vegNames,
                                  ]
                                    .filter(Boolean)
                                    .join(', ')}
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="space-y-1 sm:col-span-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-olive)]">
                        Delivery Address
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                        {order.deliveryAddress}
                      </p>
                      <p className="pt-1 font-display text-lg font-semibold text-[var(--color-tomato)]">
                        Total: ₹{order.pricing?.totalAmount ?? 0}
                      </p>
                    </div>
                  </div>

                  {/* Status Transition Action */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
                    <span className="text-xs text-[var(--color-ink-muted)]">
                      {!isPaid
                        ? 'Payment must be paid before advancing kitchen status.'
                        : isFinal
                          ? 'Final delivery stage reached.'
                          : `Next stage: ${nextStatus}`}
                    </span>

                    {!isFinal && (
                      <button
                        type="button"
                        disabled={!isPaid || isUpdating}
                        onClick={() => handleAdvanceStatus(order)}
                        className="btn btn-secondary py-2 px-4 text-xs"
                      >
                        {isUpdating ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Updating...</span>
                          </>
                        ) : (
                          <>
                            <span>Move to {nextStatus}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
            disabled={loading}
          />
        </div>
      )}
    </AdminLayout>
  );
}
