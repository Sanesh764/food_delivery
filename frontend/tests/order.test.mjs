import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, describe, it } from 'node:test';
import { buildCreateOrderPayload } from '../src/utils/orderMapper.js';

const require = createRequire('file:///C:/Users/ASUS/Desktop/food_delivery/backend/package.json');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config({ path: 'C:/Users/ASUS/Desktop/food_delivery/backend/.env' });

// Minimal localStorage/window polyfill for client.js
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
globalThis.window = { dispatchEvent: () => {} };
globalThis.Event = class Event {
  constructor(type) {
    this.type = type;
  }
};

const { default: apiClient } = await import('../src/api/client.js');
const { createOrder } = await import('../src/api/orderApi.js');
const { loginUser } = await import('../src/api/authApi.js');
const { writeAuthStorage, clearAuthStorage } = await import('../src/utils/authStorage.js');

apiClient.defaults.baseURL = 'http://localhost:8080/api';

describe('Order payload mapping', () => {
  it('validates delivery address and non-empty cart', () => {
    assert.throws(() => buildCreateOrderPayload('   ', [{ type: 'menu', pizza: 'abc', quantity: 1 }]), /Delivery address/);
    assert.throws(() => buildCreateOrderPayload('42 Olive Lane', []), /at least one item/);
  });

  it('maps menu and custom cart items without client-side price fields', () => {
    const cartItems = [
      {
        id: 'menu:65f000000000000000000001',
        type: 'menu',
        pizza: '65f000000000000000000001',
        name: 'Margherita',
        quantity: 2,
        unitPrice: 99999, // tampered local price must never be sent
      },
      {
        id: 'custom:b1:s1:c1:v1,v2',
        type: 'custom',
        base: '65f000000000000000000011',
        sauce: '65f000000000000000000012',
        cheese: '65f000000000000000000013',
        vegetables: ['65f000000000000000000014', '65f000000000000000000015'],
        labels: { base: 'Sourdough' },
        quantity: 1,
        unitPrice: 1,
      },
    ];

    const payload = buildCreateOrderPayload('  42 Olive Grove Lane, Bengaluru  ', cartItems);
    assert.equal(payload.deliveryAddress, '42 Olive Grove Lane, Bengaluru');
    assert.equal(payload.items.length, 2);

    assert.deepEqual(payload.items[0], {
      type: 'menu',
      pizza: '65f000000000000000000001',
      quantity: 2,
    });
    assert.equal('unitPrice' in payload.items[0], false);

    assert.deepEqual(payload.items[1], {
      type: 'custom',
      base: '65f000000000000000000011',
      sauce: '65f000000000000000000012',
      cheese: '65f000000000000000000013',
      vegetables: ['65f000000000000000000014', '65f000000000000000000015'],
      quantity: 1,
    });
    assert.equal('unitPrice' in payload.items[1], false);
    assert.equal('labels' in payload.items[1], false);
  });
});

describe('Order API integration (live backend)', () => {
  const testEmail = `order_test_${Date.now()}@example.com`;
  const testPassword = 'Password123!';
  const createdOrderIds = [];
  let createdUserId = null;

  after(async () => {
    clearAuthStorage();
    if (process.env.MONGODB_URL) {
      await mongoose.connect(process.env.MONGODB_URL);
      const Order = (await import('file:///C:/Users/ASUS/Desktop/food_delivery/backend/modules/Order.js')).default;
      const User = (await import('file:///C:/Users/ASUS/Desktop/food_delivery/backend/modules/User.js')).default;
      if (createdOrderIds.length > 0) {
        await Order.deleteMany({ _id: { $in: createdOrderIds } });
      }
      if (createdUserId) {
        await User.deleteOne({ _id: createdUserId });
      }
      await mongoose.connection.close();
    }
  });

  it('creates an order with menu + custom items and handles insufficient stock & auth errors', async () => {
    // 1. Unauthenticated order creation is rejected (401)
    clearAuthStorage();
    await assert.rejects(
      () => createOrder({ deliveryAddress: '42 Olive Lane', items: [{ type: 'menu', pizza: '65f000000000000000000001', quantity: 1 }] }),
      (err) => err.status === 401
    );

    // 2. Create verified test customer directly in DB (avoid sending real verification email) & login
    await mongoose.connect(process.env.MONGODB_URL);
    const User = (await import('file:///C:/Users/ASUS/Desktop/food_delivery/backend/modules/User.js')).default;
    const passwordHash = await bcrypt.hash(testPassword, 10);
    const userDoc = await User.create({
      name: 'Order Tester',
      email: testEmail,
      password: passwordHash,
      role: 'customer',
      emailVerified: true,
    });
    createdUserId = userDoc._id;
    await mongoose.connection.close();

    const auth = await loginUser({ email: testEmail, password: testPassword });
    writeAuthStorage(auth.token, auth.user);

    // 3. Fetch real seeded pizza and inventory options
    const pizzasRes = await apiClient.get('/pizzas');
    const optionsRes = await apiClient.get('/inventory/options');
    const menuPizza = pizzasRes.data.pizzas[0];
    const base = optionsRes.data.options.base[0];
    const sauce = optionsRes.data.options.sauce[0];
    const cheese = optionsRes.data.options.cheese[0];
    const veg = optionsRes.data.options.vegetable[0];

    const payload = buildCreateOrderPayload('42 Olive Grove Lane, Indiranagar', [
      { type: 'menu', pizza: menuPizza._id, quantity: 1, unitPrice: 1 },
      {
        type: 'custom',
        base: base._id,
        sauce: sauce._id,
        cheese: cheese._id,
        vegetables: [veg._id],
        quantity: 1,
        unitPrice: 1,
      },
    ]);

    const res = await createOrder(payload);
    assert.equal(res.success, true);
    assert.ok(res.order._id);
    createdOrderIds.push(res.order._id);

    const expectedTotal = menuPizza.price + base.price + sauce.price + cheese.price + veg.price;
    assert.equal(res.order.pricing.totalAmount, expectedTotal);
    assert.equal(res.order.payment.status, 'pending');
    assert.equal(res.order.stockDeducted, false);

    // 4. Insufficient stock returns 409
    const overStockPayload = buildCreateOrderPayload('42 Olive Grove Lane', [
      {
        type: 'custom',
        base: base._id,
        sauce: sauce._id,
        cheese: cheese._id,
        vegetables: [],
        quantity: 999999,
      },
    ]);
    await assert.rejects(
      () => createOrder(overStockPayload),
      (err) => err.status === 409 && /Insufficient stock/i.test(err.message)
    );
  });
});
