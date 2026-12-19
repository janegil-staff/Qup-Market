// apps/web/src/components/ListingCard.js
import Link from 'next/link';
import Image from 'next/image';
import { CONDITION_LABELS, timeAgo } from '@/lib/format';
import PriceTag from './PriceTag';

export default function ListingCard({ listing, priority = false }) {
  const img = listing.images?.[0];
  return (
    <Link href={`/listings/${listing._id}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-mist">
        {img ? (
          <Image
            src={img.url}
            alt={listing.title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-slate">No photo</div>
        )}
        <PriceTag ore={listing.priceOre} size="sm" className="absolute bottom-3 left-0" />
        {listing.isSeed && (
          <span className="absolute left-2 top-2 rounded bg-snow/90 px-1.5 py-0.5 text-[11px] font-semibold text-slate">Demo</span>
        )}
        {listing.status === 'reserved' && (
          <span className="absolute right-2 top-2 rounded bg-ink px-2 py-0.5 text-xs font-semibold text-snow">
            Reserved
          </span>
        )}
      </div>
      <h3 className="mt-2.5 line-clamp-1 font-sans text-[15px] font-medium group-hover:underline">
        {listing.title}
      </h3>
      <p className="flex justify-between gap-2 text-[13px] text-slate">
        <span className="truncate">{listing.city || CONDITION_LABELS[listing.condition]}</span>
        <span className="shrink-0">{timeAgo(listing.publishedAt)}</span>
      </p>
    </Link>
  );
}
