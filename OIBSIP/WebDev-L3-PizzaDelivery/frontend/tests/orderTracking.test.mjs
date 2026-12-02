import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import apiClient from '../src/api/client.js';
import { fetchMyOrderById } from '../src/api/orderApi.js';
import { startOrderPolling } from '../src/utils/orderPolling.js';
import { getOrderStageStates, isFinalOrderStatus } from '../src/utils/orderStatus.js';

describe('fetchMyOrderById API', () => {
  it('1. returns order details for valid order ID', async () => {
    const originalGet = apiClient.get;
    apiClient.get = async (url) => {
      assert.equal(url, '/orders/my-orders/ord_abc');
      return {
        data: {
          success: true,
          order: {
            _id: 'ord_abc',
            deliveryAddress: '42 Olive Lane',
            orderStatus: 'In Kitchen',
            payment: { method: 'razorpay', status: 'paid' },
            pricing: { subtotal: 349, deliveryFee: 0, totalAmount: 349 },
            items: [{ type: 'menu', name: 'Margherita', quantity: 1, lineTotal: 349 }],
          },
        },
      };
    };

    try {
      const order = await fetchMyOrderById('ord_abc');
      assert.equal(order._id, 'ord_abc');
      assert.equal(order.orderStatus, 'In Kitchen');
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('2 & 8. handles 400 invalid ID, 404 not found, and 500 network/server errors', async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = async () => {
        const err = new Error('Invalid order ID');
        err.response = { status: 400, data: { message: 'Invalid order ID' } };
        throw err;
      };
      await assert.rejects(() => fetchMyOrderById('bad-id'), (err) => err.status === 400);

      apiClient.get = async () => {
        const err = new Error('Order not found');
        err.response = { status: 404, data: { message: 'Order not found' } };
        throw err;
      };
      await assert.rejects(() => fetchMyOrderById('missing'), (err) => err.status === 404);

      apiClient.get = async () => {
        const err = new Error('Network error');
        err.response = { status: 500, data: { message: 'Internal server error' } };
        throw err;
      };
      await assert.rejects(() => fetchMyOrderById('ord_1'), (err) => err.status === 500);
    } finally {
      apiClient.get = originalGet;
    }
  });
});

describe('Order progress stage mapping', () => {
  it('3 & 4. maps Order Received, In Kitchen, and Sent to Delivery stages accurately', () => {
    assert.deepEqual(
      getOrderStageStates('Order Received').map((s) => [s.status, s.state]),
      [
        ['Order Received', 'current'],
        ['In Kitchen', 'upcoming'],
        ['Sent to Delivery', 'upcoming'],
      ]
    );

    assert.deepEqual(
      getOrderStageStates('In Kitchen').map((s) => [s.status, s.state]),
      [
        ['Order Received', 'completed'],
        ['In Kitchen', 'current'],
        ['Sent to Delivery', 'upcoming'],
      ]
    );

    assert.deepEqual(
      getOrderStageStates('Sent to Delivery').map((s) => [s.status, s.state]),
      [
        ['Order Received', 'completed'],
        ['In Kitchen', 'completed'],
        ['Sent to Delivery', 'completed'],
      ]
    );

    assert.equal(isFinalOrderStatus('Order Received'), false);
    assert.equal(isFinalOrderStatus('In Kitchen'), false);
    assert.equal(isFinalOrderStatus('Sent to Delivery'), true);
  });
});

describe('Order polling lifecycle', () => {
  it('5, 6, 7 & 8. refreshes order data, stops at Sent to Delivery, cleans up interval, and handles errors', async () => {
    let scheduledFn = null;
    let clearedId = null;
    const statuses = ['In Kitchen', new Error('Temporary network error'), 'Sent to Delivery'];
    let callIdx = 0;
    const receivedOrders = [];
    const receivedErrors = [];

    const stop = startOrderPolling({
      intervalMs: 10000,
      setIntervalFn: (fn) => {
        scheduledFn = fn;
        return 42;
      },
      clearIntervalFn: (id) => {
        clearedId = id;
      },
      fetchOrder: async () => {
        const next = statuses[callIdx++];
        if (next instanceof Error) throw next;
        return { _id: 'ord_1', orderStatus: next };
      },
      onOrder: (o) => receivedOrders.push(o.orderStatus),
      onError: (e) => receivedErrors.push(e.message),
    });

    await scheduledFn(); // In Kitchen
    await scheduledFn(); // Error handled gracefully
    await scheduledFn(); // Sent to Delivery -> auto-stops & clears timer 42

    assert.deepEqual(receivedOrders, ['In Kitchen', 'Sent to Delivery']);
    assert.deepEqual(receivedErrors, ['Temporary network error']);
    assert.equal(clearedId, 42);

    // Calling stop() manually on an active timer also clears it
    let clearedManual = null;
    const stopManual = startOrderPolling({
      setIntervalFn: () => 99,
      clearIntervalFn: (id) => {
        clearedManual = id;
      },
      fetchOrder: async () => ({ _id: 'ord_1', orderStatus: 'Order Received' }),
    });
    stopManual();
    assert.equal(clearedManual, 99);
    stop();
  });
});
