// apps/web/src/components/admin/AdminNav.js
import Link from 'next/link';

export default function AdminNav({ active }) {
  return (
    <nav className="flex gap-4 text-sm" aria-label="Admin">
      {[
        ['disputes', 'Disputes', '/admin/disputes'],
        ['reports', 'Reported listings', '/admin/reports'],
      ].map(([key, label, href]) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? 'page' : undefined}
          className={`rounded-md px-3 py-1.5 ${active === key ? 'bg-ink text-snow' : 'bg-mist text-slate hover:text-ink'}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
