// apps/web/src/components/Stars.js
export default function Stars({ value = 0, count, size = 'text-sm' }) {
  const full = Math.round(value);
  return (
    <span className={`inline-flex items-center gap-1.5 ${size}`}>
      <span aria-hidden className="tracking-[-0.05em] text-tag-deep">
        {'★'.repeat(full)}
        <span className="text-frost">{'★'.repeat(5 - full)}</span>
      </span>
      <span className="sr-only">{value.toFixed(1)} out of 5</span>
      {count != null && (
        <span className="text-slate">{count > 0 ? `${value.toFixed(1)} from ${count}` : 'No reviews yet'}</span>
      )}
    </span>
  );
}
