import { getOrderStatusMeta, getPaymentStatusMeta } from '../../utils/orderStatus.js';

export function OrderStatusBadge({ status }) {
  const meta = getOrderStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const meta = getPaymentStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      Payment: {meta.displayLabel}
    </span>
  );
}
