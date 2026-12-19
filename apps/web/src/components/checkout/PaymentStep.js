// apps/web/src/components/checkout/PaymentStep.js
'use client';
import { useEffect, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { getStripe, stripeAppearance } from '@/lib/stripe';
import { formatPrice } from '@/lib/format';

export default function PaymentStep({ clientSecret, order, onCancel }) {
  return (
    <Elements stripe={getStripe()} options={{ clientSecret, appearance: stripeAppearance, locale: 'en' }}>
      <PayForm order={order} onCancel={onCancel} />
    </Elements>
  );
}

function useCountdown(until) {
  const [left, setLeft] = useState(() => new Date(until).getTime() - Date.now());
  useEffect(() => {
    const t = setInterval(() => setLeft(new Date(until).getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);
  return Math.max(0, left);
}

function PayForm({ order, onCancel }) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = useCountdown(order.expiresAt);
  const mins = Math.floor(left / 60000);
  const secs = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');

  const pay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setError('');
    setBusy(true);
    const { error: err } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/complete?order=${order._id}`,
      },
    });
    // Only reached if the payment failed right away (otherwise Stripe redirects)
    setError(err?.message || 'The payment did not go through. Try again or use another card.');
    setBusy(false);
  };

  if (left === 0) {
    return (
      <div className="space-y-3 rounded-lg border border-frost bg-white p-5">
        <p className="font-semibold">The reservation ran out</p>
        <p className="text-sm text-slate">The item went back on sale. Start again to buy it, if it's still available.</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>Start again</button>
      </div>
    );
  }

  return (
    <form onSubmit={pay} className="space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold">Payment</h2>
        <p className={`text-sm tabular-nums ${left < 5 * 60000 ? 'font-semibold text-alert' : 'text-slate'}`}>
          Reserved for you for {mins}:{secs}
        </p>
      </div>

      <div className="min-h-40 rounded-lg border border-frost bg-white p-4">
        {loadError ? (
          <div className="space-y-3 text-sm">
            <p className="font-semibold text-alert">The payment form couldn’t load.</p>
            <p className="text-slate">{loadError}</p>
            <button type="button" className="btn-ghost" onClick={() => window.location.reload()}>Try again</button>
          </div>
        ) : (
          <PaymentElement
            onReady={() => setReady(true)}
            onLoadError={(e) => setLoadError(e?.error?.message || 'Check your connection and try again.')}
            options={{ layout: 'tabs' }}
          />
        )}
      </div>

      {error && <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2.5 text-sm text-alert">{error}</p>}

      <button className="btn-primary w-full py-3.5 text-base" disabled={!stripe || !ready || busy}>
        {busy ? 'Paying…' : `Pay ${formatPrice(order.amounts.totalOre)}`}
      </button>
      <button type="button" onClick={onCancel} disabled={busy} className="w-full text-sm text-slate underline-offset-4 hover:text-ink hover:underline">
        Cancel and release the item
      </button>
    </form>
  );
}
