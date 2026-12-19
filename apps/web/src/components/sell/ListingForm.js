// apps/web/src/components/sell/ListingForm.js
'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { CATEGORY_LABELS, CONDITION_LABELS, formatPrice } from '@/lib/format';
import PhotoUploader from './PhotoUploader';
import { buyerFee, sellerFee } from '@/lib/fees';
import { useConfig } from '@/lib/useConfig';

const EMPTY = {
  title: '',
  description: '',
  price: '',
  category: '',
  condition: '',
  city: '',
  shippingOffered: true,
  shippingPrice: '79',
  pickup: false,
  images: [],
};

function fromListing(l) {
  return {
    title: l.title,
    description: l.description || '',
    price: String(l.priceOre / 100),
    category: l.category,
    condition: l.condition,
    city: l.city || '',
    shippingOffered: l.shipping?.offered ?? true,
    shippingPrice: String((l.shipping?.priceOre || 0) / 100),
    pickup: Boolean(l.pickup),
    images: l.images || [],
  };
}

function toBody(f) {
  return {
    title: f.title.trim(),
    description: f.description.trim(),
    priceOre: Math.round(Number(f.price) * 100),
    category: f.category,
    condition: f.condition,
    city: f.city.trim(),
    shipping: {
      offered: f.shippingOffered,
      priceOre: f.shippingOffered ? Math.round(Number(f.shippingPrice || 0) * 100) : 0,
    },
    pickup: f.pickup,
    images: f.images,
  };
}

function validate(f, publishing) {
  if (f.title.trim().length < 3) return 'Give your item a title (at least 3 characters)';
  const price = Number(f.price);
  if (!price || price < 10) return 'Price must be at least 10 kr';
  if (price > 100000) return 'Price can be at most 100 000 kr';
  if (!f.category) return 'Choose a category';
  if (!f.condition) return 'Choose the condition';
  if (publishing) {
    if (!f.images.length) return 'Add at least one photo';
    if (!f.shippingOffered && !f.pickup) return 'Offer shipping, pickup, or both';
  }
  return null;
}

/**
 * listing: existing listing when editing (optional)
 * canSell: seller finished Stripe onboarding
 */
export default function ListingForm({ listing, canSell, onNeedOnboarding }) {
  const router = useRouter();
  const config = useConfig();
  const [form, setForm] = useState(listing ? fromListing(listing) : EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const savedId = useRef(listing?._id || null);
  const unsaved = useRef(new Set()); // uploaded but not yet on a saved listing

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  // Clean up photos uploaded but never saved when leaving the page
  useEffect(() => {
    const cleanup = () => {
      const ids = [...unsaved.current];
      if (!ids.length) return;
      api('/api/uploads/images', { method: 'DELETE', body: { publicIds: ids } }).catch(() => {});
    };
    return cleanup;
  }, []);

  const save = async (publish) => {
    setError('');
    const problem = validate(form, publish);
    if (problem) return setError(problem);
    if (publish && !canSell) return onNeedOnboarding?.();

    setBusy(publish ? 'publish' : 'save');
    try {
      const body = toBody(form);
      let saved;
      if (savedId.current) {
        ({ listing: saved } = await api(`/api/listings/${savedId.current}`, { method: 'PATCH', body }));
      } else {
        ({ listing: saved } = await api('/api/listings', { method: 'POST', body }));
        savedId.current = saved._id;
      }
      // Photos uploaded then removed before saving: delete them from Cloudinary
      const kept = new Set(form.images.map((i) => i.publicId));
      const dropped = [...unsaved.current].filter((pid) => !kept.has(pid));
      if (dropped.length) {
        api('/api/uploads/images', { method: 'DELETE', body: { publicIds: dropped } }).catch(() => {});
      }
      unsaved.current.clear();

      if (publish && saved.status === 'draft') {
        await api(`/api/listings/${saved._id}/publish`, { method: 'POST' });
      }
      router.push(publish || saved.status === 'active' ? `/listings/${saved._id}` : '/sell/listings');
      router.refresh();
    } catch (err) {
      if (err.code === 'SELLER_ONBOARDING_REQUIRED') onNeedOnboarding?.();
      setError(err.message);
      setBusy('');
    }
  };

  const price = Number(form.price) || 0;
  const fee = sellerFee(Math.round(price * 100), config);
  const protection = buyerFee(Math.round(price * 100), config);
  const isActive = listing?.status === 'active';

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
      <Section title="Photos">
        <PhotoUploader
          images={form.images}
          onChange={(images) => setForm((f) => ({ ...f, images }))}
          onUploaded={(ids) => ids.forEach((id) => unsaved.current.add(id))}
        />
      </Section>

      <Section title="About the item">
        <Field label="Title">
          <input className="input" value={form.title} onChange={set('title')} maxLength={100} placeholder="E.g. IKEA Poäng armchair, beige" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category">
            <select className="input" value={form.category} onChange={set('category')}>
              <option value="">Choose…</option>
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Condition">
            <select className="input" value={form.condition} onChange={set('condition')}>
              <option value="">Choose…</option>
              {Object.entries(CONDITION_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Description" hint={`${form.description.length}/5000`}>
          <textarea
            className="input min-h-32"
            value={form.description}
            onChange={set('description')}
            maxLength={5000}
            placeholder="Size, age, any flaws, why you're selling…"
          />
        </Field>
      </Section>

      <Section title="Price and delivery">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (kr)">
            <input className="input" inputMode="decimal" value={form.price} onChange={set('price')} placeholder="499" />
          </Field>
          <Field label="City">
            <input className="input" value={form.city} onChange={set('city')} maxLength={80} placeholder="Oslo" />
          </Field>
        </div>

        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.shippingOffered} onChange={set('shippingOffered')} />
          <span className="text-sm font-medium">I can ship it</span>
        </label>
        {form.shippingOffered && (
          <Field label="Shipping price the buyer pays (kr)" hint="0 = free shipping">
            <input className="input sm:w-40" inputMode="decimal" value={form.shippingPrice} onChange={set('shippingPrice')} />
          </Field>
        )}
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.pickup} onChange={set('pickup')} />
          <span className="text-sm font-medium">Buyer can pick it up</span>
        </label>

        {price > 0 && (
          <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            You get <span className="font-semibold text-ink">{formatPrice(price * 100 - fee)}</span> for the item, plus
            shipping{fee ? ` (Qup Market fee: ${formatPrice(fee)})` : ''}. The buyer pays {formatPrice(protection)} for buyer
            protection on top.
          </div>
        )}
      </Section>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {!isActive && (
          <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => save(false)}>
            {busy === 'save' ? 'Saving…' : 'Save as draft'}
          </button>
        )}
        <button type="button" className="btn-primary px-6" disabled={!!busy} onClick={() => save(!isActive)}>
          {busy === 'publish' ? 'Publishing…' : busy ? 'Saving…' : isActive ? 'Save changes' : 'Publish'}
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }) {
  return (
    <section className="card space-y-4 p-5">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex justify-between text-sm font-medium">
        {label}
        {hint && <span className="font-normal text-slate-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
