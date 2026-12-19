// apps/web/src/components/Header.js
'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Logo from './Logo';

export default function Header() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !menu.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-frost bg-snow/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Qup Market home">
          <Logo />
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link href="/sell" className="btn-primary">
            Sell an item
          </Link>

          {loading ? (
            <div className="h-10 w-10 animate-pulse rounded-full bg-mist" />
          ) : user ? (
            <div className="relative" ref={menu}>
              <button
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="grid h-10 w-10 place-items-center rounded-full bg-ink font-display text-sm font-bold text-snow transition-colors hover:bg-pine"
              >
                {user.name?.[0]?.toUpperCase()}
              </button>
              {open && (
                <div role="menu" className="card absolute right-0 mt-2 w-60 overflow-hidden py-1.5">
                  <p className="border-b border-frost px-4 pb-2.5 pt-1 text-sm">
                    <span className="block font-semibold">{user.name}</span>
                    <span className="text-slate">{user.email}</span>
                  </p>
                  <MenuLink href="/orders">My purchases</MenuLink>
                  <MenuLink href="/orders?role=seller">My sales</MenuLink>
                  <MenuLink href="/sell/listings">My listings</MenuLink>
                  <MenuLink href={`/users/${user.id || user._id}`}>My public profile</MenuLink>
                  <MenuLink href="/settings">Settings</MenuLink>
                  {user.isStaff && <MenuLink href="/admin">Admin</MenuLink>}
                  <button
                    role="menuitem"
                    onClick={logout}
                    className="mt-1 w-full border-t border-frost px-4 py-2.5 text-left text-sm text-alert hover:bg-mist"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn-ghost">
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

function MenuLink({ href, children }) {
  return (
    <Link role="menuitem" href={href} className="block px-4 py-2 text-sm hover:bg-mist">
      {children}
    </Link>
  );
}
