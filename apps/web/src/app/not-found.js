// apps/web/src/app/not-found.js
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold">Not here anymore</h1>
      <p className="text-slate">The item may have been sold or taken down, or the link is wrong.</p>
      <Link href="/" className="btn-primary">Browse items for sale</Link>
    </div>
  );
}
