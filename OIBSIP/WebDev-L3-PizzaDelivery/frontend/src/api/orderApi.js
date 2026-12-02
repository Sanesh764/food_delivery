import apiClient from './client.js';

function extractOrderApiError(err, fallbackMessage) {
  const message = err?.response?.data?.message || err?.message || fallbackMessage;
  const error = new Error(message);
  error.status = err?.response?.status ?? null;
  error.data = err?.response?.data ?? null;
  return error;
}

/**
 * Create a new customer order via POST /api/orders.
 * Returns { success, message, order }.
 */
export async function createOrder(orderData) {
  try {
    const response = await apiClient.post('/orders', orderData);
    const data = response.data;

    if (!data || data.success !== true || !data.order?._id) {
      throw new Error(data?.message || 'Unexpected response from order creation API');
    }

    return {
      success: true,
      message: data.message,
      order: data.order,
    };
  } catch (err) {
    throw extractOrderApiError(err, 'Unable to create order. Please try again.');
  }
}

/**
 * Fetch paginated order history for the authenticated customer.
 * GET /api/orders/my-orders?page=1&limit=10
 */
export async function fetchMyOrders({ page = 1, limit = 10, signal } = {}) {
  try {
    const response = await apiClient.get('/orders/my-orders', {
      params: { page, limit },
      signal,
    });
    const data = response.data;

    if (
      !data ||
      data.success !== true ||
      !Array.isArray(data.orders) ||
      !data.pagination ||
      typeof data.pagination !== 'object'
    ) {
      throw new Error(data?.message || 'Unexpected response from order history API');
    }

    return {
      orders: data.orders,
      pagination: {
        currentPage: data.pagination.currentPage ?? page,
        totalPages: data.pagination.totalPages ?? 0,
        totalOrders: data.pagination.totalOrders ?? data.orders.length,
        limit: data.pagination.limit ?? limit,
      },
      count: data.count ?? data.orders.length,
    };
  } catch (err) {
    throw extractOrderApiError(err, 'Unable to load your orders. Please try again.');
  }
}

/**
 * Fetch a single order belonging to the authenticated customer.
 * GET /api/orders/my-orders/:id
 */
export async function fetchMyOrderById(orderId, { signal } = {}) {
  try {
    const response = await apiClient.get(`/orders/my-orders/${orderId}`, { signal });
    const data = response.data;

    if (!data || data.success !== true || !data.order?._id) {
      throw new Error(data?.message || 'Unexpected response from order details API');
    }

    return data.order;
  } catch (err) {
    throw extractOrderApiError(err, 'Unable to load order details. Please try again.');
  }
}
