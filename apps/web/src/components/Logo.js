// apps/web/src/components/Logo.js
export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <path d="M3 13 10 4h13v18H10z" fill="#F2C230" />
        <circle cx="10.5" cy="13" r="2" fill="#F5F6F4" />
      </svg>
      qup market
    </span>
  );
}
