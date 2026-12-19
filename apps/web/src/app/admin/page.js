// apps/web/src/app/admin/page.js
'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import DailyOrdersChart from '@/components/admin/DailyOrdersChart';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/admin/overview').then(setData).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="text-alert">{error}</p>;
  if (!data) return <div className="h-96 animate-pulse rounded-lg bg-mist" />;

  const o = data.orders;
  const toShip = o.paid || 0;
  const attention = [
    data.open.disputes && { href: '/admin/disputes', text: `${data.open.disputes} open ${data.open.disputes === 1 ? 'case' : 'cases'}` },
    data.open.reports && { href: '/admin/reports', text: `${data.open.reports} reported ${data.open.reports === 1 ? 'listing' : 'listings'}` },
    toShip && { href: '/admin/orders?status=paid', text: `${toShip} paid ${toShip === 1 ? 'order' : 'orders'} waiting to be shipped` },
  ].filter(Boolean);

  return (
    <div className="space-y-10">
      <h1 className="text-4xl font-extrabold">Overview</h1>

      {attention.length > 0 && (
        <section className="space-y-2 rounded-lg bg-tag/25 p-4">
          <h2 className="font-semibold">Needs attention</h2>
          <ul className="space-y-1 text-sm">
            {attention.map((a) => (
              <li key={a.href}>
                <Link href={a.href} className="underline underline-offset-4">{a.text}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-frost bg-frost lg:grid-cols-4">
        <Stat label="Sales, last 30 days" value={formatPrice(data.last30.volumeOre)} note={`${data.last30.completed} completed orders`} />
        <Stat label="Fees earned, 30 days" value={formatPrice(data.last30.feesOre)} note="Before Stripe’s costs" />
        <Stat label="Money on hold" value={formatPrice(data.onHold.ore)} note={`${data.onHold.count} orders in progress`} />
        <Stat label="Listings for sale" value={data.listings.active} note={`${data.users.sellers} sellers with payouts`} />
        <Stat label="Users" value={data.users.total} note={`${data.users.new7d} new this week`} />
        <Stat label="Blocked users" value={data.users.blocked} note={<Link href="/admin/users?filter=blocked" className="underline">See them</Link>} />
        <Stat label="Open cases" value={data.open.disputes} note={<Link href="/admin/disputes" className="underline">Dispute desk</Link>} />
        <Stat label="Open reports" value={data.open.reports} note={<Link href="/admin/reports" className="underline">Reported listings</Link>} />
      </dl>

      <section className="rounded-lg border border-frost bg-white p-5">
        <DailyOrdersChart days={data.days} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Orders by status</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {[
            ['pending_payment', 'Waiting for payment'],
            ['paid', 'Paid, not shipped'],
            ['shipped', 'Shipped'],
            ['disputed', 'Problem reported'],
            ['completed', 'Completed'],
            ['refunded', 'Refunded'],
          ].map(([s, l]) => (
            <li key={s}>
              <Link href={`/admin/orders?status=${s}`} className="inline-flex gap-2 rounded-md border border-frost bg-white px-3 py-2 hover:border-ink">
                <span className="text-slate">{l}</span>
                <span className="font-semibold tabular-nums">{o[s] || 0}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value, note }) {
  return (
    <div className="bg-white px-5 py-4">
      <dt className="text-sm text-slate">{label}</dt>
      <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
      <dd className="text-[13px] text-slate">{note}</dd>
    </div>
  );
}
