// apps/web/src/app/orders/[id]/page.js
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { use, useCallback, useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import StatusBadge from '@/components/orders/StatusBadge';
import Timeline from '@/components/orders/Timeline';
import OrderActions from '@/components/orders/OrderActions';
import ReviewBox from '@/components/orders/ReviewBox';

export default function OrderPage({ params }) {
  const { id } = use(params);
  const { user, loading } = useRequireAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () => api(`/api/orders/${id}`).then(({ order: o }) => setOrder(o)).catch((err) => setError(err.message)),
    [id]
  );
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-12 text-center">
        <h1 className="text-3xl font-extrabold">Order not found</h1>
        <Link href="/orders" className="btn-primary">My purchases</Link>
      </div>
    );
  }
  if (loading || !order) return <div className="h-96 animate-pulse rounded-lg bg-mist" />;

  const role = order.role;
  const other = role === 'seller' ? order.buyer : order.seller;
  const a = order.amounts;

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div className="space-y-6">
        <Link href={role === 'seller' ? '/orders?role=seller' : '/orders'} className="text-sm text-slate hover:text-ink">
          {role === 'seller' ? 'My sales' : 'My purchases'}
        </Link>
        <div className="flex gap-5">
          <Link href={`/listings/${order.listing}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-md bg-mist">
            {order.snapshot?.imageUrl && <Image src={order.snapshot.imageUrl} alt="" fill sizes="96px" className="object-cover" />}
          </Link>
          <div className="min-w-0 space-y-2">
            <StatusBadge status={order.status} role={role} />
            <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{order.snapshot?.title}</h1>
            <p className="text-sm text-slate">
              {role === 'seller' ? 'Buyer' : 'Seller'}:{' '}
              <Link href={`/users/${other?._id}`} className="font-medium text-ink hover:underline">{other?.name}</Link>
              <span className="mx-2">/</span>
              Ordered {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {['paid', 'shipped', 'completed', 'disputed'].includes(order.status) && <Timeline order={order} />}

      <OrderActions order={order} role={role} onChange={load} />

      <section className="grid gap-8 border-t border-frost pt-8 sm:grid-cols-2">
        <div className="space-y-2 text-sm">
          <h2 className="text-lg font-bold">Delivery</h2>
          {order.delivery === 'pickup' ? (
            <p>Pickup from the seller</p>
          ) : order.shippingAddress ? (
            <p>
              {order.shippingAddress.name}<br />
              {order.shippingAddress.line1}<br />
              {order.shippingAddress.postalCode} {order.shippingAddress.city}
            </p>
          ) : (
            <p className="text-slate">Shown after payment</p>
          )}
        </div>
        <dl className="space-y-2 text-sm">
          <h2 className="text-lg font-bold">Money</h2>
          <Row label="Item" value={formatPrice(a.itemOre)} />
          <Row label="Shipping" value={a.shippingOre ? formatPrice(a.shippingOre) : 'Free'} />
          {role === 'seller' ? (
            <>
              {a.sellerFeeOre > 0 && <Row label="Qup Market fee" value={`− ${formatPrice(a.sellerFeeOre)}`} />}
              <Row label="You get" value={formatPrice(a.sellerPayoutOre)} strong />
            </>
          ) : (
            <>
              {a.buyerFeeOre > 0 && <Row label="Buyer protection" value={formatPrice(a.buyerFeeOre)} />}
              <Row label="You paid" value={formatPrice(a.totalOre)} strong />
            </>
          )}
        </dl>
      </section>

      {order.status === 'completed' && <ReviewBox orderId={order._id} otherName={other?.name} />}
    </div>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className={`flex justify-between ${strong ? 'border-t border-frost pt-2 font-semibold' : ''}`}>
      <dt className={strong ? '' : 'text-slate'}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
