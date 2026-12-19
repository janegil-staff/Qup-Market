// apps/web/src/components/ReportListing.js
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const REASONS = {
  prohibited: 'It’s not allowed on Qup Market',
  scam: 'It looks like a scam',
  counterfeit: 'It’s fake or counterfeit',
  wrong_category: 'Wrong category or misleading',
  offensive: 'Offensive photos or text',
  other: 'Something else',
};

export default function ReportListing({ listingId, sellerId }) {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [state, setState] = useState('idle'); // idle | busy | done
  const [error, setError] = useState('');

  if (user && (user.id || user._id) === sellerId) return null;

  if (state === 'done') {
    return <p className="text-[13px] text-slate">Thanks. We'll look at this listing.</p>;
  }

  if (!open) {
    return (
      <button
        className="text-[13px] text-slate underline underline-offset-4 hover:text-ink"
        onClick={() => (user ? setOpen(true) : router.push(`/login?next=/listings/${listingId}`))}
      >
        Report this listing
      </button>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!reason) return setError('Choose a reason');
    setState('busy');
    setError('');
    try {
      await api(`/api/listings/${listingId}/report`, { method: 'POST', body: { reason, text } });
      setState('done');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-frost bg-white p-4">
      <p className="font-semibold">What's wrong with this listing?</p>
      <div className="space-y-1.5">
        {Object.entries(REASONS).map(([v, l]) => (
          <label key={v} className="flex items-center gap-2.5 text-sm">
            <input type="radio" name="reason" value={v} checked={reason === v} onChange={() => setReason(v)} className="h-4 w-4 accent-ink" />
            {l}
          </label>
        ))}
      </div>
      <textarea className="input min-h-20 text-sm" placeholder="Anything we should know? (optional)" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
      {error && <p className="text-sm text-alert">{error}</p>}
      <div className="flex gap-3">
        <button className="btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send report'}</button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
