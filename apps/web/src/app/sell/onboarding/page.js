// apps/web/src/app/sell/onboarding/page.js
'use client';
import Link from 'next/link';
import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { useSellerStatus, startOnboarding } from '@/components/sell/SellerStatus';

export default function OnboardingReturnPage() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const { user, loading: authLoading } = useRequireAuth();
  if (authLoading || !user) return <div className="card mx-auto h-48 max-w-lg animate-pulse bg-slate-100" />;
  return <Result />;
}

function Result() {
  const params = useSearchParams();
  const { status, loading } = useSellerStatus();

  // Stripe sends people to ?refresh=1 when the link expired – start a new one
  useEffect(() => {
    if (params.get('refresh')) startOnboarding().catch(() => {});
  }, [params]);

  if (params.get('refresh') || loading) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <p className="text-slate-500">Checking with Stripe…</p>
      </div>
    );
  }

  const done = status?.canSell;
  return (
    <div className="card mx-auto max-w-lg space-y-4 p-8 text-center">
      <p className="text-5xl">{done ? '🎉' : '⏳'}</p>
      <h1 className="text-xl font-bold">{done ? "You're ready to sell" : 'Almost there'}</h1>
      <p className="text-slate-600">
        {done
          ? 'Payouts are set up. Money from your sales goes to your bank account through Stripe.'
          : status?.detailsSubmitted
            ? 'Stripe is checking your details. This usually takes a minute – refresh this page shortly.'
            : 'Stripe still needs some details from you.'}
      </p>
      {!done && status?.requirements?.length > 0 && (
        <p className="text-xs text-slate-400">Missing: {status.requirements.join(', ')}</p>
      )}
      <div className="flex justify-center gap-3">
        {done ? (
          <>
            <Link href="/sell" className="btn-primary">Sell an item</Link>
            <Link href="/sell/listings" className="btn-ghost">My listings</Link>
          </>
        ) : (
          <>
            <button className="btn-primary" onClick={() => startOnboarding()}>Continue with Stripe</button>
            <button className="btn-ghost" onClick={() => window.location.reload()}>Refresh</button>
          </>
        )}
      </div>
    </div>
  );
}
