// apps/web/src/components/ImageGallery.js
'use client';
import Image from 'next/image';
import { useState } from 'react';

export default function ImageGallery({ images = [], title }) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return <div className="card grid aspect-square place-items-center text-slate-400">No photos</div>;
  }
  const current = images[active];

  return (
    <div className="space-y-3">
      <div className="card relative aspect-square overflow-hidden bg-slate-100">
        <Image
          src={current.url}
          alt={`${title} – photo ${active + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-contain"
        />
        {images.length > 1 && (
          <>
            <NavButton side="left" onClick={() => setActive((a) => (a - 1 + images.length) % images.length)} />
            <NavButton side="right" onClick={() => setActive((a) => (a + 1) % images.length)} />
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.publicId}
              onClick={() => setActive(i)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                i === active ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label={`Show photo ${i + 1}`}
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
      className={`absolute top-1/2 -translate-y-1/2 ${
        side === 'left' ? 'left-3' : 'right-3'
      } grid h-10 w-10 place-items-center rounded-full bg-white/90 text-xl shadow hover:bg-white`}
    >
      {side === 'left' ? '‹' : '›'}
    </button>
  );
}
