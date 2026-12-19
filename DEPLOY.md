# Deploying Qup Market

Everything stays in **Stripe test mode** – it's a portfolio project. Buyers pay with test cards.

## 1. Push the repo

```bash
git push origin main
```

## 2. MongoDB Atlas

- **Network Access → Add IP Address → Allow access from anywhere (0.0.0.0/0).**
  DigitalOcean App Platform doesn't have a fixed outgoing IP.
- Use a strong database password. Copy the connection string with `/qup-market` as the database name.

## 3. API on DigitalOcean App Platform

1. **Create App → GitHub → janegil-staff/qup-market**, or `doctl apps create --spec .do/app.yaml`.
2. Source directory: `apps/api`. Run command: `node src/server.js`. Region: Amsterdam.
3. Fill in every `CHANGE_ME` environment variable (mark them as encrypted).
   - `JWT_SECRET`: `openssl rand -hex 32`
   - `STRIPE_SECRET_KEY`: the sandbox `sk_test_…`
   - Leave the two webhook secrets for step 5, then redeploy.
4. **Instances: exactly 1** – the background jobs run inside the API.
5. When it's live, open `https://<your-app>.ondigitalocean.app/api/health` → `{"ok":true}`.

## 3b. Email (Resend)

1. In Resend: **Domains → Add domain → `qupda.com`** and add the DNS records it shows (SPF, DKIM) at your DNS provider.
2. **API Keys → Create** a key with "Sending access" and put it in DigitalOcean as `RESEND_API_KEY`.
3. `EMAIL_FROM` = `Qup Market <noreply@qupda.com>` (any address on the verified domain).

Without a key the API prints emails in the logs instead of sending them – handy locally, not in production.

## 4. Website on Vercel

1. **Add New Project → janegil-staff/qup-market**.
2. **Root Directory: `apps/web`**. Framework: Next.js.
3. Environment variables:
   - `NEXT_PUBLIC_API_URL` = `https://<your-app>.ondigitalocean.app`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` = the sandbox `pk_test_…`
4. **Settings → Domains → add `market.qupda.com`**, then at your DNS provider:
   `CNAME market → cname.vercel-dns.com`

## 5. Stripe webhooks (sandbox)

In the Stripe sandbox: **Developers → Webhooks → Add destination**, twice:

| Endpoint URL | Events from | Events |
|---|---|---|
| `https://<api>/api/webhooks/stripe` | Your account | `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.dispute.created` |
| `https://<api>/api/webhooks/stripe-connect` | Connected accounts | `account.updated` |

Copy each **Signing secret** (`whsec_…`) into DigitalOcean:
`STRIPE_WEBHOOK_SECRET` and `STRIPE_CONNECT_WEBHOOK_SECRET`. Redeploy.

## 6. Mobile app (EAS)

```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init                 # adds the project id (also turns on push)
# put the API address into eas.json (preview + production)
npx eas-cli@latest build --profile preview --platform android   # installable test build
npx eas-cli@latest build --profile production --platform all    # store builds
```

Store submission: `npx eas-cli@latest submit --platform ios|android`.
Apple Pay needs the merchant id `merchant.com.qup.market` registered in your Apple Developer account.

## 7. Smoke test

1. Sign up on market.qupda.com, set up payouts (Stripe test onboarding), publish a listing.
2. Buy it with another account: `4242 4242 4242 4242`.
3. Ship it, confirm it, leave reviews. Check the seller's connected account in Stripe.
4. Open `/admin/disputes` and `/admin/reports` with an email from `ADMIN_EMAILS`.
5. Try "Forgot password?" and check that the email arrives.
