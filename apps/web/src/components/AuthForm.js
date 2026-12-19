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

  return (
    <div className="mx-auto max-w-sm py-8">
      <h1 className="text-2xl font-bold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
      <p className="mt-1 text-slate-500">
        {isLogin ? 'Log in to buy and sell.' : 'Free to join. Buy safely, sell in minutes.'}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-3">
        {!isLogin && (
          <input className="input" placeholder="Your name" value={form.name} onChange={set('name')} required />
        )}
        <input
          className="input"
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          required
        />
        <input
          className="input"
          type="password"
          placeholder={isLogin ? 'Password' : 'Password (at least 8 characters)'}
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          minLength={8}
          value={form.password}
          onChange={set('password')}
          required
        />
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {isLogin ? 'New here? ' : 'Already have an account? '}
        <Link
          href={`/${isLogin ? 'register' : 'login'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="font-semibold text-brand-700 hover:underline"
        >
          {isLogin ? 'Create an account' : 'Log in'}
        </Link>
      </p>
    </div>
  );
}
