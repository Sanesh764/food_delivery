import apiClient from './client.js';

function extractPaymentApiError(err, fallbackMessage) {
  const message = err?.response?.data?.message || err?.message || fallbackMessage;
  const error = new Error(message);
  error.status = err?.response?.status ?? null;
  error.data = err?.response?.data ?? null;
  return error;
}

/**
 * Create or retrieve a Razorpay gateway order for an existing app order.
 * POST /api/payments/razorpay/order
 */
export async function createRazorpayOrder(orderId) {
  try {
    const response = await apiClient.post('/payments/razorpay/order', { orderId });
    const data = response.data;

    if (!data || data.success !== true || !data.payment?.razorpayOrderId || !data.payment?.keyId) {
      throw new Error(data?.message || 'Unexpected response from payment order API');
    }

    return {
      success: true,
      message: data.message,
      payment: data.payment,
    };
  } catch (err) {
    throw extractPaymentApiError(err, 'Unable to initialize payment gateway order.');
  }
}

/**
 * Verify Razorpay payment signature on the backend.
 * POST /api/payments/razorpay/verify
 */
export async function verifyRazorpayPayment({ orderId, razorpay_payment_id, razorpay_signature }) {
  try {
    const response = await apiClient.post('/payments/razorpay/verify', {
      orderId,
      razorpay_payment_id,
      razorpay_signature,
    });
    const data = response.data;

    if (!data || data.success !== true || data.payment?.signatureVerified !== true) {
      throw new Error(data?.message || 'Payment signature verification failed');
    }

    return {
      success: true,
      message: data.message,
      payment: data.payment,
    };
  } catch (err) {
    throw extractPaymentApiError(err, 'Payment signature verification failed.');
  }
}

/**
 * Confirm payment capture status with Razorpay via backend.
 * POST /api/payments/razorpay/confirm
 */
export async function confirmRazorpayPayment(orderId) {
  try {
    const response = await apiClient.post('/payments/razorpay/confirm', { orderId });
    const data = response.data;

    if (!data || data.success !== true || data.readyForOrderConfirmation !== true) {
      throw new Error(data?.message || 'Payment has not been captured by the gateway yet');
    }

    return {
      success: true,
      message: data.message,
      payment: data.payment,
      readyForOrderConfirmation: true,
    };
  } catch (err) {
    throw extractPaymentApiError(err, 'Unable to confirm payment status.');
  }
}

/**
 * Finalize payment atomically on the backend (deducts stock & marks order paid).
 * POST /api/payments/razorpay/finalize
 */
export async function finalizeRazorpayPayment(orderId) {
  try {
    const response = await apiClient.post('/payments/razorpay/finalize', { orderId });
    const data = response.data;

    if (!data || data.success !== true || !data.order?._id) {
      throw new Error(data?.message || 'Unable to finalize order payment');
    }

    return {
      success: true,
      message: data.message,
      order: data.order,
    };
  } catch (err) {
    throw extractPaymentApiError(err, 'Unable to finalize order payment.');
  }
}
