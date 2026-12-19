// apps/web/src/components/orders/ReportProblem.js
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { DISPUTE_REASONS } from '@/lib/orders';
import PhotoUploader from '@/components/sell/PhotoUploader';

export default function ReportProblem({ order, onClose }) {
  const router = useRouter();
  const notShipped = order.status === 'paid';
  const [reason, setReason] = useState(notShipped ? 'not_received' : '');
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!reason) return setError('Choose what went wrong');
    if (text.trim().length < 10) return setError('Describe the problem in a sentence or two');
    setBusy(true);
    setError('');
    try {
      const { dispute } = await api(`/api/orders/${order._id}/dispute`, {
        method: 'POST',
        body: { reason, text, images },
      });
      router.push(`/disputes/${dispute._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const reasons = notShipped ? { not_received: DISPUTE_REASONS.not_received } : DISPUTE_REASONS;

  return (
    <form onSubmit={submit} className="space-y-5 rounded-lg border border-alert/30 bg-white p-5">
      <div>
        <h3 className="text-lg font-bold">Report a problem</h3>
        <p className="text-sm text-slate">
          The money stays on hold while we look into it. The seller can reply, and you can withdraw the report if
          you sort it out together.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">What went wrong?</legend>
        {Object.entries(reasons).map(([v, l]) => (
          <label key={v} className="flex items-center gap-3 text-sm">
            <input type="radio" name="reason" value={v} checked={reason === v} onChange={() => setReason(v)} className="h-4 w-4 accent-ink" />
            {l}
          </label>
        ))}
      </fieldset>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">What happened?</span>
        <textarea className="input min-h-28" value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} />
      </label>

      {!notShipped && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Photos (helps a lot)</p>
          <PhotoUploader images={images} onChange={setImages} />
        </div>
      )}

      {error && <p className="text-sm text-alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="btn bg-alert text-white hover:bg-alert/90" disabled={busy}>
          {busy ? 'Reporting…' : 'Report problem'}
        </button>
        <button type="button" className="btn-ghost" onClick={onClose}>Never mind</button>
      </div>
    </form>
  );
}
