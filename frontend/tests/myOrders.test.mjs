import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import apiClient from '../src/api/client.js';
import { fetchMyOrders } from '../src/api/orderApi.js';
import { getOrderStatusMeta, getPaymentStatusMeta } from '../src/utils/orderStatus.js';

describe('fetchMyOrders API', () => {
  it('1 & 2. passes page/limit params and parses paginated orders cleanly without sensitive Razorpay fields', async () => {
    const originalGet = apiClient.get;
    let capturedParams = null;

    apiClient.get = async (url, config) => {
      assert.equal(url, '/orders/my-orders');
      capturedParams = config?.params;
      return {
        data: {
          success: true,
          count: 1,
          pagination: {
            currentPage: 2,
            totalPages: 3,
            totalOrders: 21,
            limit: 10,
          },
          orders: [
            {
              _id: 'ord_1',
              items: [
                { type: 'menu', name: 'Margherita', quantity: 1, unitPrice: 349, lineTotal: 349 },
              ],
              deliveryAddress: '42 Olive Lane',
              pricing: { subtotal: 349, deliveryFee: 0, totalAmount: 349 },
              payment: { method: 'razorpay', status: 'paid' },
              orderStatus: 'In Kitchen',
              createdAt: '2026-12-02T10:00:00.000Z',
            },
          ],
        },
      };
    };

    try {
      const res = await fetchMyOrders({ page: 2, limit: 10 });
      assert.deepEqual(capturedParams, { page: 2, limit: 10 });
      assert.equal(res.orders.length, 1);
      assert.equal(res.pagination.currentPage, 2);
      assert.equal(res.pagination.totalPages, 3);
      assert.equal(res.pagination.totalOrders, 21);
      assert.equal('razorpaySignature' in res.orders[0].payment, false);
      assert.equal('razorpayPaymentId' in res.orders[0].payment, false);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('3 & 4. handles empty order history cleanly', async () => {
    const originalGet = apiClient.get;
    apiClient.get = async () => ({
      data: {
        success: true,
        count: 0,
        pagination: { currentPage: 1, totalPages: 0, totalOrders: 0, limit: 10 },
        orders: [],
      },
    });

    try {
      const res = await fetchMyOrders({ page: 1, limit: 10 });
      assert.deepEqual(res.orders, []);
      assert.equal(res.pagination.totalOrders, 0);
      assert.equal(res.pagination.totalPages, 0);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('6, 7 & 8. propagates 401 auth, 403 admin-rejection, and 500 API errors', async () => {
    const originalGet = apiClient.get;

    try {
      apiClient.get = async () => {
        const err = new Error('Auth required');
        err.response = { status: 401, data: { message: 'Authorization token is missing' } };
        throw err;
      };
      await assert.rejects(() => fetchMyOrders(), (err) => err.status === 401);

      apiClient.get = async () => {
        const err = new Error('Forbidden');
        err.response = {
          status: 403,
          data: { message: 'Only customers can view their order history' },
        };
        throw err;
      };
      await assert.rejects(() => fetchMyOrders(), (err) => err.status === 403);

      apiClient.get = async () => {
        const err = new Error('Server error');
        err.response = { status: 500, data: { message: 'Internal server error' } };
        throw err;
      };
      await assert.rejects(() => fetchMyOrders(), (err) => err.status === 500);
    } finally {
      apiClient.get = originalGet;
    }
  });
});

describe('Order and payment status mappings', () => {
  it('5. maps exact backend orderStatus and payment.status values', () => {
    assert.equal(getOrderStatusMeta('Order Received').label, 'Order Received');
    assert.equal(getOrderStatusMeta('In Kitchen').label, 'In Kitchen');
    assert.equal(getOrderStatusMeta('Sent to Delivery').label, 'Sent to Delivery');

    assert.equal(getPaymentStatusMeta('paid').displayLabel, 'Paid');
    assert.equal(getPaymentStatusMeta('pending').displayLabel, 'Pending');
    assert.equal(getPaymentStatusMeta('failed').displayLabel, 'Failed');
  });
});
