// apps/web/src/app/admin/listings/page.js
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { qs } from '@/lib/admin';
import Tabs from '@/components/admin/Tabs';
import Pager from '@/components/admin/Pager';

export default function AdminListingsPage() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setData(null);
    api(`/api/admin/listings${qs({ status, q: search, page })}`).then(setData).catch((err) => setError(err.message));
  }, [status, search, page]);
  useEffect(load, [load]);

  const remove = async (l) => {
    if (!window.confirm(`Remove “${l.title}”? Its photos are deleted. The seller isn’t notified.`)) return;
    try {
      await api(`/api/admin/listings/${l._id}/remove`, { method: 'POST' });
      load();
    } catch (err) {
      window.alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Listings</h1>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(q.trim());
        }}
      >
        <input className="input" placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary">Search</button>
      </form>
      <Tabs
        value={status}
        onChange={(v) => {
          setPage(1);
          setStatus(v);
        }}
        options={[
          ['', 'All'],
          ['active', 'For sale'],
          ['reserved', 'Reserved'],
          ['draft', 'Drafts'],
          ['sold', 'Sold'],
          ['removed', 'Removed'],
        ]}
      />

      {error && <p className="text-alert">{error}</p>}
      {!data ? (
        <div className="h-64 animate-pulse rounded-lg bg-mist" />
      ) : !data.items.length ? (
        <p className="text-slate">No listings match.</p>
      ) : (
        <ul className="divide-y divide-frost border-y border-frost">
          {data.items.map((l) => (
            <li key={l._id} className="flex items-center gap-4 py-3">
              <Link href={`/listings/${l._id}`} className="relative h-16 w-14 shrink-0 overflow-hidden rounded bg-mist">
                {l.images?.[0] && <Image src={l.images[0].url} alt="" fill sizes="56px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/listings/${l._id}`} className="line-clamp-1 font-medium hover:underline">{l.title}</Link>
                <p className="text-[13px] text-slate">
                  {formatPrice(l.priceOre)}, {l.status}, {l.views} views, by{' '}
                  <Link href={`/admin/users/${l.seller?._id}`} className="underline">{l.seller?.name}</Link>
                  {l.seller?.blockedAt ? ' (blocked)' : ''}, updated {formatDate(l.updatedAt)}
                </p>
              </div>
              {['active', 'draft'].includes(l.status) && (
                <button className="btn-ghost py-2 text-alert" onClick={() => remove(l)}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      {data && <p className="text-[13px] text-slate">{data.total} listings</p>}
    </div>
  );
}
