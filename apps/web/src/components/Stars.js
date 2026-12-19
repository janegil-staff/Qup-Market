// apps/web/src/components/Stars.js
export default function Stars({ value = 0, count, size = 'text-sm' }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={`inline-flex items-center gap-1 ${size}`} aria-label={`${value} out of 5`}>
      <span className="tracking-tight text-amber-500">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={i <= rounded ? '' : i - 0.5 === rounded ? 'opacity-60' : 'text-slate-300'}>
            ★
          </span>
        ))}
      </span>
      {count != null && (
        <span className="text-slate-500">
          {count > 0 ? `${value.toFixed(1)} (${count})` : 'No reviews yet'}
        </span>
      )}
    </span>
  );
}
