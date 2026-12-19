// apps/web/src/app/buyer-protection/page.js
import Link from 'next/link';
import { serverGet } from '@/lib/serverApi';
import { DEFAULT_CONFIG, feeText, buyerFee } from '@/lib/fees';
import { formatPrice } from '@/lib/format';
import LegalPage, { Section } from '@/components/LegalPage';

export const metadata = { title: 'Buyer protection' };

export default async function BuyerProtectionPage() {
  const cfg = await serverGet('/api/config', { revalidate: 300 });
  const config = cfg?.fees ? cfg : DEFAULT_CONFIG;
  const days = cfg?.orders?.autoReleaseDays ?? 7;

  return (
    <LegalPage
      title="Buyer protection"
      updated="19 December 2026"
      intro="Every purchase on Qup Market is paid through us. We hold the money until you have the item."
    >
      <Section title="How it works">
        <p>
          You pay Qup Market, not the seller. The seller ships the item or hands it over, and you confirm in your
          order that it arrived as described. Only then is the seller paid.
        </p>
        <p>
          If you don't confirm or report a problem within {days} days after the seller marks the item as shipped,
          the seller is paid automatically.
        </p>
      </Section>

      <Section title="What's covered">
        <ul>
          <li>The item never arrived.</li>
          <li>The item is significantly different from the listing.</li>
          <li>The item arrived damaged.</li>
          <li>You received the wrong item.</li>
        </ul>
        <p>
          Report the problem from your order before you confirm it. The money stays on hold while the case is open.
          You and the seller can sort it out in the case, or Qup Market decides. If you get a full refund, the buyer
          protection fee is refunded too.
        </p>
      </Section>

      <Section title="What's not covered">
        <ul>
          <li>Items you've already confirmed as received.</li>
          <li>Payments made outside Qup Market, for example by bank transfer or Vipps directly to the seller.</li>
          <li>Changing your mind about an item that matches its listing.</li>
        </ul>
      </Section>

      <Section title="The fee">
        <p>
          Buyer protection costs <strong>{feeText(config)}</strong> of the item price, shown before you pay. It
          covers card processing, holding the payment and handling cases. For a 500 kr item, that's{' '}
          {formatPrice(buyerFee(50000, config))}. Sellers keep the full price.
        </p>
      </Section>

      <p className="text-sm text-slate">
        The full rules are in our <Link href="/terms">terms of use</Link>.
      </p>
    </LegalPage>
  );
}
