import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  confirmRazorpayPayment,
  createRazorpayOrder,
  finalizeRazorpayPayment,
  verifyRazorpayPayment,
} from '../../api/paymentApi.js';
import Footer from '../../components/storefront/Footer.jsx';
import Navbar from '../../components/storefront/Navbar.jsx';
import { useAuth } from '../../context/useAuth.js';
import { useCart } from '../../context/useCart.js';
import { completeVerifiedPayment, resumeConfirmAndFinalize } from '../../utils/paymentFlow.js';
import { loadRazorpayScript } from '../../utils/razorpayLoader.js';

const PAYMENT_APIS = {
  verifyRazorpayPayment,
  confirmRazorpayPayment,
  finalizeRazorpayPayment,
};

export default function PaymentPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { clearCart } = useCart();

  const initialOrder = location.state?.order || null;

  const [status, setStatus] = useState('idle');
  // idle | creating_order | modal_open | verifying | verification_pending | failed | success
  const [errorMessage, setErrorMessage] = useState('');
  const [gatewayAmountPaise, setGatewayAmountPaise] = useState(
    initialOrder?.pricing?.totalAmount !== undefined
      ? Math.round(initialOrder.pricing.totalAmount * 100)
      : null
  );
  const [finalizedOrder, setFinalizedOrder] = useState(null);

  const inFlightRef = useRef(false);
  const callbackHandledRef = useRef(false);
  const cartClearedRef = useRef(false);

  const handleFinalized = (result) => {
    if (!cartClearedRef.current) {
      clearCart();
      cartClearedRef.current = true;
    }
    setFinalizedOrder(result.order);
    setStatus('success');
    setErrorMessage('');
  };

  const handlePayNow = async () => {
    if (!orderId || inFlightRef.current || status === 'success') {
      return;
    }

    inFlightRef.current = true;
    callbackHandledRef.current = false;
    setErrorMessage('');
    setStatus('creating_order');

    try {
      const [RazorpayConstructor, orderInit] = await Promise.all([
        loadRazorpayScript(),
        createRazorpayOrder(orderId),
      ]);

      const { keyId, razorpayOrderId, amount, currency } = orderInit.payment;
      setGatewayAmountPaise(amount);

      const options = {
        key: keyId,
        amount,
        currency,
        name: 'Forno & Foglia',
        description: `Pizza Order #${orderId.slice(-6).toUpperCase()}`,
        order_id: razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#C74632',
        },
        modal: {
          ondismiss: () => {
            if (callbackHandledRef.current) return;
            callbackHandledRef.current = true;
            inFlightRef.current = false;
            setStatus('failed');
            setErrorMessage(
              'Payment window was closed before completion. Your cart is still saved—you can retry safely.'
            );
          },
        },
        handler: async (rzpResponse) => {
          if (callbackHandledRef.current) return;
          callbackHandledRef.current = true;
          setStatus('verifying');
          setErrorMessage('');

          try {
            await completeVerifiedPayment({
              orderId,
              razorpay_payment_id: rzpResponse?.razorpay_payment_id,
              razorpay_signature: rzpResponse?.razorpay_signature,
              apis: PAYMENT_APIS,
              onFinalized: handleFinalized,
            });
          } catch (err) {
            if (err?.stage === 'confirm' || err?.stage === 'finalize') {
              setStatus('verification_pending');
              setErrorMessage(
                err?.message ||
                  'Your payment was received by the gateway, but final kitchen confirmation is pending. Please retry verification.'
              );
            } else {
              setStatus('failed');
              setErrorMessage(err?.message || 'Payment signature verification failed.');
            }
          } finally {
            inFlightRef.current = false;
          }
        },
      };

      const rzp = new RazorpayConstructor(options);

      rzp.on?.('payment.failed', (failureEvent) => {
        if (callbackHandledRef.current) return;
        callbackHandledRef.current = true;
        inFlightRef.current = false;
        setStatus('failed');
        setErrorMessage(
          failureEvent?.error?.description ||
            'Payment failed at the gateway. Your cart is preserved—please try again.'
        );
      });

      setStatus('modal_open');
      rzp.open();
    } catch (err) {
      inFlightRef.current = false;
      setStatus('failed');
      setErrorMessage(err?.message || 'Unable to launch Razorpay Checkout.');
    }
  };

  const handleRetryVerification = async () => {
    if (!orderId || inFlightRef.current || status === 'success') {
      return;
    }

    inFlightRef.current = true;
    setStatus('verifying');
    setErrorMessage('');

    try {
      await resumeConfirmAndFinalize({
        orderId,
        apis: PAYMENT_APIS,
        onFinalized: handleFinalized,
      });
    } catch (err) {
      setStatus('verification_pending');
      setErrorMessage(
        err?.message ||
          'Verification is still pending. Your cart remains saved—please try again.'
      );
    } finally {
      inFlightRef.current = false;
    }
  };

  const displayAmountInr =
    gatewayAmountPaise !== null
      ? (gatewayAmountPaise / 100).toFixed(gatewayAmountPaise % 100 === 0 ? 0 : 2)
      : initialOrder?.pricing?.totalAmount ?? null;

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />

      <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8 sm:py-16">
        {status === 'success' ? (
          <section className="paper-surface space-y-6 p-6 sm:p-8">
            <div className="flex items-start gap-3 border-b border-[var(--color-border)] pb-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-basil)]/15 text-[var(--color-basil)]">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-basil)]">
                  Payment Confirmed
                </p>
                <h1 className="font-display text-2xl font-semibold sm:text-3xl">
                  Grazie! Your order is in the kitchen
                </h1>
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Payment was verified and your ingredients have been reserved.
                </p>
              </div>
            </div>

            <dl className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-[var(--color-ink-muted)]">Order ID</dt>
                <dd className="font-mono text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                  {finalizedOrder?._id || orderId}
                </dd>
              </div>

              {displayAmountInr !== null && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
                  <dt className="text-[var(--color-ink-muted)]">Confirmed Amount</dt>
                  <dd className="font-display text-xl font-semibold text-[var(--color-tomato)]">
                    ₹{displayAmountInr}
                  </dd>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
                <dt className="text-[var(--color-ink-muted)]">Payment Method</dt>
                <dd className="font-semibold capitalize text-[var(--color-ink)]">
                  {finalizedOrder?.payment?.method || 'Razorpay'}
                </dd>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
                <dt className="text-[var(--color-ink-muted)]">Order Status</dt>
                <dd className="rounded-full bg-[var(--color-basil)]/15 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-basil)]">
                  {finalizedOrder?.orderStatus || 'Order Received'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link to="/" className="btn btn-primary w-full py-3 sm:w-auto">
                Continue Shopping
              </Link>
            </div>
          </section>
        ) : (
          <section className="paper-surface space-y-6 p-6 sm:p-8">
            <div className="flex items-start gap-3 border-b border-[var(--color-border)] pb-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]">
                <CreditCard className="h-5 w-5" />
              </span>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-basil)]">
                  Step 2 · Secure Payment
                </p>
                <h1 className="font-display text-2xl font-semibold sm:text-3xl">
                  Complete Your Payment
                </h1>
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Pay securely via Razorpay. Your order is confirmed only after backend
                  verification.
                </p>
              </div>
            </div>

            <dl className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-[var(--color-ink-muted)]">Order ID</dt>
                <dd className="font-mono text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                  {orderId}
                </dd>
              </div>

              {displayAmountInr !== null && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
                  <dt className="text-[var(--color-ink-muted)]">Order Total</dt>
                  <dd className="font-display text-xl font-semibold text-[var(--color-tomato)]">
                    ₹{displayAmountInr}
                  </dd>
                </div>
              )}

              {initialOrder?.deliveryAddress && (
                <div className="flex flex-wrap items-start justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
                  <dt className="text-[var(--color-ink-muted)]">Delivery Address</dt>
                  <dd className="max-w-sm text-right font-medium text-[var(--color-ink)]">
                    {initialOrder.deliveryAddress}
                  </dd>
                </div>
              )}
            </dl>

            {status === 'verification_pending' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-cheese)] bg-[var(--color-cheese)]/20 p-4 text-sm text-[var(--color-ink)]"
              >
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-tomato)]" />
                <div className="space-y-1">
                  <p className="font-semibold">Verification Pending</p>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    {errorMessage}
                  </p>
                </div>
              </div>
            )}

            {status === 'failed' && errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 p-3.5 text-sm text-[var(--color-tomato)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] p-3.5 text-xs text-[var(--color-ink-muted)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-basil)]" />
              <span>
                Your cart remains saved until payment verification succeeds. Retrying payment
                uses this same order without creating duplicates.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link to="/cart" className="btn btn-outline">
                Back to Cart
              </Link>

              {status === 'verification_pending' ? (
                <button
                  type="button"
                  onClick={handleRetryVerification}
                  className="btn btn-secondary py-3"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Retry Verification &amp; Finalize</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={
                    status === 'creating_order' ||
                    status === 'modal_open' ||
                    status === 'verifying'
                  }
                  onClick={handlePayNow}
                  className="btn btn-primary py-3"
                >
                  {status === 'creating_order' && (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Preparing Checkout...</span>
                    </>
                  )}
                  {status === 'modal_open' && (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Waiting for Payment...</span>
                    </>
                  )}
                  {status === 'verifying' && (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying &amp; Finalizing...</span>
                    </>
                  )}
                  {(status === 'idle' || status === 'failed') && (
                    <>
                      <CreditCard className="h-4 w-4" />
                      <span>{status === 'failed' ? 'Retry Payment' : 'Pay Now'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
