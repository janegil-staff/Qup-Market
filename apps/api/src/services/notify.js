// apps/api/src/services/notify.js
// Push notifications (app) and emails (everyone) for order and case events.
// Never throws – a failed notification must not break an order or payment.
import User from '../models/User.js';
import { env } from '../config/env.js';
import { escape, layout, sendEmail } from './email.js';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const kr = (ore) => `${Math.round(ore / 100).toLocaleString('nb-NO')} kr`;

/**
 * Send a push notification to one or more users.
 * @param {string[]} userIds
 * @param {{ title: string, body: string, url?: string }} message
 */
export async function pushToUsers(userIds, { title, body, url }) {
  try {
    const users = await User.find({ _id: { $in: userIds }, deletedAt: null }).select('+pushTokens');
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

/**
 * Email one or more users.
 * @param {string[]} userIds
 * @param {{ subject: string, heading: string, paragraphs: string[], path: string, button: string }} m
 */
export async function emailUsers(userIds, { subject, heading, paragraphs, path, button }) {
  try {
    const users = await User.find({ _id: { $in: userIds }, deletedAt: null }).select('email name');
    const url = `${env.clientUrl}${path}`;
    await Promise.all(
      users.map((u) =>
        sendEmail({
          to: u.email,
          subject,
          html: layout({ heading, paragraphs: [`Hi ${escape(u.name)},`, ...paragraphs], button: { label: button, url } }),
          text: `Hi ${u.name},\n\n${paragraphs.map((p) => p.replace(/<[^>]+>/g, '')).join('\n\n')}\n\n${button}: ${url}`,
        })
      )
    );
  } catch (err) {
    console.error('Email failed:', err.message);
  }
}

// Push + email in one go. Push opens the app screen, email links to the website.
function tell(userIds, { title, body, appPath, webPath, subject, paragraphs, button }) {
  return Promise.all([
    pushToUsers(userIds, { title, body, url: appPath }),
    emailUsers(userIds, { subject: subject || title, heading: title, paragraphs: paragraphs || [escape(body)], path: webPath, button }),
  ]);
}

// Called from the Order model whenever an order's status changes
export function onOrderStatus(order) {
  if (order.isSeed) return undefined;
  const t = order.snapshot?.title || 'your item';
  const title = escape(t);
  const appPath = `/order/${order._id}`;
  const webPath = `/orders/${order._id}`;
  const pickup = order.delivery === 'pickup';
  const a = order.amounts;

  switch (order.status) {
    case 'paid':
      return Promise.all([
        tell([order.seller], {
          title: 'You sold something',
          body: pickup ? `“${t}” is paid. Arrange the pickup with the buyer.` : `“${t}” is paid. Ship it now.`,
          subject: `Sold: ${t}`,
          paragraphs: pickup
            ? [`<strong>“${title}”</strong> is paid. Agree on a time with the buyer and hand it over, then mark it as handed over in the order.`]
            : [
                `<strong>“${title}”</strong> is paid. Ship it within 5 days with tracking, and add the tracking number to the order.`,
                `You get ${kr(a.sellerPayoutOre)} when the buyer confirms it arrived.`,
              ],
          appPath,
          webPath,
          button: pickup ? 'Open the order' : 'Ship it now',
        }),
        // Receipt for the buyer (email only – the app shows its own confirmation)
        emailUsers([order.buyer], {
          subject: `Receipt: ${t}`,
          heading: 'Thanks for your purchase',
          paragraphs: [
            `You paid <strong>${kr(a.totalOre)}</strong> for “${title}”: item ${kr(a.itemOre)}${a.shippingOre ? `, shipping ${kr(a.shippingOre)}` : ''}${a.buyerFeeOre ? `, buyer protection ${kr(a.buyerFeeOre)}` : ''}.`,
            'We hold the money until you confirm the item arrived as described. If something is wrong, report it from the order instead.',
          ],
          path: webPath,
          button: 'See your order',
        }),
      ]);
    case 'shipped':
      return tell([order.buyer], {
        title: pickup ? 'Did you get it?' : 'Your item is on its way',
        body: pickup ? `Confirm when you have “${t}” so the seller gets paid.` : `“${t}” has been shipped. Confirm when it arrives.`,
        paragraphs: pickup
          ? [`The seller has marked “${title}” as handed over. Confirm in the order once you have it.`]
          : [
              `“${title}” has been shipped${order.tracking?.number ? ` with ${escape(order.tracking.carrier || 'tracking')} <strong>${escape(order.tracking.number)}</strong>` : ''}.`,
              'When it arrives, check it and confirm in the order. Something wrong? Report it before you confirm.',
            ],
        appPath,
        webPath,
        button: 'Open the order',
      });
    case 'completed':
      return tell([order.seller], {
        title: 'You’ve been paid',
        body: `${kr(a.sellerPayoutOre)} for “${t}” is on its way to your account.`,
        paragraphs: [
          `${kr(a.sellerPayoutOre)} for “${title}” has been sent to your Stripe account. Stripe pays it out to your bank on its normal schedule.`,
        ],
        appPath,
        webPath,
        button: 'See the sale',
      });
    case 'disputed':
      return tell([order.seller], {
        title: 'The buyer reported a problem',
        body: `About “${t}”. The money is on hold – reply in the case.`,
        paragraphs: [`The buyer reported a problem with “${title}”. The money is on hold. Reply in the case to sort it out.`],
        appPath,
        webPath,
        button: 'Open the order',
      });
    case 'refunded':
      return tell([order.buyer], {
        title: 'You’ve been refunded',
        body: `The money for “${t}” is on its way back to your card.`,
        paragraphs: [`The money for “${title}” is on its way back to your card. It usually shows up within 5–10 days.`],
        appPath,
        webPath,
        button: 'See the order',
      });
    default:
      return undefined;
  }
}

// Called from the Dispute model when a message is added
export function onDisputeMessage(dispute, message) {
  if (dispute.isSeed) return undefined;
  if (!message || message.role === 'system') return undefined;
  const to =
    message.role === 'buyer' ? [dispute.seller] : message.role === 'seller' ? [dispute.buyer] : [dispute.buyer, dispute.seller];
  const preview = message.text ? message.text.slice(0, 200) : 'A photo was added.';
  return tell(to, {
    title: message.role === 'admin' ? 'Qup Market support replied' : 'New message in your case',
    body: preview.slice(0, 120),
    paragraphs: [`“${escape(preview)}”`],
    appPath: `/dispute/${dispute._id}`,
    webPath: `/disputes/${dispute._id}`,
    button: 'Reply in the case',
  });
}
