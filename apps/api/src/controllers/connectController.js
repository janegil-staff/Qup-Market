// apps/api/src/controllers/connectController.js
import { stripe } from '../config/stripe.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { handleOnce } from '../services/stripeEvents.js';

// Copy Stripe's account flags onto our user
export function applyAccountStatus(user, account) {
  user.stripe.detailsSubmitted = Boolean(account.details_submitted);
  user.stripe.chargesEnabled = Boolean(account.charges_enabled);
  user.stripe.payoutsEnabled = Boolean(account.payouts_enabled);
}

// POST /api/connect/onboard
// Creates an Express account (once) and returns a Stripe-hosted onboarding link.
export async function startOnboarding(req, res, next) {
  try {
    const user = req.user;
    if (user.isSeed) return res.status(403).json({ error: 'Demo accounts have no Stripe account', code: 'DEMO_ACCOUNT' });

    if (!user.stripe.accountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        country: user.country || 'NO',
        email: user.email,
        capabilities: {
          transfers: { requested: true },
        },
        business_type: 'individual',
        metadata: { userId: user._id.toString() },
      });
      user.stripe.accountId = account.id;
      await user.save();
    }

    const link = await stripe.accountLinks.create({
      account: user.stripe.accountId,
      type: 'account_onboarding',
      refresh_url: `${env.clientUrl}/sell/onboarding?refresh=1`,
      return_url: `${env.clientUrl}/sell/onboarding?done=1`,
    });

    res.json({ url: link.url });
  } catch (err) {
    next(err);
  }
}

// GET /api/connect/status
// Called when the seller comes back from Stripe; refreshes the flags.
export async function getStatus(req, res, next) {
  try {
    const user = req.user;
    // Demo sellers have a pretend payout setup – don't ask Stripe about it
    if (user.isSeed) return res.json({ connected: true, canSell: false, demo: true, detailsSubmitted: true, payoutsEnabled: false, requirements: [] });
    if (!user.stripe.accountId) {
      return res.json({ connected: false, canSell: false });
    }
    const account = await stripe.accounts.retrieve(user.stripe.accountId);
    applyAccountStatus(user, account);
    await user.save();

    res.json({
      connected: true,
      canSell: user.canSell,
      detailsSubmitted: user.stripe.detailsSubmitted,
      payoutsEnabled: user.stripe.payoutsEnabled,
      requirements: account.requirements?.currently_due || [],
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/connect/dashboard
// One-time login link to the seller's Stripe Express dashboard (payouts, bank account).
export async function dashboardLink(req, res, next) {
  try {
    if (req.user.isSeed) return res.status(403).json({ error: 'Demo accounts have no Stripe account', code: 'DEMO_ACCOUNT' });
    if (!req.user.stripe.accountId) {
      return res.status(400).json({ error: 'No Stripe account yet' });
    }
    const link = await stripe.accounts.createLoginLink(req.user.stripe.accountId);
    res.json({ url: link.url });
  } catch (err) {
    next(err);
  }
}

// POST /api/webhooks/stripe-connect  (raw body)
export async function connectWebhook(req, res) {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      env.stripeConnectWebhookSecret
    );
  } catch (err) {
    console.error('Webhook signature failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if ((env.stripeMode === 'live') !== event.livemode) {
    return res.json({ received: true, ignored: 'mode mismatch' });
  }

  try {
    const handled = await handleOnce(event, async () => {
      if (event.type === 'account.updated') {
        const account = event.data.object;
        const user = await User.findOne({ 'stripe.accountId': account.id });
        if (user) {
          applyAccountStatus(user, account);
          await user.save();
        }
      }
    });
    res.json({ received: true, duplicate: !handled });
  } catch (err) {
    console.error('Webhook handler error:', err);
    res.status(500).json({ error: 'Handler failed' });
  }
}
