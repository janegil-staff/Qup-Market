// apps/web/src/components/sell/SellerStatus.js
'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function useSellerStatus() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setStatus(await api('/api/connect/status'));
    } catch {
      setStatus({ connected: false, canSell: false });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { status, loading, reload: load };
}

export async function startOnboarding() {
  const { url } = await api('/api/connect/onboard', { method: 'POST' });
  window.location.href = url;
}

export async function openPayoutDashboard() {
  const { url } = await api('/api/connect/dashboard', { method: 'POST' });
  window.open(url, '_blank', 'noopener');
}

export default function SellerStatus({ status, loading }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (loading) return <div className="card h-24 animate-pulse bg-slate-100" />;

  const go = async (fn) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (status?.canSell) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 border-brand-100 bg-brand-50 p-4">
        <p className="text-sm font-medium text-brand-700">✓ Payouts are set up. You can publish listings.</p>
        <button className="btn-ghost" disabled={busy} onClick={() => go(openPayoutDashboard)}>
          Payouts & bank account ↗
        </button>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="card space-y-3 border-amber-200 bg-amber-50 p-5">
      <div>
        <p className="font-semibold">Set up payouts to start selling</p>
        <p className="mt-1 text-sm text-slate-600">
          {status?.connected
            ? 'Stripe still needs a few details before you can get paid.'
            : 'We use Stripe to pay you. It takes about 3 minutes: your name, date of birth and bank account.'}
          {' '}You can write your listing now and publish it when you're done.
        </p>
      </div>
      <button className="btn-primary" disabled={busy} onClick={() => go(startOnboarding)}>
        {busy ? 'Opening Stripe…' : status?.connected ? 'Continue setup with Stripe' : 'Set up payouts with Stripe'}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
