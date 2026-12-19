// apps/web/src/components/admin/Tabs.js
export default function Tabs({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="tablist">
      {options.map(([v, label]) => (
        <button
          key={label}
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
            value === v ? 'border-ink bg-ink text-snow' : 'border-frost bg-white text-slate hover:border-ink hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
