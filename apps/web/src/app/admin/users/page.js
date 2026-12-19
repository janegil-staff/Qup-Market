// apps/web/src/app/admin/users/page.js
'use client';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { ROLE_LABEL, qs } from '@/lib/admin';
import Tabs from '@/components/admin/Tabs';
import Pager from '@/components/admin/Pager';
import Stars from '@/components/Stars';

export default function AdminUsersPage() {
  return (
    <Suspense>
      <Users />
    </Suspense>
  );
}

function Users() {
  const params = useSearchParams();
  const [filter, setFilter] = useState(params.get('filter') || '');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setData(null);
    api(`/api/admin/users${qs({ filter, q: search, page })}`).then(setData).catch((err) => setError(err.message));
  }, [filter, search, page]);
  useEffect(load, [load]);

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Users</h1>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(q.trim());
        }}
      >
        <input className="input" placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary">Search</button>
      </form>
      <Tabs
        value={filter}
        onChange={(v) => {
          setPage(1);
          setFilter(v);
        }}
        options={[
          ['', 'All'],
          ['sellers', 'Sellers'],
          ['staff', 'Admins and moderators'],
          ['blocked', 'Blocked'],
        ]}
      />

      {error && <p className="text-alert">{error}</p>}
      {!data ? (
        <div className="h-64 animate-pulse rounded-lg bg-mist" />
      ) : !data.items.length ? (
        <p className="text-slate">No users match.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-frost bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-frost text-[13px] text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Rating</th>
                <th className="px-4 py-3 text-right font-medium">Sold</th>
                <th className="px-4 py-3 text-right font-medium">Bought</th>
                <th className="px-4 py-3 font-medium">Payouts</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-frost">
              {data.items.map((u) => (
                <tr key={u._id} className="hover:bg-snow">
                  <td className="px-4 py-3">
                    <Link href={`/admin/users/${u._id}`} className="font-medium hover:underline">{u.name}</Link>
                    <span className="block text-[12px] text-slate">{u.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    {u.blockedAt ? <Badge tone="alert">Blocked</Badge> : u.role !== 'user' ? <Badge>{ROLE_LABEL[u.role]}</Badge> : <span className="text-slate">User</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap"><Stars value={u.ratingAvg} count={u.ratingCount} /></td>
                  <td className="px-4 py-3 text-right tabular-nums">{u.sales}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{u.purchases}</td>
                  <td className="px-4 py-3">{u.stripe?.payoutsEnabled ? 'Set up' : <span className="text-slate">No</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      {data && <p className="text-[13px] text-slate">{data.total} users</p>}
    </div>
  );
}

function Badge({ children, tone }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tone === 'alert' ? 'bg-alert/10 text-alert' : 'bg-ink text-snow'}`}>
      {children}
    </span>
  );
}
