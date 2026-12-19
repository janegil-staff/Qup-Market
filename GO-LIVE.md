# Going live with real payments

Do these in order. Keep the test setup running until step 6 is done.

> Qup DA is the merchant of record and is liable for refunds and chargebacks on every order.
> Have an accountant and, ideally, a lawyer look at the fee model, VAT and the terms before launch.

## 1. Fill in company details

Edit `apps/web/src/lib/company.js`: org number, address, support email.
Read through `/terms`, `/privacy` and `/buyer-protection` on the website and adjust anything that doesn't match how you run Qup Market.

## 2. Activate the live Stripe account

In the Stripe Dashboard, **leave the sandbox** and open the live **Qup DA** account (or create a new account named "Qup Market" under Qup DA, so it's separate from Qup Work):

1. **Activate payments**: business type (Qup DA, partnership), org number, representative with BankID/ID, Qup DA's bank account (IBAN) for platform payouts.
2. **Business website**: `https://market.qupda.com` – it must show terms, privacy, prices, contact info and what's sold (Stripe checks this).
3. **Product description**: "Online marketplace for second-hand goods between private individuals. Buyers pay the platform; the seller is paid after delivery is confirmed."
4. **Settings → Public details**: statement descriptor `QUP` (the API adds `MARKET`, so card statements show `QUP* MARKET`), support email and phone.

## 3. Set up Connect (live)

1. **Connect → Get started** → choose **Marketplace** → **You collect payments and pay recipients**.
2. Connected account type: **Express**. Loss liability: **platform** (required with separate charges and transfers).
3. **Settings → Connect → Branding**: name "Qup Market", icon (`apps/mobile/assets/icon.png`), brand color `#13233A`.
4. **Settings → Connect → Onboarding options**: countries = Norway. Business type = Individual.
5. **Settings → Connect → Payouts**: daily automatic payouts are fine – our transfers use `source_transaction`.

## 4. Live keys and webhooks

1. **Developers → API keys** (live): copy `sk_live_…` and `pk_live_…`.
2. **Developers → Webhooks → Add destination**, twice:

| URL | Events from | Events |
|---|---|---|
| `https://<api>/api/webhooks/stripe` | Your account | `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.dispute.created`, `charge.dispute.closed` |
| `https://<api>/api/webhooks/stripe-connect` | Connected accounts | `account.updated` |

3. **Settings → Payment method domains → Add** `market.qupda.com` (turns on Apple Pay and Google Pay on the website).
4. Turn on **Radar** default rules (included) and consider a rule to block payments when the CVC check fails.

## 5. Switch the environment

| Where | Variable | Value |
|---|---|---|
| DigitalOcean (API) | `STRIPE_SECRET_KEY` | `sk_live_…` |
| DigitalOcean (API) | `STRIPE_WEBHOOK_SECRET` | live "Your account" signing secret |
| DigitalOcean (API) | `STRIPE_CONNECT_WEBHOOK_SECRET` | live "Connected accounts" signing secret |
| Vercel (web) | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_…` |
| eas.json (app, production) | `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_…` |

The API reads the mode from the key: with `sk_live_` the "Test mode" note disappears from the website, test webhooks are ignored, and the app turns off Google Pay's test environment.

**Live and test data don't mix.** Seller Stripe accounts created in test mode don't exist in live mode – every seller sets up payouts again. Use a fresh database (e.g. `/qup-market-live`) for launch.

## 6. Apple Pay in the app

1. Apple Developer → **Identifiers → Merchant IDs → +** → `merchant.com.qup.market`.
2. Stripe Dashboard → **Settings → Payment methods → Apple Pay → iOS certificates → Add** and follow the steps.
3. Rebuild the app with EAS (`--profile production`).

Physical goods may be paid with Stripe in iOS and Android apps – no in-app purchase needed.

## 7. Money check

Default fees: buyer protection **5 % + 15 kr** of the item price, sellers keep 100 %. Approximate Stripe costs per order (check current prices on stripe.com/no/pricing and stripe.com/no/connect/pricing):

| | 600 kr chair + 99 kr shipping |
|---|---|
| Buyer pays | 744 kr |
| Seller gets | 699 kr |
| Qup Market keeps | 45 kr |
| Card fee (≈2.4 % + 2 kr) | ≈ −20 kr |
| Payout fee (≈0.25 % + 5 kr) | ≈ −7 kr |
| Monthly active seller (≈15 kr, once per seller per month) | ≈ −15 kr |
| **Left (before VAT)** | **≈ 3 kr** (more when a seller sells several items a month) |

Adjust with `BUYER_FEE_PERCENT`, `BUYER_FEE_FIXED_ORE` and `SELLER_FEE_PERCENT` in DigitalOcean – the website and app read them from `GET /api/config`.

**VAT (MVA):** once Qup DA's taxable sales pass the registration threshold (50 000 kr in 12 months), the fee is subject to 25 % VAT, and the fee amounts above include it. Check with your accountant.

## 8. First live test

1. Sell a cheap item (e.g. 20 kr) with your own seller account, buy it with a real card from another account.
2. Ship, confirm, check that the transfer appears in the connected account.
3. Refund it from the admin desk (open a case first), and check the refund in Stripe.
