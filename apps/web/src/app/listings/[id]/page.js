// apps/web/src/app/listings/[id]/page.js
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverGet } from '@/lib/serverApi';
import { formatPrice, formatDate, CATEGORY_LABELS, CONDITION_LABELS } from '@/lib/format';
import ImageGallery from '@/components/ImageGallery';
import Stars from '@/components/Stars';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await serverGet(`/api/listings/${id}`);
  if (!data?.listing) return { title: 'Listing not found' };
  const l = data.listing;
  return {
    title: l.title,
    description: `${formatPrice(l.priceOre)} · ${CONDITION_LABELS[l.condition]} · ${l.description?.slice(0, 140)}`,
    openGraph: { images: l.images?.[0]?.url ? [l.images[0].url] : [] },
  };
}

export default async function ListingPage({ params }) {
  const { id } = await params;
  const data = await serverGet(`/api/listings/${id}`, { revalidate: 10 });
  if (!data?.listing) notFound();

  const l = data.listing;
  const seller = l.seller;
  const available = l.status === 'active';

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <ImageGallery images={l.images} title={l.title} />

      <div className="space-y-5">
        <div>
          <p className="text-sm text-slate-500">
            <Link href={`/?category=${l.category}`} className="hover:underline">
              {CATEGORY_LABELS[l.category]}
            </Link>
            {l.city && ` · ${l.city}`}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{l.title}</h1>
          <p className="mt-2 text-3xl font-extrabold">{formatPrice(l.priceOre)}</p>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <Tag>{CONDITION_LABELS[l.condition]}</Tag>
          {l.shipping?.offered && (
            <Tag>Shipping {l.shipping.priceOre ? formatPrice(l.shipping.priceOre) : 'free'}</Tag>
          )}
          {l.pickup && <Tag>Pickup</Tag>}
        </div>

        <div className="card space-y-3 p-4">
          {available ? (
            <>
              <Link href={`/checkout/${l._id}`} className="btn-primary w-full py-3 text-base">
                Buy now
              </Link>
              <p className="text-center text-xs text-slate-500">
                🔒 Your money is held by Qup Market until you confirm the item arrived.
              </p>
            </>
          ) : (
            <p className="rounded-xl bg-amber-50 p-3 text-center text-sm font-medium text-amber-800">
              {l.status === 'reserved' ? 'Someone is buying this right now' : 'This item is no longer available'}
            </p>
          )}
        </div>

        <Link href={`/users/${seller._id}`} className="card flex items-center gap-3 p-4 hover:bg-slate-50">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
            {seller.name?.[0]?.toUpperCase()}
          </span>
          <div>
            <p className="font-semibold">{seller.name}</p>
            <Stars value={seller.ratingAvg} count={seller.ratingCount} />
            <p className="text-xs text-slate-500">Member since {formatDate(seller.createdAt)}</p>
          </div>
        </Link>

        {l.description && (
          <div>
            <h2 className="mb-2 font-semibold">Description</h2>
            <p className="whitespace-pre-line text-slate-700">{l.description}</p>
          </div>
        )}
        <p className="text-xs text-slate-400">
          Published {formatDate(l.publishedAt)} · {l.views} views
        </p>
      </div>
    </div>
  );
}

function Tag({ children }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">{children}</span>;
}
