// apps/web/src/app/admin/layout.js
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { ROLE_LABEL } from '@/lib/admin';

const NAV = [
  ['/admin', 'Overview'],
  ['/admin/orders', 'Orders'],
  ['/admin/users', 'Users'],
  ['/admin/listings', 'Listings'],
  ['/admin/disputes', 'Disputes'],
  ['/admin/reports', 'Reports'],
  ['/admin/demo-data', 'Demo data', 'admin'],
];

export default function AdminLayout({ children }) {
  const { user, loading } = useRequireAuth();
  const pathname = usePathname();

  if (loading || !user) return <div className="h-64 animate-pulse rounded-lg bg-mist" />;
  if (!user.isStaff) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="text-3xl font-extrabold">Admins only</h1>
        <p className="text-slate">This part of Qup Market is for admins and moderators.</p>
        <Link href="/" className="btn-primary">Back to the market</Link>
      </div>
    );
  }

  const active = (href) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  return (
    <div className="grid gap-8 lg:grid-cols-[12rem_1fr]">
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div>
          <p className="font-display text-lg font-bold">Admin</p>
          <p className="text-[13px] text-slate">
            {user.name}, {ROLE_LABEL[user.role]?.toLowerCase()}
          </p>
        </div>
        <nav aria-label="Admin" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {NAV.filter(([, , only]) => !only || user.isAdmin).map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? 'page' : undefined}
              className={`shrink-0 rounded-md px-3 py-2 text-sm transition-colors ${
                active(href) ? 'bg-ink font-semibold text-snow' : 'text-slate hover:bg-mist hover:text-ink'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
