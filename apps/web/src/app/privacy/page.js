// apps/web/src/app/privacy/page.js
import { COMPANY } from '@/lib/company';
import LegalPage, { Section } from '@/components/LegalPage';

export const metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="19 December 2026"
      intro="What we collect when you use Qup Market, why, and who we share it with."
    >
      <Section title="Who is responsible">
        <p>
          {COMPANY.name} (org. no. {COMPANY.orgNumber}), {COMPANY.address}, is the controller for personal data on
          Qup Market. Contact: <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
        </p>
      </Section>

      <Section title="What we collect">
        <ul>
          <li><strong>Account:</strong> name, email, password (stored encrypted), country.</li>
          <li><strong>Listings:</strong> titles, descriptions, prices, city and photos. Location data is removed from photos when you upload them.</li>
          <li><strong>Orders:</strong> what you bought or sold, amounts, delivery address and phone number, tracking numbers.</li>
          <li><strong>Cases and reviews:</strong> messages, photos and ratings you write.</li>
          <li><strong>Payments:</strong> handled by Stripe. We see payment status and the last digits of cards, never full card numbers.</li>
          <li><strong>App:</strong> a push notification token if you allow notifications.</li>
        </ul>
      </Section>

      <Section title="Why we use it">
        <ul>
          <li><strong>To run the marketplace</strong> – accounts, listings, orders, payouts, cases and notifications (contract).</li>
          <li><strong>To keep accounting records</strong> – transaction records are kept for 5 years under the Norwegian Bookkeeping Act (legal obligation).</li>
          <li><strong>To prevent fraud and abuse</strong> (legitimate interest).</li>
        </ul>
        <p>We don't sell your data, and we don't use it for advertising.</p>
      </Section>

      <Section title="Who we share it with">
        <ul>
          <li><strong>The other party in an order</strong> – the seller sees the buyer's name and delivery address after payment.</li>
          <li><strong>Stripe</strong> – payments, payouts and identity checks of sellers. Stripe is its own controller for the identity checks.</li>
          <li><strong>MongoDB Atlas</strong> – database hosting.</li>
          <li><strong>DigitalOcean</strong> – API hosting (Amsterdam).</li>
          <li><strong>Vercel</strong> – website hosting.</li>
          <li><strong>Cloudinary</strong> – photo storage.</li>
          <li><strong>Expo</strong> – delivering push notifications to the app.</li>
        </ul>
        <p>
          Some of these companies are based in the USA. Transfers outside the EEA are covered by the EU's standard
          contractual clauses or the EU–US Data Privacy Framework.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          Account data is kept while you have an account. When you delete it, we delete or anonymise your data within
          30 days, except order and payment records, which we must keep for 5 years.
        </p>
      </Section>

      <Section title="On your device">
        <p>
          We store your login on your device (browser storage on the website, secure storage in the app). We don't use
          tracking cookies or advertising trackers.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can ask to see, correct, export or delete your data, and object to how we use it. Write to{' '}
          <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. You can also complain to the Norwegian Data
          Protection Authority (<a href="https://www.datatilsynet.no" target="_blank" rel="noopener noreferrer">Datatilsynet</a>).
        </p>
      </Section>
    </LegalPage>
  );
}
