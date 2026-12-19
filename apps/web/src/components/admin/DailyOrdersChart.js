// apps/web/src/components/admin/DailyOrdersChart.js
'use client';
import { useState } from 'react';
import { formatPrice } from '@/lib/format';

// Paid orders per day, last 30 days. One series: no legend, hover tooltip, table for screen readers.
export default function DailyOrdersChart({ days }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...days.map((d) => d.orders));
  const label = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const h = 160;

  return (
    <figure className="space-y-3">
      <figcaption className="flex items-baseline justify-between">
        <span className="font-display text-lg font-bold">Paid orders per day</span>
        <span className="text-[13px] text-slate">Last 30 days</span>
      </figcaption>

      <div className="relative" aria-hidden="true">
        {/* y-axis max + baseline */}
        <div className="absolute -top-1 left-0 text-[11px] text-slate">{max}</div>
        <div className="absolute inset-x-0 top-2 border-t border-dashed border-frost" />
        <div className="flex items-end gap-[2px] pl-6" style={{ height: h }} onMouseLeave={() => setHover(null)}>
          {days.map((d, i) => (
            <div
              key={d.date}
              className="group relative flex h-full flex-1 items-end"
              onMouseEnter={() => setHover(i)}
            >
              <div
                className={`w-full rounded-t-[4px] transition-colors ${hover === i ? 'bg-ink' : 'bg-pine'}`}
                style={{ height: d.orders ? `${Math.max(3, (d.orders / max) * (h - 12))}px` : '1px', opacity: d.orders ? 1 : 0.25 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 border-t border-frost pl-6 pt-1.5 text-[11px] text-slate">
          <div className="flex justify-between">
            <span>{label(days[0].date)}</span>
            <span>{label(days[14].date)}</span>
            <span>{label(days[29].date)}</span>
          </div>
        </div>
        {hover !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-frost bg-white px-3 py-2 text-[13px] shadow-sm"
            style={{ left: `calc(1.5rem + (100% - 1.5rem) * ${(hover + 0.5) / days.length})` }}
          >
            <p className="font-semibold">{label(days[hover].date)}</p>
            <p>
              {days[hover].orders} {days[hover].orders === 1 ? 'order' : 'orders'}, {formatPrice(days[hover].volumeOre)}
            </p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Paid orders per day, last 30 days</caption>
        <thead><tr><th>Date</th><th>Orders</th><th>Volume</th></tr></thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}><td>{d.date}</td><td>{d.orders}</td><td>{formatPrice(d.volumeOre)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
