// apps/web/src/lib/orders.js

// What each status means, from each side
export const STATUS = {
  pending_payment: { label: 'Waiting for payment', tone: 'muted' },
  paid: { buyer: 'Waiting for the seller', seller: 'Ship it now', tone: 'action' },
  shipped: { buyer: 'On its way', seller: 'Waiting for the buyer', tone: 'info' },
  completed: { label: 'Completed', tone: 'done' },
  disputed: { label: 'Problem reported', tone: 'alert' },
  refunded: { label: 'Refunded', tone: 'muted' },
  canceled: { label: 'Canceled', tone: 'muted' },
  expired: { label: 'Expired', tone: 'muted' },
};

export function statusLabel(status, role) {
  const s = STATUS[status];
  if (!s) return status;
  return s[role] || s.label;
}

export const TONE_CLASS = {
  action: 'bg-tag text-ink',
  info: 'bg-ink/8 text-ink',
  done: 'bg-pine/12 text-pine',
  alert: 'bg-alert/10 text-alert',
  muted: 'bg-mist text-slate',
};

export const DISPUTE_REASONS = {
  not_received: "I haven't received it",
  not_as_described: "It's not as described",
  damaged: 'It arrived damaged',
  wrong_item: 'I got the wrong item',
  other: 'Something else',
};

export const RESOLUTION_TEXT = {
  refund_full: 'The buyer was refunded in full.',
  refund_partial: 'The buyer got part of the money back. The seller was paid the rest.',
  release_to_seller: 'The seller was paid.',
  withdrawn: 'The buyer withdrew the report.',
  chargeback_won: 'The bank decided in the seller’s favour.',
  chargeback_lost: 'The bank refunded the buyer.',
};

export const CARRIERS = ['Posten / Bring', 'PostNord', 'Helthjem', 'DHL', 'Other'];
