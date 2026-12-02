import { isFinalOrderStatus } from './orderStatus.js';

export const ORDER_POLL_INTERVAL_MS = 10000;

/**
 * Start interval polling for order status updates until 'Sent to Delivery'
 * is reached or the returned stop function is called.
 */
export function startOrderPolling({
  fetchOrder,
  onOrder,
  onError,
  intervalMs = ORDER_POLL_INTERVAL_MS,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
}) {
  let stopped = false;
  let timerId = null;

  const stop = () => {
    stopped = true;
    if (timerId !== null) {
      clearIntervalFn(timerId);
      timerId = null;
    }
  };

  const tick = async () => {
    if (stopped) return;
    try {
      const order = await fetchOrder();
      if (stopped) return;
      onOrder?.(order);
      if (isFinalOrderStatus(order?.orderStatus)) {
        stop();
      }
    } catch (err) {
      if (stopped) return;
      onError?.(err);
    }
  };

  timerId = setIntervalFn(tick, intervalMs);
  return stop;
}
