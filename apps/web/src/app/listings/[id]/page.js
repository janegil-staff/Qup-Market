// apps/web/src/app/listings/[id]/page.js
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverGet } from '@/lib/serverApi';
import { formatPrice, formatDate, CATEGORY_LABELS, CONDITION_LABELS } from '@/lib/format';
import ImageGallery from '@/components/ImageGallery';
import PriceTag from '@/components/PriceTag';
import Stars from '@/components/Stars';
import ReportListing from '@/components/ReportListing';
import { buyerFee, DEFAULT_CONFIG } from '@/lib/fees';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await serverGet(`/api/listings/${id}`);
  if (!data?.listing) return { title: 'Listing not found' };
  const l = data.listing;
  return {
    title: l.title,
    description: `${formatPrice(l.priceOre)}, ${CONDITION_LABELS[l.condition].toLowerCase()}. ${l.description?.slice(0, 140) || ''}`,
    openGraph: { images: l.images?.[0]?.url ? [l.images[0].url] : [] },
  };
}

export default async function ListingPage({ params }) {
  const { id } = await params;
  const [data, cfg] = await Promise.all([
    serverGet(`/api/listings/${id}`, { revalidate: 10 }),
    serverGet('/api/config', { revalidate: 300 }),
  ]);
  if (!data?.listing) notFound();
  const config = cfg?.fees ? cfg : DEFAULT_CONFIG;

  const l = data.listing;
  const seller = l.seller;
  const available = l.status === 'active';
  const shippingText = l.shipping?.offered
    ? l.shipping.priceOre
      ? `Shipping ${formatPrice(l.shipping.priceOre)}`
      : 'Free shipping'
    : null;

  return (
    <div className="space-y-6">
      <nav className="text-sm text-slate" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Browse</Link>
        <span className="mx-2">/</span>
        <Link href={`/?category=${l.category}`} className="hover:text-ink">{CATEGORY_LABELS[l.category]}</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <ImageGallery images={l.images} title={l.title} />

        <div className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{l.title}</h1>
            <div className="space-y-1.5">
              <PriceTag ore={l.priceOre} size="lg" className="-ml-1" />
              <p className="text-sm text-slate">
                {formatPrice(l.priceOre + buyerFee(l.priceOre, config))} with{' '}
                <Link href="/buyer-protection" className="underline decoration-frost underline-offset-4 hover:text-ink">
                  buyer protection
                </Link>
                , plus shipping
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-frost bg-frost text-sm">
            <Fact label="Condition" value={CONDITION_LABELS[l.condition]} />
            <Fact label="Location" value={l.city || 'Not given'} />
            <Fact label="Shipping" value={shippingText || 'Not offered'} />
            <Fact label="Pickup" value={l.pickup ? 'Possible' : 'Not offered'} />
          </dl>

          {l.isSeed ? (
            <p className="rounded-lg bg-mist px-4 py-3 text-sm">
              <span className="font-semibold">Demo listing.</span> It shows how Qup Market works, but it can’t be bought.
            </p>
          ) : available ? (
            <div className="space-y-3">
              <Link href={`/checkout/${l._id}`} className="btn-primary w-full py-3.5 text-base">
                Buy now
              </Link>
              <p className="flex gap-2.5 text-sm text-slate">
                <svg aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-pine" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1.5 2.5 3.5v4c0 3.2 2.3 5.8 5.5 7 3.2-1.2 5.5-3.8 5.5-7v-4z" stroke="currentColor" strokeWidth="1.4" />
                  <path d="m5.5 8 1.8 1.8L10.8 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Qup Market holds your payment until you confirm the item arrived as described.
              </p>
            </div>
          ) : (
            <p className="rounded-lg bg-mist px-4 py-3 text-sm font-medium">
              {l.status === 'reserved'
                ? 'Someone is paying for this item right now. It goes back on sale if they don’t finish within 30 minutes.'
                : 'This item has been sold or taken down.'}
            </p>
          )}

          <Link href={`/users/${seller._id}`} className="flex items-center gap-4 border-y border-frost py-5 hover:bg-white/60">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-bold text-snow">
              {seller.name?.[0]?.toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{seller.name}</span>
              <Stars value={seller.ratingAvg} count={seller.ratingCount} />
              <span className="block text-[13px] text-slate">On Qup Market since {formatDate(seller.createdAt)}</span>
            </span>
          </Link>

          {l.description && (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">From the seller</h2>
              <p className="max-w-prose whitespace-pre-line text-ink-soft">{l.description}</p>
            </section>
          )}

          <p className="text-[13px] text-slate">
            Listed {formatDate(l.publishedAt)}, seen {l.views} {l.views === 1 ? 'time' : 'times'}
          </p>
          <ReportListing listingId={l._id} sellerId={seller._id} />
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="bg-white px-4 py-3">
      <dt className="text-[13px] text-slate">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
