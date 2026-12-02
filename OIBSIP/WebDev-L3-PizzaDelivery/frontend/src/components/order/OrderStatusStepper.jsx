import { Check, ChefHat, ClipboardCheck, Truck } from 'lucide-react';
import { getOrderStageStates } from '../../utils/orderStatus.js';

const STAGE_ICONS = {
  'Order Received': ClipboardCheck,
  'In Kitchen': ChefHat,
  'Sent to Delivery': Truck,
};

export default function OrderStatusStepper({ orderStatus }) {
  const stages = getOrderStageStates(orderStatus);

  return (
    <div aria-label="Order progress" className="py-2">
      <ol className="grid gap-4 sm:grid-cols-3 sm:gap-6">
        {stages.map((stage) => {
          const IconComponent = STAGE_ICONS[stage.status] || ClipboardCheck;
          const isCompleted = stage.state === 'completed';
          const isCurrent = stage.state === 'current';

          return (
            <li
              key={stage.status}
              aria-current={isCurrent ? 'step' : undefined}
              className={`relative flex items-center gap-3.5 rounded-[var(--radius-md)] border p-4 transition-colors sm:flex-col sm:items-start sm:gap-3 ${
                isCompleted
                  ? 'border-[var(--color-basil)]/40 bg-[var(--color-basil)]/10'
                  : isCurrent
                    ? 'border-[var(--color-tomato)] bg-[var(--color-tomato)]/8 shadow-[var(--shadow-paper)]'
                    : 'border-[var(--color-border)] bg-[var(--color-parchment)]/60 opacity-75'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                    isCompleted
                      ? 'border-[var(--color-basil)] bg-[var(--color-basil)] text-[var(--color-ivory)]'
                      : isCurrent
                        ? 'border-[var(--color-tomato)] bg-[var(--color-tomato)] text-[var(--color-ivory)]'
                        : 'border-[var(--color-border)] bg-[var(--color-ivory)] text-[var(--color-olive)]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <IconComponent className="h-5 w-5" />
                  )}
                </span>

                <span
                  className={`text-[0.7rem] font-semibold uppercase tracking-[0.14em] sm:hidden ${
                    isCompleted
                      ? 'text-[var(--color-basil)]'
                      : isCurrent
                        ? 'text-[var(--color-tomato)]'
                        : 'text-[var(--color-olive)]'
                  }`}
                >
                  {isCompleted ? 'Completed' : isCurrent ? 'Current' : 'Upcoming'}
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                  Step {stage.stepNumber}
                </p>
                <p
                  className={`font-display text-base font-semibold ${
                    isCompleted
                      ? 'text-[var(--color-basil)]'
                      : isCurrent
                        ? 'text-[var(--color-tomato)]'
                        : 'text-[var(--color-ink-muted)]'
                  }`}
                >
                  {stage.status}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
