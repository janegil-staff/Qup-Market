// apps/web/src/components/PriceTag.js
import { formatPrice } from '@/lib/format';

// The site's signature: a yellow paper price tag with a punched hole
export default function PriceTag({ ore, size = 'md', className = '' }) {
  const sizes = {
    sm: 'pl-5 pr-2.5 py-0.5 text-sm',
    md: 'pl-6 pr-3 py-1 text-base',
    lg: 'pl-8 pr-4 py-1.5 text-3xl',
  };
  const hole = { sm: 'left-2 h-1.5 w-1.5', md: 'left-2.5 h-2 w-2', lg: 'left-3 h-2.5 w-2.5' };
  const position = /\babsolute\b/.test(className) ? '' : 'relative';

  return (
    <span
      className={`${position} inline-flex items-center rounded-r-md rounded-l-sm bg-tag font-display font-bold tabular-nums text-ink [clip-path:polygon(10px_0,100%_0,100%_100%,10px_100%,0_50%)] ${sizes[size]} ${className}`}
    >
      <span aria-hidden className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-snow ${hole[size]}`} />
      {formatPrice(ore)}
    </span>
  );
}
