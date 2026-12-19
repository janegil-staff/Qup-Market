// apps/mobile/src/lib/orders.js
import { colors } from '@/theme';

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

export const TONES = {
  action: [colors.tag, colors.ink],
  info: ['rgba(19,35,58,0.08)', colors.ink],
  done: ['rgba(31,92,74,0.12)', colors.pine],
  alert: ['rgba(180,35,44,0.10)', colors.alert],
  muted: [colors.mist, colors.slate],
};

export function statusLabel(status, role) {
  const s = STATUS[status];
  return s ? s[role] || s.label : status;
}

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

export const CARRIERS = { posten: 'Posten / Bring', postnord: 'PostNord', helthjem: 'Helthjem', dhl: 'DHL', other: 'Other' };
