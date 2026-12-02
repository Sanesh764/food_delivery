import apiClient from './client.js';

function extractAdminOrderError(err, fallbackMessage) {
  const message = err?.response?.data?.message || err?.message || fallbackMessage;
  const error = new Error(message);
  error.status = err?.response?.status ?? null;
  error.data = err?.response?.data ?? null;
  return error;
}

/**
 * Fetch paginated orders for admin operations.
 * GET /api/orders/admin/all
 */
export async function fetchAdminOrders({
  page = 1,
  limit = 20,
  orderStatus,
  paymentStatus,
  signal,
} = {}) {
  try {
    const params = { page, limit };
    if (orderStatus) params.orderStatus = orderStatus;
    if (paymentStatus) params.paymentStatus = paymentStatus;

    const response = await apiClient.get('/orders/admin/all', { params, signal });
    const data = response.data;

    if (
      !data ||
      data.success !== true ||
      !Array.isArray(data.orders) ||
      !data.pagination
    ) {
      throw new Error(data?.message || 'Unexpected response from admin orders API');
    }

    return {
      count: data.count ?? data.orders.length,
      pagination: {
        currentPage: data.pagination.currentPage ?? page,
        totalPages: data.pagination.totalPages ?? 0,
        totalOrders: data.pagination.totalOrders ?? data.orders.length,
        limit: data.pagination.limit ?? limit,
      },
      orders: data.orders,
    };
  } catch (err) {
    throw extractAdminOrderError(err, 'Unable to load admin orders.');
  }
}

/**
 * Sequentially advance order status (admin only).
 * PATCH /api/orders/admin/:id/status
 */
export async function updateAdminOrderStatus(orderId, orderStatus) {
  try {
    const response = await apiClient.patch(`/orders/admin/${orderId}/status`, {
      orderStatus,
    });
    const data = response.data;

    if (!data || data.success !== true || !data.order?._id) {
      throw new Error(data?.message || 'Unexpected response updating order status');
    }

    return data.order;
  } catch (err) {
    throw extractAdminOrderError(err, 'Unable to update order status.');
  }
}
