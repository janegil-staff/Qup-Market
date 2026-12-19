// apps/web/src/components/ImageGallery.js
'use client';
import Image from 'next/image';
import { useState } from 'react';

export default function ImageGallery({ images = [], title }) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return <div className="grid aspect-[4/5] place-items-center rounded-lg bg-mist text-slate">No photos</div>;
  }
  const current = images[active];
  const go = (d) => setActive((a) => (a + d + images.length) % images.length);

  return (
    <div className="space-y-3">
      <div
        className="relative aspect-[4/5] max-h-[78vh] w-full overflow-hidden rounded-lg bg-mist"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        }}
      >
        <Image
          src={current.url}
          alt={`${title}, photo ${active + 1} of ${images.length}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-contain"
        />
        {images.length > 1 && (
          <>
            <NavButton side="left" onClick={() => go(-1)} />
            <NavButton side="right" onClick={() => go(1)} />
            <span className="absolute bottom-3 right-3 rounded bg-ink/80 px-2 py-0.5 text-xs font-medium text-snow">
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.publicId}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === active}
              className={`relative h-20 w-16 shrink-0 overflow-hidden rounded transition-opacity ${
                i === active ? 'ring-2 ring-ink ring-offset-2 ring-offset-snow' : 'opacity-60 hover:opacity-100'
              }`}
            >
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NavButton({ side, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous photo' : 'Next photo'}
      className={`absolute top-1/2 -translate-y-1/2 ${side === 'left' ? 'left-3' : 'right-3'} grid h-10 w-10 place-items-center rounded-full bg-snow/90 text-ink hover:bg-snow`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
        <path
          d={side === 'left' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
