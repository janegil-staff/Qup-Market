// apps/web/src/components/Header.js
'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function Header() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">Q</span>
          Qup Market
        </Link>

        <nav className="flex items-center gap-2">
          <Link href="/sell" className="btn-primary hidden sm:inline-flex">
            + Sell an item
          </Link>

          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
          ) : user ? (
            <div className="relative">
              <button className="btn-ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {user.name?.[0]?.toUpperCase()}
                </span>
                <span className="hidden sm:inline">{user.name}</span>
              </button>
              {open && (
                <div
                  className="card absolute right-0 mt-2 w-52 overflow-hidden p-1 shadow-lg"
                  onClick={() => setOpen(false)}
                >
                  <MenuLink href="/orders">My purchases</MenuLink>
                  <MenuLink href="/orders?role=seller">My sales</MenuLink>
                  <MenuLink href="/sell/listings">My listings</MenuLink>
                  <MenuLink href={`/users/${user.id || user._id}`}>My profile</MenuLink>
                  <button
                    onClick={logout}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Log in
              </Link>
              <Link href="/register" className="btn-ghost hidden sm:inline-flex">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function MenuLink({ href, children }) {
  return (
    <Link href={href} className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100">
      {children}
    </Link>
  );
}
