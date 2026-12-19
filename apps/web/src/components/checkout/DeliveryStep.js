// apps/web/src/components/checkout/DeliveryStep.js
'use client';
import { formatPrice } from '@/lib/format';

export const EMPTY_ADDRESS = { name: '', line1: '', line2: '', postalCode: '', city: '', phone: '' };

export function addressProblem(a) {
  if (!a.name.trim()) return 'Enter the name the parcel is addressed to';
  if (!a.line1.trim()) return 'Enter a street address';
  if (!/^\d{4}$/.test(a.postalCode.trim())) return 'Enter a 4-digit Norwegian postcode';
  if (!a.city.trim()) return 'Enter a city';
  return null;
}

export default function DeliveryStep({ listing, delivery, setDelivery, address, setAddress, buyerName }) {
  const canShip = listing.shipping?.offered;
  const canPickup = listing.pickup;
  const set = (k) => (e) => setAddress((a) => ({ ...a, [k]: e.target.value }));

  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="mb-3 font-display text-xl font-bold">How do you want to get it?</legend>
        {canShip && (
          <Option
            checked={delivery === 'shipping'}
            onChange={() => setDelivery('shipping')}
            title="Ship it to me"
            detail={listing.shipping.priceOre ? formatPrice(listing.shipping.priceOre) : 'Free'}
            text="The seller sends it with tracking."
          />
        )}
        {canPickup && (
          <Option
            checked={delivery === 'pickup'}
            onChange={() => setDelivery('pickup')}
            title="I'll pick it up"
            detail="Free"
            text={`Meet the seller${listing.city ? ` in ${listing.city}` : ''}. Confirm in the app once you have it.`}
          />
        )}
      </fieldset>

      {delivery === 'shipping' && (
        <fieldset className="space-y-4">
          <legend className="mb-3 font-display text-xl font-bold">Where should it go?</legend>
          <Field label="Full name">
            <input className="input" autoComplete="name" value={address.name} onChange={set('name')} placeholder={buyerName} />
          </Field>
          <Field label="Street address">
            <input className="input" autoComplete="address-line1" value={address.line1} onChange={set('line1')} />
          </Field>
          <Field label="Apartment, c/o (optional)">
            <input className="input" autoComplete="address-line2" value={address.line2} onChange={set('line2')} />
          </Field>
          <div className="grid grid-cols-[8rem_1fr] gap-3">
            <Field label="Postcode">
              <input className="input" autoComplete="postal-code" inputMode="numeric" maxLength={4} value={address.postalCode} onChange={set('postalCode')} />
            </Field>
            <Field label="City">
              <input className="input" autoComplete="address-level2" value={address.city} onChange={set('city')} />
            </Field>
          </div>
          <Field label="Mobile (for delivery notices)">
            <input className="input" type="tel" autoComplete="tel" value={address.phone} onChange={set('phone')} />
          </Field>
          <p className="text-[13px] text-slate">The seller only sees your address after you've paid.</p>
        </fieldset>
      )}
    </div>
  );
}

function Option({ checked, onChange, title, detail, text }) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-lg border bg-white p-4 transition-colors ${
        checked ? 'border-ink' : 'border-frost hover:border-slate'
      }`}
    >
      <input type="radio" name="delivery" checked={checked} onChange={onChange} className="mt-1 h-4 w-4 accent-ink" />
      <span className="flex-1">
        <span className="flex justify-between gap-3 font-semibold">
          {title}
          <span className="tabular-nums">{detail}</span>
        </span>
        <span className="text-sm text-slate">{text}</span>
      </span>
    </label>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
