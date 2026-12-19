// apps/web/src/app/admin/disputes/page.js
'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { DISPUTE_REASONS, RESOLUTION_TEXT } from '@/lib/orders';
import AdminNav from '@/components/admin/AdminNav';

// Only works for emails listed in the API's ADMIN_EMAILS
export default function AdminDisputesPage() {
  const { user, loading } = useRequireAuth();
  const [tab, setTab] = useState('open');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setItems(null);
    api(`/api/admin/disputes?status=${tab}`)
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
          <AdminNav active="disputes" />
          <h1 className="text-4xl font-extrabold">Dispute desk</h1>
        </div>
        <nav className="flex gap-6 border-b border-frost text-sm">
          {['open', 'resolved'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`relative pb-2.5 capitalize ${tab === t ? 'font-semibold' : 'text-slate hover:text-ink'}`}
            >
              {t}
              {tab === t && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-t bg-tag" />}
            </button>
          ))}
        </nav>
      </div>

      {!items ? (
        <div className="h-48 animate-pulse rounded-lg bg-mist" />
      ) : !items.length ? (
        <p className="text-slate">{tab === 'open' ? 'No open cases.' : 'No closed cases yet.'}</p>
      ) : (
        <ul className="space-y-4">
          {items.map((d) => <Case key={d._id} d={d} onResolved={load} />)}
        </ul>
      )}
    </div>
  );
}

function Case({ d, onResolved }) {
  const [resolution, setResolution] = useState('');
  const [refundKr, setRefundKr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const o = d.order;

  const resolve = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/disputes/${d._id}/resolve`, {
        method: 'POST',
        body: {
          resolution,
          note,
          refundOre: resolution === 'refund_partial' ? Math.round(Number(refundKr) * 100) : undefined,
        },
      });
      await onResolved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <li className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/disputes/${d._id}`} className="font-display text-lg font-bold hover:underline">
            {DISPUTE_REASONS[d.reason]}
          </Link>
          <p className="text-sm text-slate">
            “{o?.snapshot?.title}”, {formatPrice(o?.amounts?.totalOre)}, opened {formatDate(d.createdAt)}
          </p>
          <p className="text-sm">
            Buyer {d.buyer?.name} ({d.buyer?.email}), seller {d.seller?.name} ({d.seller?.email})
          </p>
        </div>
        <span className="text-sm text-slate">{d.messages?.length || 0} messages</span>
      </div>

      {d.status === 'resolved' ? (
        <p className="text-sm text-pine">{RESOLUTION_TEXT[d.resolution]} {d.resolutionNote}</p>
      ) : (
        <form onSubmit={resolve} className="space-y-3 border-t border-frost pt-4">
          <div className="flex flex-wrap gap-2">
            {[
              ['refund_full', 'Refund buyer in full'],
              ['refund_partial', 'Partial refund'],
              ['release_to_seller', 'Pay the seller'],
            ].map(([v, l]) => (
              <label key={v} className={`btn cursor-pointer border ${resolution === v ? 'border-ink bg-white' : 'border-frost bg-white text-slate'}`}>
                <input type="radio" name={`res-${d._id}`} value={v} checked={resolution === v} onChange={() => setResolution(v)} className="sr-only" />
                {l}
              </label>
            ))}
          </div>
          {resolution === 'refund_partial' && (
            <input className="input sm:w-48" inputMode="decimal" placeholder="Refund amount, kr" value={refundKr} onChange={(e) => setRefundKr(e.target.value)} />
          )}
          <textarea className="input min-h-20" placeholder="Decision note (both sides see it)" value={note} onChange={(e) => setNote(e.target.value)} />
          {error && <p className="text-sm text-alert">{error}</p>}
          <button className="btn-primary" disabled={busy || !resolution}>{busy ? 'Saving…' : 'Close the case'}</button>
        </form>
      )}
    </li>
  );
}
