// apps/web/src/app/admin/reports/page.js
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import AdminNav from '@/components/admin/AdminNav';

const REASONS = {
  prohibited: 'Not allowed',
  scam: 'Looks like a scam',
  counterfeit: 'Fake or counterfeit',
  wrong_category: 'Wrong category / misleading',
  offensive: 'Offensive',
  other: 'Other',
};
const OUTCOME = { dismissed: 'Dismissed', listing_removed: 'Listing removed', seller_blocked: 'Seller blocked' };

export default function AdminReportsPage() {
  const { user, loading } = useRequireAuth();
  const [tab, setTab] = useState('open');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setItems(null);
    api(`/api/admin/reports?status=${tab}`)
      .then(({ items: list }) => setItems(list))
      .catch((err) => setError(err.status === 403 ? 'This page is for Qup Market admins.' : err.message));
  }, [tab]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (loading || !user) return null;
  if (error) return <p className="py-16 text-center text-slate">{error}</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <AdminNav active="reports" />
          <h1 className="text-4xl font-extrabold">Reported listings</h1>
        </div>
        <nav className="flex gap-6 border-b border-frost text-sm">
          {['open', 'resolved'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`relative pb-2.5 capitalize ${tab === t ? 'font-semibold' : 'text-slate hover:text-ink'}`}>
              {t}
              {tab === t && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-t bg-tag" />}
            </button>
          ))}
        </nav>
      </div>

      {!items ? (
        <div className="h-48 animate-pulse rounded-lg bg-mist" />
      ) : !items.length ? (
        <p className="text-slate">{tab === 'open' ? 'Nothing reported right now.' : 'No handled reports yet.'}</p>
      ) : (
        <ul className="space-y-4">{items.map((r) => <ReportRow key={r._id} r={r} onDone={load} />)}</ul>
      )}
    </div>
  );
}

function ReportRow({ r, onDone }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const l = r.listing;

  const act = async (action) => {
    if (action === 'block_seller' && !window.confirm(`Block ${r.seller?.name}? All their listings are hidden and they can't log in.`)) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/reports/${r._id}/resolve`, { method: 'POST', body: { action, note } });
      await onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <li className="card flex flex-col gap-4 p-5 sm:flex-row">
      <Link href={`/listings/${l?._id}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded bg-mist">
        {l?.images?.[0] && <Image src={l.images[0].url} alt="" fill sizes="96px" className="object-cover" />}
      </Link>
      <div className="flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Link href={`/listings/${l?._id}`} className="font-display text-lg font-bold hover:underline">{l?.title}</Link>
          <span className="text-sm text-slate">{formatPrice(l?.priceOre)}, {l?.status}</span>
        </div>
        <p className="text-sm">
          <span className="font-semibold">{REASONS[r.reason]}</span>
          {r.text ? `: “${r.text}”` : ''}
        </p>
        <p className="text-[13px] text-slate">
          Reported by {r.reporter?.name} ({r.reporter?.email}) on {formatDate(r.createdAt)}. Seller {r.seller?.name} ({r.seller?.email})
          {r.seller?.blockedAt ? ', blocked' : ''}.
        </p>
        {r.status === 'resolved' ? (
          <p className="text-sm text-pine">{OUTCOME[r.action]}{r.note ? `: ${r.note}` : ''}</p>
        ) : (
          <div className="space-y-2 pt-1">
            <input className="input text-sm" placeholder="Note (optional, for your records)" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost py-2" disabled={busy} onClick={() => act('dismiss')}>Dismiss</button>
              <button className="btn-primary py-2" disabled={busy} onClick={() => act('remove_listing')}>Remove listing</button>
              <button className="btn bg-alert py-2 text-white hover:bg-alert/90" disabled={busy} onClick={() => act('block_seller')}>Block seller</button>
            </div>
            {error && <p className="text-sm text-alert">{error}</p>}
          </div>
        )}
      </div>
    </li>
  );
}
