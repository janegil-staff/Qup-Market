<p align="center">
  <img src="docs/banner.png" alt="Qup Market – Second-hand, without the gamble." width="100%" />
</p>

# Qup Market

A second-hand marketplace where **the buyer's money is held until the item arrives**. Buyers pay by card, Qup Market holds the payment, the seller ships, and the seller is paid only when the buyer confirms – or automatically after 7 days. If something is wrong, the buyer opens a case and the money stays frozen until it's resolved.

Built as one product across three apps: a **Node.js API**, a **Next.js website** and an **Expo app** for iOS and Android.

> Runs in **Stripe test mode**. Pay with `4242 4242 4242 4242`, any future date, any CVC.

**Live:** [market.qupda.com](https://market.qupda.com) · **Made by** [Qup DA](https://www.qupda.com)

---

## How the money moves

```mermaid
sequenceDiagram
    autonumber
    actor B as Buyer
    participant Q as Qup Market API
    participant S as Stripe
    actor V as Seller

    B->>Q: Checkout (listing reserved for 30 min)
    Q->>S: Create PaymentIntent (transfer_group per order)
    B->>S: Pays with card / Apple Pay / Google Pay
    S-->>Q: Webhook payment_intent.succeeded
    Note over Q: Order = paid · money held on the platform
    V->>Q: Mark as shipped + tracking number
    alt Buyer confirms "Received, all OK"
        B->>Q: Confirm
    else No answer within 7 days
        Q->>Q: Auto-release job
    end
    Q->>S: Transfer seller's share to their connected account
    Note over V: Seller paid (item price + shipping − 5 % fee)
```

Payments use Stripe Connect's **separate charges and transfers**: the charge lands on the platform, and a transfer to the seller's Express account is created only when the order completes. Transfers are tied to the original charge (`source_transaction`) and use per-order idempotency keys, so a double click, a retry or a crash can never pay a seller twice.

## Features

**Buying**
- Search, categories, filters and sorting; listing pages with photo galleries
- Checkout with shipping or pickup and a Norwegian address form
- Atomic reservation – two buyers can't pay for the same item
- Stripe Payment Element (web) and native PaymentSheet (app): card, Apple Pay, Google Pay
- Payments that arrive after the item was taken are refunded automatically

**Selling**
- Seller onboarding with Stripe Connect Express (ID check and bank account handled by Stripe)
- Listing form with up to 8 photos (Cloudinary, size-capped, GPS data stripped)
- Live payout preview after the 5 % fee; drafts and publishing
- Ship with tracking number, or mark as handed over for pickup
- Earnings overview: on hold, paid out, Stripe balance

**Trust**
- Disputes: buyer reports a problem with photos, money is frozen, both sides chat in a case
- Outcomes: buyer withdraws, seller refunds, or an admin decides (full refund, partial refund, or pay the seller)
- Bank chargebacks (`charge.dispute.created`) freeze the order automatically
- Blind two-way reviews – neither side sees the other's review until both have written one or the window closes
- Public seller profiles with rating breakdown

**Accounts and safety**
- Password reset by email (hashed one-hour tokens; changing the password logs out every device)
- Emails for every order step and case message, plus a receipt (Resend)
- Delete my account on web and app – listings removed, user anonymised, order records kept
- Rate limits on login, sign-up and password reset
- Report a listing; admins can remove listings or block sellers

**Admin dashboard** (`/admin`)
- Overview: sales, fees earned, money on hold, open cases and reports, paid orders per day
- Orders, users and listings with search and filters; dispute desk; reported listings
- Roles: user, moderator (admin pages, no role changes) and admin; `ADMIN_EMAILS` are always admin
- Demo data: one click fills the market with sellers, listings with matching photos (Pexels or Openverse), orders in every state, reviews, a case and reports – and one click removes it

**App extras**
- Push notifications on every order change: *"You sold something – ship it now"*, *"Your item is on its way"*, *"You've been paid"*
- Camera and photo library upload, pull to refresh, infinite scroll

## Tech

| | |
|---|---|
| **API** | Node.js, Express, MongoDB/Mongoose 9, Stripe Connect, Cloudinary, Resend, Expo push |
| **Website** | Next.js 16 (App Router), Tailwind CSS 4, Stripe Payment Element |
| **App** | Expo SDK 58, Expo Router, `@stripe/stripe-react-native`, expo-notifications |
| **Hosting** | DigitalOcean App Platform (API), Vercel (web), EAS (app builds) |

Plain JavaScript throughout. Money is stored as integers in øre to avoid floating-point errors.

## Project structure

```
qup-market/
├── apps/
│   ├── api/          Express API
│   │   └── src/
│   │       ├── controllers/   request logic
│   │       ├── routes/        route definitions only
│   │       ├── models/        User, Listing, Order, Dispute, Review
│   │       ├── services/      payouts, disputes, reviews, push, background jobs
│   │       └── middleware/
│   ├── web/          Next.js website
│   └── mobile/       Expo app (outside the npm workspace – own React version)
├── .do/app.yaml      DigitalOcean App Platform spec
└── DEPLOY.md         Deployment checklist
```

### Background jobs

Run inside the API process (one instance):

| Job | Every | Does |
|---|---|---|
| `expireStaleOrders` | 1 min | Cancels unpaid checkouts after 30 min and puts the item back on sale |
| `autoReleaseDueOrders` | 5 min | Pays sellers when the buyer hasn't answered within 7 days; retries failed transfers with backoff |
| `revealDueReviews` | 15 min | Publishes blind reviews when the review window closes |

## Running locally

Requirements: Node.js 20+, a MongoDB database, a Stripe **sandbox** with Connect enabled, a Cloudinary account, and the [Stripe CLI](https://docs.stripe.com/stripe-cli).

```bash
git clone https://github.com/janegil-staff/qup-market.git
cd qup-market
npm install                       # API + website (npm workspaces)
(cd apps/mobile && npm install)   # Expo app

cp apps/api/.env.example apps/api/.env          # fill in MongoDB, Stripe, Cloudinary
cp apps/web/.env.example apps/web/.env.local    # pk_test_ key
cp apps/mobile/.env.example apps/mobile/.env    # pk_test_ key
```

Then, in separate terminals:

```bash
stripe listen --forward-to localhost:4000/api/webhooks/stripe \
              --forward-connect-to localhost:4000/api/webhooks/stripe-connect
npm run dev:api       # http://localhost:4000
npm run dev:web       # http://localhost:3000
npm run dev:mobile    # scan the QR code with Expo Go
```

Put the `whsec_…` that `stripe listen` prints into both `STRIPE_WEBHOOK_SECRET` and `STRIPE_CONNECT_WEBHOOK_SECRET`.

### Trying the whole flow

1. Sign up as a seller, set up payouts (Stripe accepts test details in the sandbox) and publish a listing.
2. Sign up as a second user and buy it with `4242 4242 4242 4242`.
3. As the seller, mark it as shipped. As the buyer, confirm it arrived.
4. Open the seller's connected account in the Stripe dashboard – the transfer is there.
5. Leave reviews on both sides. Try a dispute and resolve it at `/admin/disputes` (your email must be in `ADMIN_EMAILS`).

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` |
| Sellers | `POST /api/connect/onboard` · `GET /api/connect/status` · `POST /api/connect/dashboard` |
| Listings | `GET /api/listings` · `GET /api/listings/:id` · `POST /api/listings` · `PATCH /api/listings/:id` · `POST /api/listings/:id/publish` |
| Orders | `POST /api/orders/checkout` · `GET /api/orders` · `POST /api/orders/:id/ship` · `POST /api/orders/:id/confirm` · `GET /api/orders/earnings` |
| Disputes | `POST /api/orders/:id/dispute` · `GET /api/disputes/:id` · `POST /api/disputes/:id/messages` · `POST /api/admin/disputes/:id/resolve` |
| Reviews | `POST /api/orders/:id/review` · `POST /api/reviews/:id/reply` · `GET /api/users/:id/reviews` |
| Account | `POST /api/auth/forgot-password` · `POST /api/auth/reset-password` · `DELETE /api/users/me` · `POST /api/listings/:id/report` |
| Webhooks | `POST /api/webhooks/stripe` · `POST /api/webhooks/stripe-connect` |

## Deploying

See [DEPLOY.md](DEPLOY.md).

---

© Qup DA, Bergen
