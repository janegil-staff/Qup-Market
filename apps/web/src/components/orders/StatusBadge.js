// apps/web/src/components/orders/StatusBadge.js
import { STATUS, TONE_CLASS, statusLabel } from '@/lib/orders';

export default function StatusBadge({ status, role }) {
  const tone = STATUS[status]?.tone || 'muted';
  return (
    <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${TONE_CLASS[tone]}`}>
      {statusLabel(status, role)}
    </span>
  );
}
