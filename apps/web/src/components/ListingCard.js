// apps/web/src/components/ListingCard.js
import Link from 'next/link';
import Image from 'next/image';
import { formatPrice, CONDITION_LABELS, timeAgo } from '@/lib/format';

export default function ListingCard({ listing }) {
  const img = listing.images?.[0];
  return (
    <Link
      href={`/listings/${listing._id}`}
      className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative aspect-square bg-slate-100">
        {img ? (
          <Image
            src={img.url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-slate-400">No photo</div>
        )}
        {listing.status === 'reserved' && (
          <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white">
            Reserved
          </span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="line-clamp-1 text-sm font-medium">{listing.title}</p>
        <p className="text-base font-bold">{formatPrice(listing.priceOre)}</p>
        <p className="flex justify-between text-xs text-slate-500">
          <span>{listing.city || CONDITION_LABELS[listing.condition]}</span>
          <span>{timeAgo(listing.publishedAt)}</span>
        </p>
      </div>
    </Link>
  );
}
