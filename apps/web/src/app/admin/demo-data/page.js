// apps/web/src/app/admin/demo-data/page.js
'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const LABELS = [
  ['users', 'Users'],
  ['listings', 'Listings'],
  ['orders', 'Orders'],
  ['reviews', 'Reviews'],
  ['disputes', 'Cases'],
  ['reports', 'Reports'],
];

export default function DemoDataPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const d = await api('/api/admin/seed');
      setData(d);
      clearTimeout(timer.current);
      if (d.job.running) timer.current = setTimeout(load, 1500); // follow the progress
    } catch (err) {
      setError(err.status === 403 ? 'Only admins can manage demo data.' : err.message);
    }
  }, []);

  useEffect(() => {
    load();
    return () => clearTimeout(timer.current);
  }, [load]);

  const run = async (method, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setError('');
    try {
      await api('/api/admin/seed', { method });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user?.isAdmin) return <p className="text-slate">Only admins can manage demo data.</p>;
  if (!data) return error ? <p className="text-alert">{error}</p> : <div className="h-64 animate-pulse rounded-lg bg-mist" />;

  const { counts, job, logins } = data;
  const hasData = counts.listings > 0 || counts.users > 0;
  const running = job.running;

  return (
    <div className="max-w-3xl space-y-10">
      <div className="space-y-2">
        <h1 className="text-4xl font-extrabold">Demo data</h1>
        <p className="text-slate">
          Fill the market with Norwegian demo sellers, 32 listings with matching photos, orders in every state, reviews,
          an open case and two reports. Demo listings can’t be bought, demo accounts can’t pay or publish, and no emails
          or money are involved.
        </p>
      </div>

      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-frost bg-frost sm:grid-cols-6">
        {LABELS.map(([k, l]) => (
          <div key={k} className="bg-white px-4 py-3">
            <dt className="text-[13px] text-slate">{l}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{counts[k]}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={running || hasData} onClick={() => run('POST')}>
          {running && job.action === 'seed' ? 'Adding demo data…' : 'Add demo data'}
        </button>
        <button
          className="btn border border-alert/40 bg-white text-alert hover:bg-alert/5"
          disabled={running || !hasData}
          onClick={() => run('DELETE', 'Remove all demo users, listings, orders, reviews, cases, reports and their photos?')}
        >
          {running && job.action === 'clear' ? 'Removing…' : 'Remove demo data'}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}

      <p className="text-sm text-slate">
        Photos come from{' '}
        {job.imageSource === 'pexels' ? (
          <strong className="text-ink">Pexels</strong>
        ) : (
          <>
            <strong className="text-ink">Openverse</strong> (public domain). For better matching photos, add a free{' '}
            <a href="https://www.pexels.com/api/" target="_blank" rel="noopener noreferrer" className="underline">Pexels API key</a> as{' '}
            <code className="rounded bg-mist px-1">PEXELS_API_KEY</code> in the API’s environment
          </>
        )}
        . Adding takes about a minute.
      </p>

      {job.log.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">{running ? 'Working…' : job.error ? 'Stopped' : 'Last run'}</h2>
          <pre aria-live="polite" className="max-h-80 overflow-auto rounded-lg bg-ink p-4 text-[12px] leading-relaxed text-snow">
            {job.log.join('\n')}
          </pre>
        </section>
      )}

      {hasData && !running && (
        <section className="space-y-2 rounded-lg bg-tag/25 p-5">
          <h2 className="text-lg font-bold">Log in as a demo user</h2>
          <p className="text-sm">
            See the market from a buyer’s or seller’s side. Password for all demo users:{' '}
            <code className="rounded bg-white px-1.5 py-0.5">{logins.password}</code>
          </p>
          <ul className="space-y-1 text-sm">
            <li>Buyer with orders and reviews: <code className="rounded bg-white px-1.5 py-0.5">{logins.buyer}</code></li>
            <li>Seller with listings and sales: <code className="rounded bg-white px-1.5 py-0.5">{logins.seller}</code></li>
          </ul>
          <p className="text-[13px] text-slate">
            Open the <Link href="/" className="underline">market</Link>, <Link href="/admin" className="underline">overview</Link> or{' '}
            <Link href="/admin/disputes" className="underline">dispute desk</Link> to see it in action.
          </p>
        </section>
      )}
    </div>
  );
}
