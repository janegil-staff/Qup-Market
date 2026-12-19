// apps/mobile/src/components/orders/ReviewBox.js
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';
import Field from '@/components/Field';
import Stars from '@/components/Stars';

export default function ReviewBox({ orderId, otherName }) {
  const [state, setState] = useState(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => api(`/api/orders/${orderId}/review`).then(setState).catch(() => setState(null)), [orderId]);
  useEffect(() => {
    load();
  }, [load]);

  if (!state) return null;
  const { canReview, myReview, theirReview, theyHaveReviewed, closesAt } = state;
  if (!canReview && !myReview && !theirReview) return null;

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 14, borderTopWidth: 1, borderColor: colors.frost, paddingTop: 20 }}>
      <Text style={type.h2}>Reviews</Text>

      {canReview && (
        <View style={{ gap: 10 }}>
          <Text style={type.small}>
            How was it dealing with {otherName}? They won't see your review until they've written theirs, or until {formatDate(closesAt)}.
          </Text>
          <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="radiogroup" accessibilityLabel="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} onPress={() => setRating(n)} hitSlop={4} accessibilityRole="radio" accessibilityState={{ checked: rating === n }} accessibilityLabel={`${n} stars`}>
                <Text style={{ fontSize: 36, color: rating >= n ? colors.tagDeep : colors.frost }}>★</Text>
              </Pressable>
            ))}
          </View>
          <Field value={text} onChangeText={setText} multiline maxLength={1000} placeholder="Optional: what went well, what could be better" />
          {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
          <Button
            title="Post review"
            loading={busy}
            onPress={() => (rating ? run(() => api(`/api/orders/${orderId}/review`, { method: 'POST', body: { rating, text } })) : setError('Choose 1 to 5 stars.'))}
          />
        </View>
      )}

      {myReview && (
        <View style={{ gap: 4 }}>
          <Text style={[type.label, { fontFamily: fonts.semibold }]}>Your review</Text>
          <Stars value={myReview.rating} />
          {myReview.text ? <Text style={type.body}>{myReview.text}</Text> : null}
          {!myReview.visible && (
            <Text style={type.small}>{theyHaveReviewed ? 'Both reviews are being published.' : `Shown once ${otherName} has reviewed you.`}</Text>
          )}
        </View>
      )}

      {theirReview && (
        <View style={{ gap: 6 }}>
          <Text style={[type.label, { fontFamily: fonts.semibold }]}>{otherName}'s review of you</Text>
          <Stars value={theirReview.rating} />
          {theirReview.text ? <Text style={type.body}>{theirReview.text}</Text> : null}
          {theirReview.reply?.text ? (
            <Text style={[type.small, { color: colors.inkSoft }]}>Your reply: {theirReview.reply.text}</Text>
          ) : (
            <View style={{ gap: 8 }}>
              <Field value={reply} onChangeText={setReply} placeholder="Reply publicly (once)" maxLength={1000} />
              <Button
                title="Reply"
                variant="ghost"
                loading={busy}
                onPress={() => reply.trim() && run(() => api(`/api/reviews/${theirReview._id}/reply`, { method: 'POST', body: { text: reply } }))}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
