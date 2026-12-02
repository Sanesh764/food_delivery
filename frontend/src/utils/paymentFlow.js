/**
 * Execute the backend-authoritative verify -> confirm -> finalize sequence.
 * Throws an error annotated with `stage` ('verify' | 'confirm' | 'finalize')
 * so callers can distinguish verification failure from pending finalization.
 */
export async function completeVerifiedPayment({
  orderId,
  razorpay_payment_id,
  razorpay_signature,
  apis,
  onFinalized,
}) {
  try {
    await apis.verifyRazorpayPayment({
      orderId,
      razorpay_payment_id,
      razorpay_signature,
    });
  } catch (err) {
    err.stage = 'verify';
    throw err;
  }

  let confirmResult;
  try {
    confirmResult = await apis.confirmRazorpayPayment(orderId);
    if (confirmResult?.readyForOrderConfirmation !== true) {
      throw new Error('Payment is not ready for order confirmation.');
    }
  } catch (err) {
    err.stage = 'confirm';
    throw err;
  }

  let finalizeResult;
  try {
    finalizeResult = await apis.finalizeRazorpayPayment(orderId);
  } catch (err) {
    err.stage = 'finalize';
    throw err;
  }

  if (typeof onFinalized === 'function') {
    onFinalized(finalizeResult);
  }

  return {
    confirmResult,
    finalizeResult,
  };
}

/**
 * Resume confirmation & finalization for an order whose gateway signature
 * was already verified (does not create a new app order or re-open Checkout).
 */
export async function resumeConfirmAndFinalize({ orderId, apis, onFinalized }) {
  let confirmResult;
  try {
    confirmResult = await apis.confirmRazorpayPayment(orderId);
    if (confirmResult?.readyForOrderConfirmation !== true) {
      throw new Error('Payment is not ready for order confirmation.');
    }
  } catch (err) {
    err.stage = 'confirm';
    throw err;
  }

  let finalizeResult;
  try {
    finalizeResult = await apis.finalizeRazorpayPayment(orderId);
  } catch (err) {
    err.stage = 'finalize';
    throw err;
  }

  if (typeof onFinalized === 'function') {
    onFinalized(finalizeResult);
  }

  return {
    confirmResult,
    finalizeResult,
  };
}
