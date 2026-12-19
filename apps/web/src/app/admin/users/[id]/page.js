// apps/web/src/app/admin/users/[id]/page.js
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { use, useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatPrice } from '@/lib/format';
import { ORDER_STATUS_LABEL, ROLE_LABEL } from '@/lib/admin';
import Stars from '@/components/Stars';

export default function AdminUserPage({ params }) {
  const { id } = use(params);
  const { user: me } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => api(`/api/admin/users/${id}`).then(setData).catch((err) => setError(err.message)), [id]);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="text-alert">{error}</p>;
  if (!data) return <div className="h-96 animate-pulse rounded-lg bg-mist" />;

  const u = data.user;
  const isMe = (me?.id || me?._id) === u._id;

  const run = async (path, method, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMsg('');
    try {
      await api(`/api/admin/users/${u._id}${path}`, { method, body });
      await load();
      setMsg('Saved.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <Link href="/admin/users" className="text-sm text-slate hover:text-ink">Users</Link>
        <h1 className="text-4xl font-extrabold">{u.name}</h1>
        <p className="text-slate">{u.email}</p>
        <Stars value={u.ratingAvg} count={u.ratingCount} />
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-frost bg-frost sm:grid-cols-4">
        <Fact label="Joined" value={formatDate(u.createdAt)} />
        <Fact label="Payouts" value={u.stripe?.payoutsEnabled ? 'Set up' : 'Not set up'} />
        <Fact label="Reports against" value={data.reportsAgainst} />
        <Fact label="Cases" value={data.disputes} />
      </dl>

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-frost bg-white p-5">
          <h2 className="text-lg font-bold">Role</h2>
          {me?.isAdmin && !isMe && !u.roleLocked ? (
            <div className="flex flex-wrap gap-2">
              {['user', 'moderator', 'admin'].map((r) => (
                <button
                  key={r}
                  disabled={busy || u.role === r}
                  onClick={() => run('/role', 'PATCH', { role: r }, r === 'admin' ? `Make ${u.name} an admin? Admins can change everyone’s role.` : null)}
                  className={`rounded-md border px-3 py-2 text-sm ${u.role === r ? 'border-ink bg-ink text-snow' : 'border-frost hover:border-ink'}`}
                >
                  {ROLE_LABEL[r]}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm">
              <span className="font-semibold">{ROLE_LABEL[u.role]}</span>
              <span className="block text-slate">
                {u.roleLocked
                  ? 'This email is in ADMIN_EMAILS, so it is always admin.'
                  : isMe
                    ? 'You can’t change your own role.'
                    : 'Only admins can change roles.'}
              </span>
            </p>
          )}
          <p className="text-[13px] text-slate">Moderators can use the admin pages but can’t change roles or block admins.</p>
        </div>

        <div className="space-y-3 rounded-lg border border-frost bg-white p-5">
          <h2 className="text-lg font-bold">Access</h2>
          {u.blockedAt ? (
            <>
              <p className="text-sm">
                <span className="font-semibold text-alert">Blocked {formatDate(u.blockedAt)}</span>
                {u.blockedReason && <span className="block text-slate">{u.blockedReason}</span>}
              </p>
              <button className="btn-ghost" disabled={busy} onClick={() => run('/unblock', 'POST')}>Unblock</button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate">Blocking hides all their listings and stops them logging in.</p>
              {!isMe && (
                <button
                  className="btn bg-alert text-white hover:bg-alert/90"
                  disabled={busy}
                  onClick={() => {
                    const reason = window.prompt(`Why block ${u.name}? (saved for your records)`);
                    if (reason !== null) run('/block', 'POST', { reason: reason || 'Blocked by admin' });
                  }}
                >
                  Block user
                </button>
              )}
            </>
          )}
        </div>
      </section>
      {msg && <p role="status" className="text-sm">{msg}</p>}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Listings ({data.listings.length})</h2>
        {data.listings.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.listings.map((l) => (
              <li key={l._id}>
                <Link href={`/listings/${l._id}`} className="block space-y-1">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded bg-mist">
                    {l.images?.[0] && <Image src={l.images[0].url} alt="" fill sizes="200px" className="object-cover" />}
                  </span>
                  <span className="line-clamp-1 text-sm font-medium">{l.title}</span>
                  <span className="text-[13px] text-slate">{formatPrice(l.priceOre)}, {l.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate">No listings.</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Orders ({data.orders.length})</h2>
        {data.orders.length ? (
          <ul className="divide-y divide-frost border-y border-frost text-sm">
            {data.orders.map((o) => {
              const sold = o.seller?._id === u._id;
              return (
                <li key={o._id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span>
                    <span className="font-medium">{o.snapshot?.title}</span>
                    <span className="block text-[13px] text-slate">
                      {sold ? `Sold to ${o.buyer?.name}` : `Bought from ${o.seller?.name}`}, {formatDate(o.createdAt)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block tabular-nums">{formatPrice(o.amounts.totalOre)}</span>
                    <span className="text-[13px] text-slate">{ORDER_STATUS_LABEL[o.status]}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-slate">No orders.</p>
        )}
      </section>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="bg-white px-4 py-3">
      <dt className="text-[13px] text-slate">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
