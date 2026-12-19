// apps/web/src/app/not-found.js
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="card grid place-items-center gap-3 px-6 py-20 text-center">
      <p className="text-5xl">🔎</p>
      <h1 className="text-xl font-bold">We couldn't find that</h1>
      <p className="text-slate-500">It may have been sold or removed.</p>
      <Link href="/" className="btn-primary mt-2">Back to the market</Link>
    </div>
  );
}
