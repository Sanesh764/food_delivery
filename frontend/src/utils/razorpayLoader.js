export const RAZORPAY_CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let activeLoadPromise = null;

/**
 * Dynamically load the official Razorpay Checkout script once.
 * Resets cached promise on failure so a subsequent retry can attempt loading again.
 */
export function loadRazorpayScript({
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  src = RAZORPAY_CHECKOUT_SRC,
} = {}) {
  if (win && typeof win.Razorpay === 'function') {
    return Promise.resolve(win.Razorpay);
  }

  if (!doc) {
    return Promise.reject(new Error('Document is unavailable to load Razorpay Checkout'));
  }

  if (activeLoadPromise) {
    return activeLoadPromise;
  }

  activeLoadPromise = new Promise((resolve, reject) => {
    const existing = doc.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (win && typeof win.Razorpay === 'function') {
        resolve(win.Razorpay);
        return;
      }
      existing.addEventListener('load', () => {
        if (win && typeof win.Razorpay === 'function') {
          resolve(win.Razorpay);
        } else {
          activeLoadPromise = null;
          reject(new Error('Razorpay Checkout script loaded without Razorpay constructor'));
        }
      });
      existing.addEventListener('error', () => {
        activeLoadPromise = null;
        reject(new Error('Failed to load Razorpay Checkout script'));
      });
      return;
    }

    const script = doc.createElement('script');
    script.src = src;
    script.async = true;

    script.onload = () => {
      if (win && typeof win.Razorpay === 'function') {
        resolve(win.Razorpay);
      } else {
        activeLoadPromise = null;
        reject(new Error('Razorpay Checkout script loaded without Razorpay constructor'));
      }
    };

    script.onerror = () => {
      activeLoadPromise = null;
      script.remove?.();
      reject(new Error('Failed to load Razorpay Checkout script'));
    };

    doc.body.appendChild(script);
  });

  return activeLoadPromise;
}

export function resetRazorpayLoaderForTest() {
  activeLoadPromise = null;
}
