// apps/web/src/app/settings/page.js
'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';

export default function SettingsPage() {
  const { user, loading, logout } = useRequireAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading || !user) return <div className="h-64 animate-pulse rounded-lg bg-mist" />;

  const remove = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/users/me', { method: 'DELETE', body: { password } });
      logout();
      router.push('/?deleted=1');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-12">
      <h1 className="text-4xl font-extrabold">Settings</h1>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Your account</h2>
        <dl className="divide-y divide-frost border-y border-frost text-sm">
          <Row label="Name" value={user.name} />
          <Row label="Email" value={user.email} />
          <Row label="Member since" value={formatDate(user.createdAt)} />
        </dl>
        <p className="text-sm text-slate">
          Want a new password? <Link href="/forgot-password" className="underline underline-offset-4">Send yourself a reset link</Link>.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border border-alert/30 p-5">
        <div>
          <h2 className="text-xl font-bold">Delete account</h2>
          <p className="mt-1 text-sm text-slate">
            Your listings and photos are removed and your name is replaced with “Deleted user”. Records of past orders
            are kept for 5 years because the law requires it. This can't be undone.
          </p>
        </div>
        {!open ? (
          <button className="btn border border-alert/40 bg-white text-alert hover:bg-alert/5" onClick={() => setOpen(true)}>
            Delete my account
          </button>
        ) : (
          <form onSubmit={remove} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Your password</span>
              <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Type DELETE to confirm</span>
              <input className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </label>
            {error && <p role="alert" className="text-sm text-alert">{error}</p>}
            <div className="flex flex-wrap gap-3">
              <button className="btn bg-alert text-white hover:bg-alert/90" disabled={busy || confirm !== 'DELETE'}>
                {busy ? 'Deleting…' : 'Delete my account'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Keep my account</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-slate">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
