// apps/web/src/app/users/[id]/page.js
import { notFound } from 'next/navigation';
import { serverGet } from '@/lib/serverApi';
import { formatDate } from '@/lib/format';
import ListingCard from '@/components/ListingCard';
import Stars from '@/components/Stars';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await serverGet(`/api/users/${id}`);
  return { title: data?.user?.name ? `${data.user.name}` : 'Profile' };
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
    <div className="space-y-14">
      <section className="grid gap-8 border-b border-frost pb-10 md:grid-cols-[1fr_auto] md:items-end">
        <div className="flex items-center gap-5">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-ink font-display text-3xl font-bold text-snow">
            {u.name?.[0]?.toUpperCase()}
          </span>
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">{u.name}</h1>
            <Stars value={u.ratingAvg} count={u.ratingCount} size="text-base" />
          </div>
        </div>
        <dl className="flex gap-8 text-sm">
          <div>
            <dt className="text-slate">Sold</dt>
            <dd className="font-display text-2xl font-bold">{u.soldCount}</dd>
          </div>
          <div>
            <dt className="text-slate">For sale</dt>
            <dd className="font-display text-2xl font-bold">{profile.activeListings.length}</dd>
          </div>
          <div>
            <dt className="text-slate">Member since</dt>
            <dd className="font-display text-2xl font-bold">{new Date(u.memberSince).getFullYear()}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold">For sale</h2>
        {profile.activeListings.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {profile.activeListings.map((l) => (
              <ListingCard key={l._id} listing={l} />
            ))}
          </div>
        ) : (
          <p className="text-slate">{u.name} has nothing for sale right now.</p>
        )}
      </section>

      <section className="grid gap-10 md:grid-cols-[16rem_1fr]">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold">What buyers say</h2>
          {totalStars > 0 && (
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="grid grid-cols-[1.25rem_1fr_1.5rem] items-center gap-2 text-sm">
                  <span className="text-slate">{n}★</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-mist">
                    <span
                      className="block h-full rounded-full bg-tag-deep"
                      style={{ width: `${((stars[n] || 0) / totalStars) * 100}%` }}
                    />
                  </span>
                  <span className="text-right text-slate">{stars[n] || 0}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {reviews?.items?.length ? (
          <ul className="divide-y divide-frost border-y border-frost">
            {reviews.items.map((r) => (
              <li key={r._id} className="space-y-2 py-5">
                <div className="flex items-center justify-between gap-4">
                  <Stars value={r.rating} />
                  <time className="text-[13px] text-slate">{formatDate(r.createdAt)}</time>
                </div>
                {r.text && <p className="max-w-prose">{r.text}</p>}
                <p className="text-[13px] text-slate">
                  {r.reviewer?.name} bought {r.snapshot?.title ? `“${r.snapshot.title}”` : 'an item'}
                </p>
                {r.reply?.text && (
                  <p className="ml-4 border-l-2 border-tag pl-4 text-sm text-ink-soft">
                    <span className="font-semibold text-ink">{u.name}:</span> {r.reply.text}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate">No reviews yet. They appear after completed sales.</p>
        )}
      </section>
    </div>
  );
}
