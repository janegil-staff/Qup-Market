// apps/web/src/components/orders/ReviewBox.js
'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import Stars from '@/components/Stars';

export default function ReviewBox({ orderId, otherName }) {
  const [state, setState] = useState(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api(`/api/orders/${orderId}/review`).then(setState).catch(() => setState(null));
  useEffect(() => {
    load();
  }, [orderId]);

  if (!state) return null;
  const { canReview, myReview, theirReview, theyHaveReviewed, closesAt } = state;
  if (!canReview && !myReview && !theirReview) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError('Choose 1 to 5 stars');
    setBusy(true);
    setError('');
    try {
      await api(`/api/orders/${orderId}/review`, { method: 'POST', body: { rating, text } });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async () => {
    if (!reply.trim()) return;
    setBusy(true);
    try {
      await api(`/api/reviews/${theirReview._id}/reply`, { method: 'POST', body: { text: reply } });
      setReply('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5 border-t border-frost pt-8">
      <h2 className="text-xl font-bold">Reviews</h2>

      {canReview && (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-slate">
            How was it dealing with {otherName}? {otherName} won't see your review until they've written theirs, or
            until {formatDate(closesAt)}.
          </p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                className={`text-3xl leading-none transition-colors ${(hover || rating) >= n ? 'text-tag-deep' : 'text-frost'}`}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            className="input min-h-24"
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Optional: what went well, what could be better"
          />
          {error && <p className="text-sm text-alert">{error}</p>}
          <button className="btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button>
        </form>
      )}

      {myReview && (
        <div className="space-y-1">
          <p className="text-sm font-semibold">Your review</p>
          <Stars value={myReview.rating} />
          {myReview.text && <p className="text-ink-soft">{myReview.text}</p>}
          {!myReview.visible && (
            <p className="text-[13px] text-slate">
              {theyHaveReviewed ? 'Both reviews are being published.' : `Shown once ${otherName} has reviewed you.`}
            </p>
          )}
        </div>
      )}

      {theirReview && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{otherName}'s review of you</p>
          <Stars value={theirReview.rating} />
          {theirReview.text && <p className="text-ink-soft">{theirReview.text}</p>}
          {theirReview.reply?.text ? (
            <p className="ml-4 border-l-2 border-tag pl-4 text-sm">
              <span className="font-semibold">Your reply:</span> {theirReview.reply.text}
            </p>
          ) : (
            <div className="flex gap-2">
              <input className="input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply publicly (once)" maxLength={1000} />
              <button type="button" className="btn-ghost" onClick={sendReply} disabled={busy}>Reply</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
