// apps/web/src/app/reset-password/page.js
'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, setToken } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <Form />
    </Suspense>
  );
}

function Form() {
  const token = useSearchParams().get('token') || '';
  const router = useRouter();
  const { refresh } = useAuth();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== repeat) return setError('The two passwords are not the same.');
    setBusy(true);
    try {
      const { token: jwt } = await api('/api/auth/reset-password', { method: 'POST', body: { token, password } });
      setToken(jwt);
      await refresh();
      router.push('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="mx-auto max-w-sm space-y-4 py-12">
        <h1 className="text-3xl font-extrabold">This link is incomplete</h1>
        <p className="text-slate">Open the link from the email again, or ask for a new one.</p>
        <Link href="/forgot-password" className="btn-primary">Ask for a new link</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm py-6 sm:py-12">
      <h1 className="text-4xl font-extrabold">Choose a new password</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block space-y-1.5">
          <span className="flex justify-between text-sm font-medium">New password <span className="font-normal text-slate">At least 8 characters</span></span>
          <input className="input" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Repeat it</span>
          <input className="input" type="password" autoComplete="new-password" minLength={8} value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2.5 text-sm text-alert">
            {error} {error.includes('expired') && <Link href="/forgot-password" className="underline">Ask for a new link</Link>}
          </p>
        )}
        <button className="btn-primary w-full py-3 text-base" disabled={busy}>{busy ? 'Saving…' : 'Save password and log in'}</button>
        <p className="text-[13px] text-slate">You'll be logged out on your other devices.</p>
      </form>
    </div>
  );
}
