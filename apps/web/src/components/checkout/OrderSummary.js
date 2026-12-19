// apps/web/src/components/checkout/OrderSummary.js
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { formatPrice, CONDITION_LABELS } from '@/lib/format';
import { buyerFee } from '@/lib/fees';
import { useConfig } from '@/lib/useConfig';

export default function OrderSummary({ listing, delivery }) {
  const config = useConfig();
  const shippingOre = delivery === 'shipping' ? listing.shipping?.priceOre || 0 : 0;
  const protectionOre = buyerFee(listing.priceOre, config);
  const total = listing.priceOre + shippingOre + protectionOre;

  return (
    <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
      <div className="flex gap-4">
        <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md bg-mist">
          {listing.images?.[0] && (
            <Image src={listing.images[0].url} alt="" fill sizes="80px" className="object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-medium leading-snug">{listing.title}</p>
          <p className="text-sm text-slate">{CONDITION_LABELS[listing.condition]}</p>
          <p className="text-sm text-slate">Sold by {listing.seller?.name}</p>
        </div>
      </div>

      <dl className="space-y-2 border-y border-frost py-4 text-sm">
        <Row label="Item" value={formatPrice(listing.priceOre)} />
        <Row
          label={delivery === 'pickup' ? 'Pickup' : 'Shipping'}
          value={shippingOre ? formatPrice(shippingOre) : 'Free'}
        />
        <Row
          label={
            <Link href="/buyer-protection" target="_blank" className="underline decoration-frost underline-offset-4 hover:decoration-ink">
              Buyer protection
            </Link>
          }
          value={formatPrice(protectionOre)}
        />
      </dl>
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">Total</span>
        <span className="font-display text-3xl font-extrabold tabular-nums">{formatPrice(total)}</span>
      </div>

      <div className="rounded-lg bg-pine/8 p-4 text-sm text-ink-soft">
        <p className="font-semibold text-pine">Your money is held, not sent</p>
        <p className="mt-1">
          The seller is paid only after you confirm the item arrived as described. If something is wrong,
          you can report it and we'll sort it out.
        </p>
      </div>
    </aside>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
