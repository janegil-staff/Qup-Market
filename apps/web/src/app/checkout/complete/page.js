// apps/web/src/app/checkout/complete/page.js
'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';

export default function CompletePage() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const { user, loading } = useRequireAuth();
  if (loading || !user) return null;
  return <Result />;
}

// Stripe sends the buyer here. The webhook marks the order paid – poll until it has.
function Result() {
  const params = useSearchParams();
  const orderId = params.get('order');
  const redirectStatus = params.get('redirect_status');
  const [order, setOrder] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!orderId || redirectStatus === 'failed') return;
    let tries = 0;
    let stop = false;
    const poll = async () => {
      try {
        const { order: o } = await api(`/api/orders/${orderId}`);
        setOrder(o);
        if (o.status !== 'pending_payment' || stop) return;
      } catch {
        // keep trying
      }
      tries += 1;
      if (tries > 20) return setTimedOut(true);
      setTimeout(poll, 1500);
    };
    poll();
    return () => {
      stop = true;
    };
  }, [orderId, redirectStatus]);

  if (redirectStatus === 'failed') {
    return (
      <Panel title="The payment didn't go through">
        <p>Nothing was charged. The item stays reserved for you for a few more minutes.</p>
        <Link href="/" className="btn-primary">Back to the market</Link>
      </Panel>
    );
  }

  if (!order || (order.status === 'pending_payment' && !timedOut)) {
    return (
      <Panel title="Confirming your payment">
        <p>This usually takes a few seconds.</p>
        <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-frost border-t-ink" />
      </Panel>
    );
  }

  if (order.status === 'pending_payment') {
    return (
      <Panel title="Still waiting for the bank">
        <p>Your payment is being processed. You'll see the order under My purchases once it's confirmed.</p>
        <Link href="/orders" className="btn-primary">Go to My purchases</Link>
      </Panel>
    );
  }

  if (order.status === 'refunded') {
    return (
      <Panel title="Someone else got there first">
        <p>The item was sold to another buyer before your payment finished. You've been refunded in full.</p>
        <Link href="/" className="btn-primary">Browse other items</Link>
      </Panel>
    );
  }

  const pickup = order.delivery === 'pickup';
  return (
    <div className="mx-auto max-w-xl space-y-8 py-8">
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold">It's yours.</h1>
        <p className="text-lg text-slate">
          You paid {formatPrice(order.amounts.totalOre)} for “{order.snapshot?.title}”. We're holding the money
          until you have the item.
        </p>
      </div>

      <ol className="space-y-4 border-y border-frost py-6">
        {[
          ['Paid', 'Your money is held by Qup Market.', true],
          [pickup ? 'Pick it up' : 'Seller ships it', pickup ? 'Agree on a time with the seller.' : "You'll get the tracking number in My purchases.", false],
          ['Confirm it arrived', 'Then the seller gets paid. Something wrong? Report it instead.', false],
        ].map(([title, text, done], i) => (
          <li key={title} className="grid grid-cols-[2rem_1fr] gap-3">
            <span
              className={`grid h-8 w-8 place-items-center rounded-full font-display font-bold ${
                done ? 'bg-pine text-snow' : 'border border-frost bg-white text-slate'
              }`}
            >
              {done ? '✓' : i + 1}
            </span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="text-sm text-slate">{text}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <Link href={`/orders/${order._id}`} className="btn-primary">See your order</Link>
        <Link href="/" className="btn-ghost">Keep browsing</Link>
      </div>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center text-slate">
      <h1 className="text-3xl font-extrabold text-ink">{title}</h1>
      {children}
    </div>
  );
}
