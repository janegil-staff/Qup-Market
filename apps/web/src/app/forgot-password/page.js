// apps/web/src/app/forgot-password/page.js
'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm py-6 sm:py-12">
      <h1 className="text-4xl font-extrabold">Forgot your password?</h1>
      {sent ? (
        <div className="mt-6 space-y-4">
          <p className="text-slate">
            If there's an account for <strong className="text-ink">{email}</strong>, we've sent a link to choose a new
            password. It works for 60 minutes. Check your spam folder if it doesn't show up.
          </p>
          <Link href="/login" className="btn-ghost">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <p className="text-slate">Enter your email and we'll send you a link to choose a new one.</p>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Email</span>
            <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          {error && <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2.5 text-sm text-alert">{error}</p>}
          <button className="btn-primary w-full py-3 text-base" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <p className="text-center text-sm text-slate">
            <Link href="/login" className="underline underline-offset-4">Back to log in</Link>
          </p>
        </form>
      )}
    </div>
  );
}
