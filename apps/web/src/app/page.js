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
  const browsing = Object.keys(params).some((k) => k !== 'page');

  return (
    <div className="space-y-10">
      {sp?.deleted && (
        <p role="status" className="rounded-lg bg-mist px-4 py-3 text-sm">
          Your account has been deleted. Thanks for using Qup Market.
        </p>
      )}
      {browsing ? <SearchBar q={params.q} compact /> : <Hero />}

      <section className="space-y-6">
        <SearchFilters params={params} />

        {data?.error ? (
          <Notice
            title="The market can't be reached"
            text="The listings service isn't answering. Check that the API is running on port 4000, then reload."
          />
        ) : !data?.items?.length ? (
          <Notice
            title={browsing ? 'No items match' : 'No items for sale yet'}
            text={browsing ? 'Remove a filter or search for something broader.' : 'Put the first item up for sale.'}
            action={!browsing && <Link href="/sell" className="btn-primary">Sell an item</Link>}
          />
        ) : (
          <>
            <p className="text-sm text-slate">
              {params.q ? `${data.total} results for “${params.q}”` : `${data.total} items for sale`}
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {data.items.map((l, i) => (
                <ListingCard key={l._id} listing={l} priority={i < 4} />
              ))}
            </div>
            {data.pages > 1 && (
              <nav className="flex items-center justify-between border-t border-frost pt-6 text-sm" aria-label="Pages">
                {page > 1 ? <Link href={pageHref(page - 1)} className="btn-ghost">Previous page</Link> : <span />}
                <span className="text-slate">Page {page} of {data.pages}</span>
                {page < data.pages ? <Link href={pageHref(page + 1)} className="btn-ghost">Next page</Link> : <span />}
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Hero() {
  return (
    <section className="grid items-center gap-10 pt-2 md:grid-cols-[1.25fr_1fr] md:gap-14">
      <div className="space-y-6">
        <h1 className="text-[clamp(2.4rem,6vw,4.25rem)] font-extrabold leading-[0.98]">
          Second‑hand, without the gamble.
        </h1>
        <p className="max-w-md text-lg text-slate">
          Pay by card. We keep the money safe until the item is in your hands, then the seller gets paid.
        </p>
        <SearchBar />
      </div>
      <HowTag />
    </section>
  );
}

// The big hanging price tag: the payment flow is a real sequence, so it's numbered
function HowTag() {
  const steps = [
    ['You pay Qup Market', 'Card, Apple Pay or Google Pay.'],
    ['We hold the money', 'The seller ships or you pick it up.'],
    ['The seller gets paid', 'Once you confirm it arrived.'],
  ];
  return (
    <div className="relative mx-auto mt-6 w-full max-w-[19rem] sm:max-w-sm md:mx-0 md:mt-0">
      <svg aria-hidden className="absolute -top-10 left-10 h-14 w-24 text-ink-soft" viewBox="0 0 96 56" fill="none">
        <path d="M2 2c20 4 40 30 54 48" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <div className="relative -rotate-3 rounded-r-xl bg-tag px-6 pb-6 pt-8 text-ink sm:px-8 sm:pb-8 sm:pt-10 [clip-path:polygon(28px_0,100%_0,100%_100%,28px_100%,0_50%)]">
        <span aria-hidden className="absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-snow" />
        <ol className="ml-6 space-y-5">
          {steps.map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-x-2">
              <span className="font-display text-3xl font-extrabold leading-none">{i + 1}</span>
              <span>
                <span className="block font-display text-lg font-bold leading-tight">{title}</span>
                <span className="text-sm text-ink-soft">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function SearchBar({ q, compact }) {
  return (
    <form action="/" role="search" className={`flex gap-2 ${compact ? '' : 'max-w-xl'}`}>
      <label className="relative flex-1">
        <span className="sr-only">Search for items</span>
        <svg aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate" viewBox="0 0 20 20" fill="none">
          <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.8" />
          <path d="m14 14 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          name="q"
          defaultValue={q}
          placeholder="Sofa, bike, PlayStation…"
          className="input h-13 rounded-xl border-ink/15 pl-12 text-base"
        />
      </label>
      <button className="btn-primary h-13 rounded-xl px-6 text-base">Search</button>
    </form>
  );
}

function Notice({ title, text, action }) {
  return (
    <div className="rounded-xl border border-dashed border-frost px-6 py-16 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-slate">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
