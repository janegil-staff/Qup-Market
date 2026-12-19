// apps/web/src/app/admin/orders/page.js
'use client';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { ORDER_STATUS_LABEL, qs } from '@/lib/admin';
import Tabs from '@/components/admin/Tabs';
import Pager from '@/components/admin/Pager';

export default function AdminOrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || '');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setData(null);
    api(`/api/admin/orders${qs({ status, q: search, page })}`).then(setData).catch((err) => setError(err.message));
  }, [status, search, page]);
  useEffect(load, [load]);

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Orders</h1>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(q.trim());
        }}
      >
        <input className="input" placeholder="Item, buyer, seller or order id" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary">Search</button>
      </form>
      <Tabs
        value={status}
        onChange={(v) => {
          setPage(1);
          setStatus(v);
        }}
        options={[['', 'All'], ...Object.entries(ORDER_STATUS_LABEL)]}
      />

      {error && <p className="text-alert">{error}</p>}
      {!data ? (
        <div className="h-64 animate-pulse rounded-lg bg-mist" />
      ) : !data.items.length ? (
        <p className="text-slate">No orders match.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-frost bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-frost text-[13px] text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Seller</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Fee</th>
                <th className="px-4 py-3 font-medium">Ordered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-frost">
              {data.items.map((o) => (
                <tr key={o._id} className="hover:bg-snow">
                  <td className="max-w-56 px-4 py-3">
                    <span className="line-clamp-1 font-medium">{o.snapshot?.title}</span>
                    <span className="text-[12px] text-slate">{o._id}</span>
                  </td>
                  <td className="px-4 py-3"><UserLink u={o.buyer} /></td>
                  <td className="px-4 py-3"><UserLink u={o.seller} /></td>
                  <td className="px-4 py-3 whitespace-nowrap">{ORDER_STATUS_LABEL[o.status]}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatPrice(o.amounts.totalOre)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatPrice(o.amounts.platformFeeOre)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      {data && <p className="text-[13px] text-slate">{data.total} orders</p>}
    </div>
  );
}

function UserLink({ u }) {
  if (!u) return <span className="text-slate">—</span>;
  return (
    <Link href={`/admin/users/${u._id}`} className="hover:underline">
      {u.name}
    </Link>
  );
}
