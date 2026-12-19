// apps/web/src/components/orders/Timeline.js
import { formatDate } from '@/lib/format';

// Paid → Shipped/Handed over → Completed, filled in from the order dates
export default function Timeline({ order }) {
  const pickup = order.delivery === 'pickup';
  const steps = [
    ['Paid', order.paidAt],
    [pickup ? 'Handed over' : 'Shipped', order.shippedAt],
    [order.status === 'refunded' ? 'Refunded' : 'Completed', order.completedAt],
  ];

  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Order progress">
      {steps.map(([label, at], i) => {
        const done = Boolean(at);
        return (
          <li key={label} className="space-y-2">
            <span className={`block h-1.5 rounded-full ${done ? 'bg-pine' : 'bg-frost'}`} />
            <span className="block text-sm">
              <span className={`block font-semibold ${done ? '' : 'text-slate'}`}>{label}</span>
              <span className="text-[13px] text-slate">{done ? formatDate(at) : i === 0 ? 'Waiting' : '—'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
