export const ORDER_STATUS_META = {
  'Order Received': {
    label: 'Order Received',
    className:
      'border-[var(--color-cheese)] bg-[var(--color-cheese)]/25 text-[#6D4E0D]',
  },
  'In Kitchen': {
    label: 'In Kitchen',
    className:
      'border-[var(--color-tomato)]/35 bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]',
  },
  'Sent to Delivery': {
    label: 'Sent to Delivery',
    className:
      'border-[var(--color-basil)]/35 bg-[var(--color-basil)]/15 text-[var(--color-basil)]',
  },
};

export const PAYMENT_STATUS_META = {
  paid: {
    label: 'paid',
    displayLabel: 'Paid',
    className:
      'border-[var(--color-basil)]/35 bg-[var(--color-basil)]/15 text-[var(--color-basil)]',
  },
  pending: {
    label: 'pending',
    displayLabel: 'Pending',
    className:
      'border-[var(--color-cheese)] bg-[var(--color-cheese)]/25 text-[#6D4E0D]',
  },
  failed: {
    label: 'failed',
    displayLabel: 'Failed',
    className:
      'border-[var(--color-tomato)]/35 bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]',
  },
};

export const ORDER_STAGES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export function isFinalOrderStatus(status) {
  return status === 'Sent to Delivery';
}

export function getOrderStageStates(currentStatus) {
  const currentIndex = ORDER_STAGES.indexOf(currentStatus);

  return ORDER_STAGES.map((stage, index) => {
    let state = 'upcoming';
    if (currentIndex !== -1) {
      if (index < currentIndex || (index === currentIndex && isFinalOrderStatus(currentStatus))) {
        state = 'completed';
      } else if (index === currentIndex) {
        state = 'current';
      }
    }
    return {
      status: stage,
      stepNumber: index + 1,
      state,
    };
  });
}

export function getOrderStatusMeta(status) {
  return (
    ORDER_STATUS_META[status] || {
      label: status || 'Unknown',
      className:
        'border-[var(--color-border)] bg-[var(--color-parchment)] text-[var(--color-ink-muted)]',
    }
  );
}

export function getPaymentStatusMeta(status) {
  return (
    PAYMENT_STATUS_META[status] || {
      label: status || 'unknown',
      displayLabel: status || 'Unknown',
      className:
        'border-[var(--color-border)] bg-[var(--color-parchment)] text-[var(--color-ink-muted)]',
    }
  );
}
