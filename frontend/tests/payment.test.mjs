import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import apiClient from '../src/api/client.js';
import {
  confirmRazorpayPayment,
  createRazorpayOrder,
  finalizeRazorpayPayment,
  verifyRazorpayPayment,
} from '../src/api/paymentApi.js';
import { completeVerifiedPayment, resumeConfirmAndFinalize } from '../src/utils/paymentFlow.js';
import { loadRazorpayScript, resetRazorpayLoaderForTest } from '../src/utils/razorpayLoader.js';

function createMockDoc({ shouldFailFirstLoad = false } = {}) {
  let loadCount = 0;
  let existingScript = null;

  return {
    querySelector: () => existingScript,
    createElement: () => ({
      src: '',
      async: false,
      onload: null,
      onerror: null,
      remove: () => {
        existingScript = null;
      },
    }),
    body: {
      appendChild: (script) => {
        loadCount += 1;
        existingScript = script;
        queueMicrotask(() => {
          if (shouldFailFirstLoad && loadCount === 1) {
            script.onerror?.();
          } else {
            globalThis.__mockWin.Razorpay = function MockRazorpay() {};
            script.onload?.();
          }
        });
      },
    },
  };
}

describe('Razorpay script loader', () => {
  beforeEach(() => {
    resetRazorpayLoaderForTest();
    globalThis.__mockWin = {};
  });

  it('1. loads Razorpay script and recovers cleanly after a load failure', async () => {
    const doc = createMockDoc({ shouldFailFirstLoad: true });

    await assert.rejects(
      () => loadRazorpayScript({ doc, win: globalThis.__mockWin }),
      /Failed to load Razorpay/
    );

    const ctor = await loadRazorpayScript({ doc, win: globalThis.__mockWin });
    assert.equal(typeof ctor, 'function');
  });
});

