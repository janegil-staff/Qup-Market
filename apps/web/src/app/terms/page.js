// apps/web/src/app/terms/page.js
import Link from 'next/link';
import { serverGet } from '@/lib/serverApi';
import { DEFAULT_CONFIG, feeText } from '@/lib/fees';
import { COMPANY } from '@/lib/company';
import LegalPage, { Section } from '@/components/LegalPage';

export const metadata = { title: 'Terms of use' };

export default async function TermsPage() {
  const cfg = await serverGet('/api/config', { revalidate: 300 });
  const config = cfg?.fees ? cfg : DEFAULT_CONFIG;
  const days = cfg?.orders?.autoReleaseDays ?? 7;
  const window = cfg?.orders?.paymentWindowMinutes ?? 30;

  return (
    <LegalPage title="Terms of use" updated="19 December 2026" intro="The rules for buying and selling on Qup Market.">
      <Section title="1. Who we are">
        <p>
          Qup Market is run by {COMPANY.name}, org. no. {COMPANY.orgNumber}, {COMPANY.address}. Contact us at{' '}
          <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
        </p>
      </Section>

      <Section title="2. What Qup Market is">
        <p>
          Qup Market is a marketplace where private people buy and sell used items. The sale is an agreement between
          the buyer and the seller. {COMPANY.name} is not a party to it, doesn't own the items and doesn't inspect them.
        </p>
        <p>
          Purchases from private sellers are not covered by the Norwegian Consumer Purchases Act (forbrukerkjøpsloven)
          or the right of withdrawal (angrerett). Our <Link href="/buyer-protection">buyer protection</Link> applies
          instead, as described below.
        </p>
      </Section>

      <Section title="3. Your account">
        <ul>
          <li>You must be at least 18 years old.</li>
          <li>Give correct information and keep your password to yourself. You're responsible for what happens on your account.</li>
          <li>One person, one account. Accounts can't be sold or transferred.</li>
        </ul>
      </Section>

      <Section title="4. Selling">
        <ul>
          <li>You may only sell items you own and have the right to sell.</li>
          <li>Describe the item honestly, including flaws, and use your own photos.</li>
          <li>
            To receive money you must set up payouts with our payment provider, Stripe, and accept the{' '}
            <a href="https://stripe.com/connect-account/legal" target="_blank" rel="noopener noreferrer">
              Stripe Connected Account Agreement
            </a>
            . Stripe verifies your identity.
          </li>
          <li>When an item is paid, ship it with tracking or hand it over within 5 days.</li>
          <li>You're paid when the buyer confirms the item arrived, or automatically {days} days after you mark it as shipped, unless a problem has been reported.</li>
        </ul>
        <p>
          <strong>Not allowed:</strong> weapons and ammunition, alcohol, tobacco and vaping products, medicines and
          drugs, counterfeit or stolen goods, live animals, adult content, recalled or unsafe products, personal data,
          and anything else that's illegal to sell in Norway.
        </p>
      </Section>

      <Section title="5. Buying and paying">
        <ul>
          <li>
            You pay the price, shipping if any, and a buyer protection fee of {feeText(config)} of the item price.
            The total is shown before you pay.
          </li>
          <li>Payments are processed by Stripe. Qup Market never sees your full card number.</li>
          <li>The item is reserved for you for {window} minutes while you pay.</li>
          <li>Only pay through Qup Market. Payments made outside the platform aren't protected.</li>
        </ul>
      </Section>

      <Section title="6. Problems with an order">
        <p>
          If an item doesn't arrive, is significantly not as described, is damaged or is the wrong item, report it
          from the order before you confirm it. The money stays on hold. Buyer and seller can agree on a solution in
          the case. If you can't agree, Qup Market decides based on the listing, messages, photos and tracking. We can
          refund the buyer in full or in part, or pay the seller.
        </p>
        <p>
          If you dispute a card payment with your bank instead, the bank's decision applies, and we may take back a
          payout already sent to the seller while the bank decides.
        </p>
      </Section>

      <Section title="7. Fees">
        <p>
          Listing and selling are free. Buyers pay the buyer protection fee. Stripe may charge sellers for currency
          conversion if they choose a payout account in another currency.
        </p>
      </Section>

      <Section title="8. Reviews and messages">
        <p>
          Reviews must be honest and about the purchase. No threats, harassment, personal data or attempts to move
          payment outside Qup Market. We can remove content that breaks these rules.
        </p>
      </Section>

      <Section title="9. Our responsibility">
        <p>
          We run the marketplace with care, but we don't guarantee the items, the sellers' descriptions or that the
          service is always available. Our liability is limited to what follows from Norwegian law, and never more
          than the fees you've paid to us in the last 12 months, except for gross negligence or intent.
        </p>
      </Section>

      <Section title="10. Suspension">
        <p>
          We can remove listings and suspend or close accounts that break these terms, are used for fraud, or that
          Stripe can't verify. You can delete your account at any time. Orders in progress must be completed first.
        </p>
      </Section>

      <Section title="11. Changes and law">
        <p>
          We'll tell you about important changes before they take effect. Norwegian law applies. Disputes go to the
          court for the district where {COMPANY.name} is registered, unless mandatory law says otherwise.
        </p>
      </Section>
    </LegalPage>
  );
}
