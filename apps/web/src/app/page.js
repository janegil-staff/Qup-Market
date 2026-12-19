// apps/web/src/app/page.js
import Link from 'next/link';
import { serverGet } from '@/lib/serverApi';
import ListingCard from '@/components/ListingCard';
import SearchFilters from '@/components/SearchFilters';

const KEYS = ['q', 'category', 'condition', 'minPrice', 'maxPrice', 'sort', 'page'];

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  const params = Object.fromEntries(KEYS.filter((k) => sp?.[k]).map((k) => [k, String(sp[k])]));
  const query = new URLSearchParams(params).toString();
  const data = await serverGet(`/api/listings${query ? `?${query}` : ''}`, { revalidate: 15 });

  const page = Number(params.page) || 1;
  const pageHref = (n) => `/?${new URLSearchParams({ ...params, page: String(n) })}`;
  const filtered = Object.keys(params).some((k) => k !== 'page');

  return (
    <div className="space-y-8">
      {!filtered && (
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-emerald-800 px-6 py-10 text-white sm:px-10">
          <h1 className="max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            Buy and sell second-hand — without the risk.
          </h1>
          <p className="mt-3 max-w-xl text-emerald-50">
            Pay safely by card. We hold the money until you've received the item, then the seller gets paid.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {['Money held until delivery', 'Disputes handled for you', 'Verified sellers'].map((t) => (
              <span key={t} className="rounded-full bg-white/15 px-3 py-1.5 font-medium">
                ✓ {t}
              </span>
            ))}
          </div>
        </section>
      )}

      <SearchFilters params={params} />

      {data?.error ? (
        <Empty title="Can't reach the marketplace right now" text="Is the API running on port 4000?" />
      ) : !data?.items?.length ? (
        <Empty
          title="Nothing found"
          text={filtered ? 'Try fewer filters or another search.' : 'Be the first to list something.'}
          action={<Link href="/sell" className="btn-primary">Sell an item</Link>}
        />
      ) : (
        <>
          <p className="text-sm text-slate-500">{data.total} items</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {data.items.map((l) => (
              <ListingCard key={l._id} listing={l} />
            ))}
          </div>
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              {page > 1 && <Link href={pageHref(page - 1)} className="btn-ghost">← Previous</Link>}
              <span className="text-sm text-slate-500">
                Page {page} of {data.pages}
              </span>
              {page < data.pages && <Link href={pageHref(page + 1)} className="btn-ghost">Next →</Link>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Empty({ title, text, action }) {
  return (
    <div className="card grid place-items-center gap-2 px-6 py-16 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="text-slate-500">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
