// apps/web/src/app/checkout/[id]/page.js
'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import OrderSummary from '@/components/checkout/OrderSummary';
import DeliveryStep, { EMPTY_ADDRESS, addressProblem } from '@/components/checkout/DeliveryStep';
import PaymentStep from '@/components/checkout/PaymentStep';

export default function CheckoutPage({ params }) {
  const { id } = use(params);
  const { user, loading } = useRequireAuth();
  if (loading || !user) return <Skeleton />;
  return <Checkout listingId={id} user={user} />;
}

function Checkout({ listingId, user }) {
  const router = useRouter();
  const [listing, setListing] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [delivery, setDelivery] = useState(null);
  const [address, setAddress] = useState({ ...EMPTY_ADDRESS, name: user.name || '' });
  const [session, setSession] = useState(null); // { order, clientSecret }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/api/listings/${listingId}`)
      .then(({ listing: l, isOwner }) => {
        if (isOwner) throw new Error("This is your own listing, so you can't buy it.");
        if (!['active', 'reserved'].includes(l.status)) throw new Error('This item is no longer for sale.');
        setListing(l);
        setDelivery(l.shipping?.offered ? 'shipping' : 'pickup');
      })
      .catch((err) => setLoadError(err.message));
  }, [listingId]);

  const start = async () => {
    setError('');
    if (delivery === 'shipping') {
      const problem = addressProblem(address);
      if (problem) return setError(problem);
    }
    setBusy(true);
    try {
      const data = await api('/api/orders/checkout', {
        method: 'POST',
        body: {
          listingId,
          delivery,
          shippingAddress: delivery === 'shipping' ? { ...address, country: 'NO' } : undefined,
        },
      });
      setSession(data);
    } catch (err) {
      // Already paid (or being paid): go to the order instead
      if (['ALREADY_PAID', 'PAYMENT_PROCESSING'].includes(err.code) && err.data?.orderId) {
        router.push(`/orders/${err.data.orderId}`);
        return;
      }
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!session) return;
    try {
      await api(`/api/orders/${session.order._id}/cancel`, { method: 'POST' });
    } catch {
      // the reservation expires by itself anyway
    }
    router.push(`/listings/${listingId}`);
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-12 text-center">
        <h1 className="text-3xl font-extrabold">Can't check out</h1>
        <p className="text-slate">{loadError}</p>
        <Link href="/" className="btn-primary">Browse other items</Link>
      </div>
    );
  }
  if (!listing) return <Skeleton />;

  return (
    <div className="space-y-8">
      <div>
        <Link href={`/listings/${listingId}`} className="text-sm text-slate hover:text-ink">Back to the item</Link>
        <h1 className="mt-2 text-4xl font-extrabold">Checkout</h1>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          {session ? (
            <>
              <div className="flex items-start justify-between gap-4 rounded-lg border border-frost bg-white p-4 text-sm">
                <div>
                  <p className="font-semibold">{delivery === 'pickup' ? 'Pickup' : 'Ship to'}</p>
                  <p className="text-slate">
                    {delivery === 'pickup'
                      ? `Meet the seller${listing.city ? ` in ${listing.city}` : ''}`
                      : `${address.name}, ${address.line1}, ${address.postalCode} ${address.city}`}
                  </p>
                </div>
              </div>
              <PaymentStep clientSecret={session.clientSecret} order={session.order} onCancel={cancel} />
            </>
          ) : (
            <>
              <DeliveryStep
                listing={listing}
                delivery={delivery}
                setDelivery={setDelivery}
                address={address}
                setAddress={setAddress}
                buyerName={user.name}
              />
              {error && <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2.5 text-sm text-alert">{error}</p>}
              <button className="btn-primary w-full py-3.5 text-base sm:w-auto sm:px-10" onClick={start} disabled={busy}>
                {busy ? 'Reserving the item…' : 'Continue to payment'}
              </button>
              <p className="text-[13px] text-slate">
                The item is reserved for you for 30 minutes while you pay.
              </p>
            </>
          )}
        </div>

        <OrderSummary listing={listing} delivery={delivery} />
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
      <div className="h-96 animate-pulse rounded-lg bg-mist" />
      <div className="h-72 animate-pulse rounded-lg bg-mist" />
    </div>
  );
}
