// apps/web/src/app/sell/edit/[id]/page.js
'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { useSellerStatus } from '@/components/sell/SellerStatus';
import ListingForm from '@/components/sell/ListingForm';

export default function EditListingPage({ params }) {
  const { id } = use(params);
  const { user, loading } = useRequireAuth();
  const { status } = useSellerStatus();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api(`/api/listings/${id}`)
      .then(({ listing: l, isOwner }) => {
        if (!isOwner) throw new Error("This isn't your listing");
        if (!['draft', 'active'].includes(l.status)) throw new Error(`A ${l.status} listing can't be edited`);
        setListing(l);
      })
      .catch((err) => setError(err.message));
  }, [id, user]);

  if (error) {
    return (
      <div className="card mx-auto max-w-lg space-y-3 p-8 text-center">
        <p className="font-semibold">{error}</p>
        <Link href="/sell/listings" className="btn-ghost">Back to my listings</Link>
      </div>
    );
  }
  if (loading || !user || !listing) return <div className="card mx-auto h-64 max-w-2xl animate-pulse bg-slate-100" />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit listing</h1>
      <ListingForm listing={listing} canSell={Boolean(status?.canSell)} />
    </div>
  );
}
