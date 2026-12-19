// apps/web/src/lib/admin.js
export const ORDER_STATUS_LABEL = {
  pending_payment: 'Waiting for payment',
  paid: 'Paid, not shipped',
  shipped: 'Shipped',
  completed: 'Completed',
  disputed: 'Problem reported',
  refunded: 'Refunded',
  canceled: 'Canceled',
  expired: 'Expired',
};

export const ROLE_LABEL = { user: 'User', moderator: 'Moderator', admin: 'Admin' };

export function qs(params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : '';
}
