// apps/api/src/services/notify.js
import User from '../models/User.js';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const kr = (ore) => `${Math.round(ore / 100).toLocaleString('nb-NO')} kr`;

/**
 * Send a push notification to one or more users. Never throws – a failed push
 * must not break an order or payment.
 * @param {string[]} userIds
 * @param {{ title: string, body: string, url?: string }} message
 */
export async function pushToUsers(userIds, { title, body, url }) {
  try {
    const users = await User.find({ _id: { $in: userIds } }).select('+pushTokens');
    const tokens = users.flatMap((u) => u.pushTokens || []);
    if (!tokens.length) return;

    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(tokens.map((to) => ({ to, title, body, sound: 'default', data: { url } }))),
    });
    const json = await res.json().catch(() => ({}));

    // Forget tokens for uninstalled apps
    const dead = (json.data || [])
      .map((r, i) => (r.status === 'error' && r.details?.error === 'DeviceNotRegistered' ? tokens[i] : null))
      .filter(Boolean);
    if (dead.length) await User.updateMany({}, { $pull: { pushTokens: { $in: dead } } });
  } catch (err) {
    console.error('Push failed:', err.message);
  }
}

// Called from the Order model whenever an order's status changes
export function onOrderStatus(order) {
  const title = order.snapshot?.title || 'your item';
  const url = `/order/${order._id}`;
  const pickup = order.delivery === 'pickup';

  switch (order.status) {
    case 'paid':
      return pushToUsers([order.seller], {
        title: 'You sold something',
        body: pickup ? `“${title}” is paid. Arrange the pickup with the buyer.` : `“${title}” is paid. Ship it now.`,
        url,
      });
    case 'shipped':
      return pushToUsers([order.buyer], {
        title: pickup ? 'Did you get it?' : 'Your item is on its way',
        body: pickup
          ? `Confirm when you have “${title}” so the seller gets paid.`
          : `“${title}” has been shipped. Confirm when it arrives.`,
        url,
      });
    case 'completed':
      return pushToUsers([order.seller], {
        title: 'You’ve been paid',
        body: `${kr(order.amounts.sellerPayoutOre)} for “${title}” is on its way to your account.`,
        url,
      });
    case 'disputed':
      return pushToUsers([order.seller], {
        title: 'The buyer reported a problem',
        body: `About “${title}”. The money is on hold – reply in the case.`,
        url,
      });
    case 'refunded':
      return pushToUsers([order.buyer], {
        title: 'You’ve been refunded',
        body: `The money for “${title}” is on its way back to your card.`,
        url,
      });
    default:
      return undefined;
  }
}

// Called from the Dispute model when a message is added
export function onDisputeMessage(dispute, message) {
  if (!message || message.role === 'system') return undefined;
  const to = message.role === 'buyer' ? [dispute.seller] : message.role === 'seller' ? [dispute.buyer] : [dispute.buyer, dispute.seller];
  return pushToUsers(to, {
    title: message.role === 'admin' ? 'Qup Market support replied' : 'New message in your case',
    body: message.text ? message.text.slice(0, 120) : 'A photo was added.',
    url: `/dispute/${dispute._id}`,
  });
}
