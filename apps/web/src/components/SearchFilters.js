// apps/web/src/components/SearchFilters.js
import Link from 'next/link';
import { CATEGORY_LABELS, CONDITION_LABELS } from '@/lib/format';

// Plain GET form – works without JavaScript and keeps the URL shareable
export default function SearchFilters({ params }) {
  const p = params || {};
  const chipHref = (category) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) if (v && k !== 'page' && k !== 'category') q.set(k, v);
    if (category) q.set('category', category);
    const s = q.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <div className="space-y-4">
      <form action="/" className="card grid gap-3 p-3 sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <input name="q" defaultValue={p.q} placeholder="Search for anything…" className="input" />
        <select name="condition" defaultValue={p.condition || ''} className="input sm:w-36">
          <option value="">Any condition</option>
          {Object.entries(CONDITION_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input name="minPrice" defaultValue={p.minPrice} placeholder="Min kr" inputMode="numeric" className="input w-24" />
          <input name="maxPrice" defaultValue={p.maxPrice} placeholder="Max kr" inputMode="numeric" className="input w-24" />
        </div>
        <select name="sort" defaultValue={p.sort || 'newest'} className="input sm:w-40">
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="relevance">Best match</option>
        </select>
        {p.category && <input type="hidden" name="category" value={p.category} />}
        <button className="btn-primary">Search</button>
      </form>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Chip href={chipHref(null)} active={!p.category}>
          All
        </Chip>
        {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
          <Chip key={v} href={chipHref(v)} active={p.category === v}>
            {l}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Chip({ href, active, children }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
        active
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
      }`}
    >
      {children}
    </Link>
  );
}
