// apps/web/src/components/orders/OrderActions.js
'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { CARRIERS } from '@/lib/orders';
import ReportProblem from './ReportProblem';

// The one thing each side should do next, depending on status
export default function OrderActions({ order, role, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(false);
  const [dispute, setDispute] = useState(null);
  const pickup = order.delivery === 'pickup';

  useEffect(() => {
    if (['disputed', 'refunded', 'completed'].includes(order.status)) {
      api(`/api/orders/${order._id}/dispute`).then(({ dispute: d }) => setDispute(d)).catch(() => {});
    }
  }, [order._id, order.status]);

  const run = async (path, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/orders/${order._id}${path}`, { method: 'POST', body });
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const err = error && <p role="alert" className="text-sm text-alert">{error}</p>;

  if (reporting) return <ReportProblem order={order} onClose={() => setReporting(false)} />;

  // ---------- problem reported ----------
  if (dispute) {
    return (
      <Panel title={dispute.status === 'open' ? 'A problem was reported' : 'The reported problem is closed'}>
        <p>
          {dispute.status === 'open'
            ? 'The money is on hold. Talk it through in the case, or wait for Qup Market to decide.'
            : 'See the case for the outcome.'}
        </p>
        <Link href={`/disputes/${dispute._id}`} className="btn-primary">Open the case</Link>
      </Panel>
    );
  }

  // ---------- buyer ----------
  if (role === 'buyer') {
    if (order.status === 'pending_payment') {
      return (
        <Panel title="Payment not finished">
          <p>The item is reserved until {new Date(order.expiresAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/checkout/${order.listing}`} className="btn-primary">Finish payment</Link>
            <button className="btn-ghost" disabled={busy} onClick={() => run('/cancel')}>Cancel order</button>
          </div>
          {err}
        </Panel>
      );
    }
    if (order.status === 'paid') {
      return (
        <Panel title={pickup ? 'Arrange the pickup' : 'Waiting for the seller to ship'}>
          <p>
            {pickup
              ? `Agree on a time with ${order.seller?.name}. When you have the item, the seller marks it as handed over and you confirm.`
              : `${order.seller?.name} has been told to ship it. You'll see the tracking number here.`}
          </p>
          <button className="text-sm text-slate underline underline-offset-4 hover:text-ink" onClick={() => setReporting(true)}>
            Seller hasn't shipped?
          </button>
        </Panel>
      );
    }
    if (order.status === 'shipped') {
      return (
        <Panel title={pickup ? 'Did you get it?' : 'Has it arrived?'}>
          {!pickup && <Tracking tracking={order.tracking} />}
          <p>
            Check the item, then confirm. That releases {formatPrice(order.amounts.totalOre)} to the seller. If you
            don't answer, the seller is paid automatically on {formatDate(order.autoReleaseAt)}.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              className="btn-primary"
              disabled={busy}
              onClick={() => run('/confirm', undefined, 'Confirm the item arrived as described? The seller will be paid.')}
            >
              {busy ? 'Confirming…' : 'Received, all OK'}
            </button>
            <button className="btn-ghost" onClick={() => setReporting(true)}>Report a problem</button>
          </div>
          {err}
        </Panel>
      );
    }
  }

  // ---------- seller ----------
  if (role === 'seller') {
    if (order.status === 'paid') {
      return <ShipForm order={order} pickup={pickup} busy={busy} run={run} err={err} />;
    }
    if (order.status === 'shipped') {
      return (
        <Panel title="Waiting for the buyer">
          {!pickup && <Tracking tracking={order.tracking} />}
          <p>
            You get {formatPrice(order.amounts.sellerPayoutOre)} when the buyer confirms, or automatically on{' '}
            {formatDate(order.autoReleaseAt)}.
          </p>
        </Panel>
      );
    }
    if (order.status === 'completed') {
      return (
        <Panel title="You've been paid">
          <p>
            {formatPrice(order.amounts.sellerPayoutOre)} was sent to your Stripe account. Stripe pays it out to your
            bank on its normal schedule.
          </p>
        </Panel>
      );
    }
  }

  if (order.status === 'completed') {
    return (
      <Panel title="All done">
        <p>You confirmed the item and the seller has been paid.</p>
      </Panel>
    );
  }
  return null;
}

function ShipForm({ order, pickup, busy, run, err }) {
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [number, setNumber] = useState('');
  const [url, setUrl] = useState('');
  const a = order.shippingAddress;

  return (
    <Panel title={pickup ? 'Hand it over' : 'Ship it now'} tone="action">
      {pickup ? (
        <p>Meet {order.buyer?.name} and hand over the item, then mark it here.</p>
      ) : (
        <div className="rounded-md bg-white p-3 text-sm">
          <p className="font-semibold">Send to</p>
          <p>{a?.name}</p>
          <p>{a?.line1}{a?.line2 ? `, ${a.line2}` : ''}</p>
          <p>{a?.postalCode} {a?.city}</p>
          {a?.phone && <p className="text-slate">{a.phone}</p>}
        </div>
      )}

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          run('/ship', pickup ? {} : { carrier, number: number.trim(), url: url.trim() || undefined });
        }}
      >
        {!pickup && (
          <>
            <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
              <select className="input" value={carrier} onChange={(e) => setCarrier(e.target.value)} aria-label="Carrier">
                {CARRIERS.map((c) => <option key={c}>{c}</option>)}
              </select>
              <input className="input" placeholder="Tracking number" value={number} onChange={(e) => setNumber(e.target.value)} required />
            </div>
            <input className="input" placeholder="Tracking link (optional, https://…)" value={url} onChange={(e) => setUrl(e.target.value)} />
          </>
        )}
        <div className="flex flex-wrap gap-3">
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Saving…' : pickup ? 'Mark as handed over' : 'Mark as shipped'}
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={busy}
            onClick={() => run('/seller-cancel', {}, 'Cancel the sale? The buyer gets a full refund and the item goes back on sale.')}
          >
            I can't sell it after all
          </button>
        </div>
        {err}
      </form>
    </Panel>
  );
}

function Tracking({ tracking }) {
  if (!tracking?.number) return null;
  return (
    <p className="rounded-md bg-white px-3 py-2 text-sm">
      <span className="text-slate">{tracking.carrier || 'Tracking'}:</span>{' '}
      {tracking.url ? (
        <a href={tracking.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
          {tracking.number}
        </a>
      ) : (
        <span className="font-semibold">{tracking.number}</span>
      )}
    </p>
  );
}

function Panel({ title, children, tone }) {
  return (
    <section className={`space-y-4 rounded-lg p-5 ${tone === 'action' ? 'bg-tag/25' : 'bg-mist'}`}>
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="space-y-4 text-ink-soft">{children}</div>
    </section>
  );
}
