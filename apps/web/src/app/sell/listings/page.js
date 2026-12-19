// apps/web/src/app/sell/listings/page.js
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { formatPrice, timeAgo } from '@/lib/format';

const STATUS_STYLE = {
  draft: ['Draft', 'bg-slate-100 text-slate-700'],
  active: ['For sale', 'bg-brand-100 text-brand-700'],
  reserved: ['Reserved', 'bg-amber-100 text-amber-800'],
  sold: ['Sold', 'bg-sky-100 text-sky-800'],
};

export default function MyListingsPage() {
  const { user, loading } = useRequireAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      const { items: list } = await api('/api/listings/mine');
      setItems(list);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const act = async (id, path, method = 'POST', confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setError('');
    setBusyId(id);
    try {
      await api(`/api/listings/${id}${path}`, { method });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading || !user || !items) return <div className="card h-64 animate-pulse bg-slate-100" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">My listings</h1>
        <Link href="/sell" className="btn-primary">+ New listing</Link>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!items.length ? (
        <div className="card px-6 py-16 text-center text-slate-500">You haven't listed anything yet.</div>
      ) : (
        <ul className="space-y-3">
          {items.map((l) => {
            const [label, style] = STATUS_STYLE[l.status] || [l.status, 'bg-slate-100'];
            const busy = busyId === l._id;
            return (
              <li key={l._id} className="card flex flex-wrap items-center gap-4 p-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {l.images?.[0] && <Image src={l.images[0].url} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/listings/${l._id}`} className="line-clamp-1 font-medium hover:underline">
                    {l.title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {formatPrice(l.priceOre)} · updated {timeAgo(l.updatedAt)}
                    {l.status === 'active' && ` · ${l.views} views`}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>{label}</span>
                <div className="flex gap-2">
                  {['draft', 'active'].includes(l.status) && (
                    <Link href={`/sell/edit/${l._id}`} className="btn-ghost px-3 py-1.5">Edit</Link>
                  )}
                  {l.status === 'draft' && (
                    <button className="btn-primary px-3 py-1.5" disabled={busy} onClick={() => act(l._id, '/publish')}>
                      Publish
                    </button>
                  )}
                  {l.status === 'active' && (
                    <button className="btn-ghost px-3 py-1.5" disabled={busy} onClick={() => act(l._id, '/unpublish')}>
                      Unpublish
                    </button>
                  )}
                  {l.status !== 'reserved' && (
                    <button
                      className="btn-ghost px-3 py-1.5 text-red-600"
                      disabled={busy}
                      onClick={() => act(l._id, '', 'DELETE', `Delete "${l.title}"?`)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
