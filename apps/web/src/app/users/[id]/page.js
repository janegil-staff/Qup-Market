// apps/web/src/app/users/[id]/page.js
import { notFound } from 'next/navigation';
import { serverGet } from '@/lib/serverApi';
import { formatDate } from '@/lib/format';
import ListingCard from '@/components/ListingCard';
import Stars from '@/components/Stars';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await serverGet(`/api/users/${id}`);
  return { title: data?.user?.name ? `${data.user.name} on Qup Market` : 'Profile' };
}

export default async function UserPage({ params }) {
  const { id } = await params;
  const [profile, reviews] = await Promise.all([
    serverGet(`/api/users/${id}`),
    serverGet(`/api/users/${id}/reviews?as=seller`),
  ]);
  if (!profile?.user) notFound();

  const u = profile.user;
  const stars = reviews?.stars || {};
  const totalStars = Object.values(stars).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-10">
      <section className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-100 text-3xl font-bold text-brand-700">
          {u.name?.[0]?.toUpperCase()}
        </span>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{u.name}</h1>
          <Stars value={u.ratingAvg} count={u.ratingCount} size="text-base" />
          <p className="mt-1 text-sm text-slate-500">
            Member since {formatDate(u.memberSince)} · {u.soldCount} sold
          </p>
        </div>
        {totalStars > 0 && (
          <div className="w-full space-y-1 sm:w-56">
            {[5, 4, 3, 2, 1].map((n) => (
              <div key={n} className="flex items-center gap-2 text-xs">
                <span className="w-3">{n}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${((stars[n] || 0) / totalStars) * 100}%` }}
                  />
                </div>
                <span className="w-5 text-right text-slate-500">{stars[n] || 0}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-bold">For sale ({profile.activeListings.length})</h2>
        {profile.activeListings.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {profile.activeListings.map((l) => (
              <ListingCard key={l._id} listing={l} />
            ))}
          </div>
        ) : (
          <p className="text-slate-500">Nothing for sale right now.</p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-bold">Reviews from buyers</h2>
        {reviews?.items?.length ? (
          <ul className="space-y-3">
            {reviews.items.map((r) => (
              <li key={r._id} className="card p-4">
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} />
                  <span className="text-xs text-slate-500">{formatDate(r.createdAt)}</span>
                </div>
                {r.text && <p className="mt-2 text-slate-700">{r.text}</p>}
                <p className="mt-2 text-xs text-slate-500">
                  {r.reviewer?.name} · bought “{r.snapshot?.title}”
                </p>
                {r.reply?.text && (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                    <span className="font-semibold">{u.name} replied:</span> {r.reply.text}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500">No reviews yet.</p>
        )}
      </section>
    </div>
  );
}