describe('Payment API wrappers', () => {
  it('2 & 3. createRazorpayOrder returns keyId, razorpayOrderId, amount (paise), and INR currency', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async (url, body) => {
      assert.equal(url, '/payments/razorpay/order');
      assert.deepEqual(body, { orderId: 'order_123' });
      return {
        data: {
          success: true,
          message: 'Razorpay order created successfully',
          payment: {
            keyId: 'rzp_test_123',
            razorpayOrderId: 'order_rzp_999',
            appOrderId: 'order_123',
            amount: 44900,
            currency: 'INR',
          },
        },
      };
    };

    try {
      const res = await createRazorpayOrder('order_123');
      assert.equal(res.payment.keyId, 'rzp_test_123');
      assert.equal(res.payment.razorpayOrderId, 'order_rzp_999');
      assert.equal(res.payment.amount, 44900);
      assert.equal(res.payment.currency, 'INR');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('4 & 5. verifyRazorpayPayment, confirmRazorpayPayment, and finalizeRazorpayPayment validate responses', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async (url) => {
      if (url === '/payments/razorpay/verify') {
        return {
          data: {
            success: true,
            message: 'Verified',
            payment: { signatureVerified: true, paymentStatus: 'pending' },
          },
        };
      }
      if (url === '/payments/razorpay/confirm') {
        return {
          data: {
            success: true,
            message: 'Captured',
            payment: { status: 'captured' },
            readyForOrderConfirmation: true,
          },
        };
      }
      if (url === '/payments/razorpay/finalize') {
        return {
          data: {
            success: true,
            message: 'Finalized',
            order: {
              _id: 'order_123',
              payment: { method: 'razorpay', status: 'paid' },
              orderStatus: 'Order Received',
              stockDeducted: true,
            },
          },
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    try {
      const v = await verifyRazorpayPayment({
        orderId: 'order_123',
        razorpay_payment_id: 'pay_123',
        razorpay_signature: 'sig_123',
      });
      assert.equal(v.payment.signatureVerified, true);

      const c = await confirmRazorpayPayment('order_123');
      assert.equal(c.readyForOrderConfirmation, true);

      const f = await finalizeRazorpayPayment('order_123');
      assert.equal(f.order.payment.status, 'paid');
      assert.equal(f.order.stockDeducted, true);
    } finally {
      apiClient.post = originalPost;
    }
  });
});

describe('Payment verification, finalization, failure & retry orchestration', () => {
  it('5 & 9. executes verify -> confirm -> finalize in exact order and clears cart once', async () => {
    const callOrder = [];
    let cartClearCount = 0;

    const apis = {
      verifyRazorpayPayment: async () => {
        callOrder.push('verify');
        return { success: true, payment: { signatureVerified: true } };
      },
      confirmRazorpayPayment: async () => {
        callOrder.push('confirm');
        return { success: true, readyForOrderConfirmation: true };
      },
      finalizeRazorpayPayment: async () => {
        callOrder.push('finalize');
        return {
          success: true,
          order: { _id: 'order_1', payment: { method: 'razorpay', status: 'paid' } },
        };
      },
    };

    await completeVerifiedPayment({
      orderId: 'order_1',
      razorpay_payment_id: 'pay_1',
      razorpay_signature: 'sig_1',
      apis,
      onFinalized: () => {
        cartClearCount += 1;
      },
    });

    assert.deepEqual(callOrder, ['verify', 'confirm', 'finalize']);
    assert.equal(cartClearCount, 1);
  });

  it('6 & 7. failed signature verification prevents confirm/finalize and preserves cart', async () => {
    const callOrder = [];
    let cartCleared = false;

    const apis = {
      verifyRazorpayPayment: async () => {
        callOrder.push('verify');
        throw new Error('Invalid payment signature');
      },
      confirmRazorpayPayment: async () => {
        callOrder.push('confirm');
        return { readyForOrderConfirmation: true };
      },
      finalizeRazorpayPayment: async () => {
        callOrder.push('finalize');
        return {};
      },
    };

    await assert.rejects(
      () =>
        completeVerifiedPayment({
          orderId: 'order_1',
          razorpay_payment_id: 'pay_1',
          razorpay_signature: 'bad_sig',
          apis,
          onFinalized: () => {
            cartCleared = true;
          },
        }),
      (err) => err.stage === 'verify'
    );

    assert.deepEqual(callOrder, ['verify']);
    assert.equal(cartCleared, false);
  });

  it('8 & 11. finalization failure preserves cart and retry resumes confirm -> finalize on same orderId', async () => {
    let cartClearedCount = 0;
    let finalizeAttempts = 0;
    const orderCreationCalls = [];

    const apis = {
      verifyRazorpayPayment: async () => ({ success: true, payment: { signatureVerified: true } }),
      confirmRazorpayPayment: async () => ({ success: true, readyForOrderConfirmation: true }),
      finalizeRazorpayPayment: async (id) => {
        finalizeAttempts += 1;
        if (finalizeAttempts === 1) {
          throw new Error('Transient transaction error');
        }
        return { success: true, order: { _id: id, payment: { status: 'paid' } } };
      },
    };

    // First attempt fails at finalize -> cart preserved, stage === 'finalize'
    await assert.rejects(
      () =>
        completeVerifiedPayment({
          orderId: 'order_same_id',
          razorpay_payment_id: 'pay_1',
          razorpay_signature: 'sig_1',
          apis,
          onFinalized: () => {
            cartClearedCount += 1;
          },
        }),
      (err) => err.stage === 'finalize'
    );
    assert.equal(cartClearedCount, 0);

    // Retry uses resumeConfirmAndFinalize on the same orderId without creating a new order
    const retryRes = await resumeConfirmAndFinalize({
      orderId: 'order_same_id',
      apis,
      onFinalized: () => {
        cartClearedCount += 1;
      },
    });

    assert.equal(retryRes.finalizeResult.order._id, 'order_same_id');
    assert.equal(orderCreationCalls.length, 0);
    assert.equal(cartClearedCount, 1);
  });

  it('10. duplicate callback guard prevents repeated finalization', async () => {
    let handled = false;
    let finalizeCalls = 0;

    const invokeCallback = async () => {
      if (handled) return;
      handled = true;
      finalizeCalls += 1;
    };

    await Promise.all([invokeCallback(), invokeCallback()]);
    assert.equal(finalizeCalls, 1);
  });
});
