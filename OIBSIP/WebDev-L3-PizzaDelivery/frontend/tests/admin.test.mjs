import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createInventoryItem,
  fetchInventory,
  fetchLowStockInventory,
  updateInventoryStock,
} from '../src/api/adminInventoryApi.js';
import { fetchAdminOrders, updateAdminOrderStatus } from '../src/api/adminOrderApi.js';
import apiClient from '../src/api/client.js';
import {
  canAdvanceOrderStatus,
  filterInventoryItems,
  getNextOrderStatus,
  isLowStock,
} from '../src/utils/adminHelpers.js';

describe('Admin Dashboard & Inventory APIs', () => {
  it('1, 2, 3 & 5. loads inventory, low-stock items, and admin orders cleanly', async () => {
    const originalGet = apiClient.get;
    apiClient.get = async (url, config) => {
      if (url === '/inventory') {
        return {
          data: {
            success: true,
            count: 2,
            inventory: [
              { _id: 'i1', name: 'Sourdough', category: 'base', stockQuantity: 100, lowStockThreshold: 20, price: 140, isAvailable: true },
              { _id: 'i2', name: 'Basil', category: 'vegetable', stockQuantity: 5, lowStockThreshold: 20, price: 30, isAvailable: true },
            ],
          },
        };
      }
      if (url === '/inventory/low-stock') {
        return {
          data: {
            success: true,
            count: 1,
            inventory: [
              { _id: 'i2', name: 'Basil', category: 'vegetable', stockQuantity: 5, lowStockThreshold: 20, price: 30, isAvailable: true },
            ],
          },
        };
      }
      if (url === '/orders/admin/all') {
        return {
          data: {
            success: true,
            count: 1,
            pagination: {
              currentPage: config?.params?.page ?? 1,
              totalPages: 1,
              totalOrders: config?.params?.paymentStatus === 'pending' ? 1 : 3,
              limit: config?.params?.limit ?? 20,
            },
            orders: [
              {
                _id: 'o1',
                user: { _id: 'u1', name: 'Marco', email: 'marco@example.com' },
                items: [],
                deliveryAddress: '42 Olive Lane',
                pricing: { subtotal: 349, deliveryFee: 0, totalAmount: 349 },
                payment: { method: 'razorpay', status: 'paid' },
                orderStatus: 'Order Received',
              },
            ],
          },
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    try {
      const inv = await fetchInventory();
      const low = await fetchLowStockInventory();
      const orders = await fetchAdminOrders({ page: 1, limit: 5 });
      const pending = await fetchAdminOrders({ page: 1, limit: 1, paymentStatus: 'pending' });

      assert.equal(inv.count, 2);
      assert.equal(low.count, 1);
      assert.equal(orders.pagination.totalOrders, 3);
      assert.equal(pending.pagination.totalOrders, 1);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('4 & 16. propagates API errors safely for dashboard and orders', async () => {
    const originalGet = apiClient.get;
    apiClient.get = async () => {
      const err = new Error('Forbidden');
      err.response = { status: 403, data: { message: 'Access denied. Admin privileges required.' } };
      throw err;
    };

    try {
      await assert.rejects(() => fetchInventory(), (e) => e.status === 403);
      await assert.rejects(() => fetchAdminOrders(), (e) => e.status === 403);
    } finally {
      apiClient.get = originalGet;
    }
  });
});

describe('Inventory filtering, low-stock detection, and mutations', () => {
  const items = [
    { _id: '1', name: 'Sourdough Base', category: 'base', stockQuantity: 100, lowStockThreshold: 20 },
    { _id: '2', name: 'San Marzano Sauce', category: 'sauce', stockQuantity: 10, lowStockThreshold: 20 },
    { _id: '3', name: 'Sweet Basil', category: 'vegetable', stockQuantity: 20, lowStockThreshold: 20 },
  ];

  it('6 & 10. detects low stock (< threshold) and filters by category, lowStockOnly, and search', () => {
    assert.equal(isLowStock(items[0]), false);
    assert.equal(isLowStock(items[1]), true);
    assert.equal(isLowStock(items[2]), false); // equal to threshold is NOT low stock

    assert.equal(filterInventoryItems(items, { category: 'sauce' }).length, 1);
    assert.equal(filterInventoryItems(items, { lowStockOnly: true }).length, 1);
    assert.equal(filterInventoryItems(items, { search: 'basil' }).length, 1);
  });

  it('7, 8 & 9. calls PATCH /inventory/:id/stock and POST /inventory with expected payloads', async () => {
    const originalPatch = apiClient.patch;
    const originalPost = apiClient.post;

    apiClient.patch = async (url, body) => {
      assert.equal(url, '/inventory/item_1/stock');
      assert.deepEqual(body, { stockQuantity: 75 });
      return {
        data: {
          success: true,
          inventory: { _id: 'item_1', name: 'Basil', stockQuantity: 75, lowStockThreshold: 20 },
        },
      };
    };

    apiClient.post = async (url, body) => {
      assert.equal(url, '/inventory');
      assert.deepEqual(body, {
        name: 'Truffle Oil',
        category: 'sauce',
        stockQuantity: 40,
        price: 90,
        lowStockThreshold: 15,
        isAvailable: true,
      });
      return {
        data: {
          success: true,
          inventory: { _id: 'item_2', ...body },
        },
      };
    };

    try {
      const updated = await updateInventoryStock('item_1', 75);
      assert.equal(updated.stockQuantity, 75);

      const created = await createInventoryItem({
        name: 'Truffle Oil',
        category: 'sauce',
        stockQuantity: 40,
        price: 90,
        lowStockThreshold: 15,
        isAvailable: true,
      });
      assert.equal(created._id, 'item_2');
    } finally {
      apiClient.patch = originalPatch;
      apiClient.post = originalPost;
    }
  });
});

describe('Admin Order Management & sequential status rules', () => {
  it('11 & 12. passes pagination, orderStatus, and paymentStatus filters to GET /orders/admin/all', async () => {
    const originalGet = apiClient.get;
    let capturedParams = null;

    apiClient.get = async (url, config) => {
      assert.equal(url, '/orders/admin/all');
      capturedParams = config?.params;
      return {
        data: {
          success: true,
          count: 0,
          pagination: { currentPage: 2, totalPages: 2, totalOrders: 25, limit: 20 },
          orders: [],
        },
      };
    };

    try {
      const res = await fetchAdminOrders({
        page: 2,
        limit: 20,
        orderStatus: 'In Kitchen',
        paymentStatus: 'paid',
      });
      assert.deepEqual(capturedParams, {
        page: 2,
        limit: 20,
        orderStatus: 'In Kitchen',
        paymentStatus: 'paid',
      });
      assert.equal(res.pagination.currentPage, 2);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('13, 14 & 15. enforces paid-only sequential status transitions and blocks final status', async () => {
    assert.equal(getNextOrderStatus('Order Received'), 'In Kitchen');
    assert.equal(getNextOrderStatus('In Kitchen'), 'Sent to Delivery');
    assert.equal(getNextOrderStatus('Sent to Delivery'), null);

    assert.equal(
      canAdvanceOrderStatus({ orderStatus: 'Order Received', payment: { status: 'pending' } }),
      false
    );
    assert.equal(
      canAdvanceOrderStatus({ orderStatus: 'Order Received', payment: { status: 'failed' } }),
      false
    );
    assert.equal(
      canAdvanceOrderStatus({ orderStatus: 'Order Received', payment: { status: 'paid' } }),
      true
    );
    assert.equal(
      canAdvanceOrderStatus({ orderStatus: 'Sent to Delivery', payment: { status: 'paid' } }),
      false
    );

    const originalPatch = apiClient.patch;
    apiClient.patch = async (url, body) => {
      assert.equal(url, '/orders/admin/ord_9/status');
      assert.deepEqual(body, { orderStatus: 'In Kitchen' });
      return {
        data: {
          success: true,
          order: { _id: 'ord_9', orderStatus: 'In Kitchen', payment: { status: 'paid' } },
        },
      };
    };

    try {
      const updated = await updateAdminOrderStatus('ord_9', 'In Kitchen');
      assert.equal(updated.orderStatus, 'In Kitchen');
    } finally {
      apiClient.patch = originalPatch;
    }
  });
});
