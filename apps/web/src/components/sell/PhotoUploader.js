// apps/web/src/components/sell/PhotoUploader.js
'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { api } from '@/lib/api';

const MAX = 8;

/**
 * images: [{ url, publicId, width, height }]
 * onChange(nextImages)
 * onUploadedUnsaved(publicIds) – lets the form clean up photos never saved on a listing
 */
export default function PhotoUploader({ images, onChange, onUploaded }) {
  const input = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');
  const [dragIndex, setDragIndex] = useState(null);

  const upload = async (fileList) => {
    setError('');
    const room = MAX - images.length;
    const files = Array.from(fileList).slice(0, room);
    if (!files.length) {
      setError(`You can add up to ${MAX} photos`);
      return;
    }
    const tooBig = files.find((f) => f.size > 10 * 1024 * 1024);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than 10 MB`);
      return;
    }

    const form = new FormData();
    files.forEach((f) => form.append('images', f));
    setUploading(files.length);
    try {
      const { images: added } = await api('/api/uploads/images', { method: 'POST', body: form });
      onChange([...images, ...added]);
      onUploaded?.(added.map((i) => i.publicId));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(0);
      if (input.current) input.current.value = '';
    }
  };

  const remove = (i) => onChange(images.filter((_, idx) => idx !== i));

  const move = (from, to) => {
    if (from === to || to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div
        className="grid grid-cols-3 gap-3 sm:grid-cols-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (dragIndex === null && e.dataTransfer.files?.length) upload(e.dataTransfer.files);
        }}
      >
        {images.map((img, i) => (
          <div
            key={img.publicId}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragEnd={() => setDragIndex(null)}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (dragIndex !== null) move(dragIndex, i);
              setDragIndex(null);
            }}
            className={`group relative aspect-square cursor-grab overflow-hidden rounded-xl border bg-slate-100 ${
              dragIndex === i ? 'opacity-40' : ''
            }`}
          >
            <Image src={img.url} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-md bg-ink/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                Cover
              </span>
            )}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between opacity-0 transition group-hover:opacity-100">
              <div className="flex gap-1">
                <SmallBtn label="Move left" onClick={() => move(i, i - 1)}>‹</SmallBtn>
                <SmallBtn label="Move right" onClick={() => move(i, i + 1)}>›</SmallBtn>
              </div>
              <SmallBtn label="Remove photo" onClick={() => remove(i)} danger>
                ✕
              </SmallBtn>
            </div>
          </div>
        ))}

        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`u${i}`} className="aspect-square animate-pulse rounded-xl bg-slate-200" />
        ))}

        {images.length + uploading < MAX && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-300 text-sm text-slate-500 transition hover:border-brand-500 hover:text-brand-700"
          >
            <span className="text-center">
              <span className="block text-2xl">＋</span>
              Add photos
            </span>
          </button>
        )}
      </div>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />
      <p className="text-xs text-slate-500">
        Up to {MAX} photos, 10 MB each. Drag to reorder – the first one is the cover. Location data is removed.
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

function SmallBtn({ children, onClick, label, danger }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold shadow ${
        danger ? 'bg-red-600 text-white' : 'bg-white/90 text-ink'
      }`}
    >
      {children}
    </button>
  );
}
