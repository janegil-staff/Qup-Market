// apps/web/src/app/sell/page.js
'use client';
import { useRef } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import SellerStatus, { useSellerStatus } from '@/components/sell/SellerStatus';
import ListingForm from '@/components/sell/ListingForm';

export default function SellPage() {
  const { user, loading } = useRequireAuth();
  if (loading || !user) return <div className="card h-64 animate-pulse bg-slate-100" />;
  return <SellInner />;
}

function SellInner() {
  const { status, loading } = useSellerStatus();
  const statusRef = useRef(null);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Sell an item</h1>
        <p className="text-slate-500">Good photos and an honest description sell faster.</p>
      </div>
      <div ref={statusRef}>
        <SellerStatus status={status} loading={loading} />
      </div>
      {!loading && (
        <ListingForm
          canSell={Boolean(status?.canSell)}
          onNeedOnboarding={() => statusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        />
      )}
    </div>
  );
}
