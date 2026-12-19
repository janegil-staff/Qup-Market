// apps/web/src/components/SearchFilters.js
import Link from 'next/link';
import { CATEGORY_LABELS, CONDITION_LABELS } from '@/lib/format';

function buildHref(params, changes) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...changes })) if (v && k !== 'page') q.set(k, v);
  const s = q.toString();
  return s ? `/?${s}` : '/';
}

// Category tabs + compact filter row. Plain GET form: works without JS, URLs are shareable.
export default function SearchFilters({ params }) {
  const p = params || {};

  return (
    <div className="space-y-4">
      <nav aria-label="Categories" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-6 border-b border-frost text-sm">
          {[[null, 'Everything'], ...Object.entries(CATEGORY_LABELS)].map(([v, label]) => {
            const active = (p.category || null) === v;
            return (
              <li key={label} className="shrink-0">
                <Link
                  href={buildHref(p, { category: v })}
                  aria-current={active ? 'page' : undefined}
                  className={`relative block pb-3 pt-1 transition-colors ${
                    active ? 'font-semibold text-ink' : 'text-slate hover:text-ink'
                  }`}
                >
                  {label}
                  {active && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-t bg-tag" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form action="/" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {p.q && <input type="hidden" name="q" value={p.q} />}
        {p.category && <input type="hidden" name="category" value={p.category} />}
        <select name="condition" defaultValue={p.condition || ''} aria-label="Condition" className="input col-span-2 py-2 text-sm sm:w-auto">
          <option value="">Any condition</option>
          {Object.entries(CONDITION_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <input name="minPrice" defaultValue={p.minPrice} placeholder="From kr" inputMode="numeric" aria-label="Lowest price" className="input py-2 text-sm sm:w-28" />
        <input name="maxPrice" defaultValue={p.maxPrice} placeholder="To kr" inputMode="numeric" aria-label="Highest price" className="input py-2 text-sm sm:w-28" />
        <select name="sort" defaultValue={p.sort || 'newest'} aria-label="Sort" className="input py-2 text-sm sm:w-auto">
          <option value="newest">Newest first</option>
          <option value="price-asc">Cheapest first</option>
          <option value="price-desc">Most expensive first</option>
          {p.q && <option value="relevance">Best match</option>}
        </select>
        <button className="btn-ghost py-2">Apply</button>
      </form>
    </div>
  );
}
