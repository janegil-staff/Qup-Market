// apps/web/src/components/AuthForm.js
'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function AuthForm({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next') || '/';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      router.push(next.startsWith('/') ? next : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const otherHref = `/${isLogin ? 'register' : 'login'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`;

  return (
    <div className="mx-auto max-w-sm py-6 sm:py-12">
      <h1 className="text-4xl font-extrabold">{isLogin ? 'Log in' : 'Create an account'}</h1>
      <p className="mt-2 text-slate">
        {isLogin ? 'Pick up where you left off.' : 'Free to join. You need an account to buy or sell.'}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {!isLogin && (
          <Field label="Name">
            <input className="input" autoComplete="name" value={form.name} onChange={set('name')} required />
          </Field>
        )}
        <Field label="Email">
          <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </Field>
        <Field
          label="Password"
          hint={
            isLogin ? (
              <Link href="/forgot-password" className="underline underline-offset-4 hover:text-ink">Forgot password?</Link>
            ) : (
              'At least 8 characters'
            )
          }
        >
          <input
            className="input"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            minLength={8}
            value={form.password}
            onChange={set('password')}
            required
          />
        </Field>
        {error && <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2.5 text-sm text-alert">{error}</p>}
        {!isLogin && (
          <p className="text-[13px] text-slate">
            By creating an account you accept the{' '}
            <Link href="/terms" target="_blank" className="underline underline-offset-4">terms of use</Link> and the{' '}
            <Link href="/privacy" target="_blank" className="underline underline-offset-4">privacy policy</Link>.
          </p>
        )}
        <button className="btn-primary w-full py-3 text-base" disabled={busy}>
          {busy ? (isLogin ? 'Logging in…' : 'Creating account…') : isLogin ? 'Log in' : 'Create account'}
        </button>
      </form>

      <p className="mt-8 border-t border-frost pt-6 text-sm text-slate">
        {isLogin ? 'No account yet? ' : 'Already have an account? '}
        <Link href={otherHref} className="font-semibold text-ink underline decoration-tag decoration-2 underline-offset-4">
          {isLogin ? 'Create one' : 'Log in'}
        </Link>
      </p>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex justify-between text-sm font-medium">
        {label}
        {hint && <span className="font-normal text-slate">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
