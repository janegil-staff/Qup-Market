// apps/mobile/src/components/sell/SellerStatusCard.js
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { openOnboarding, openPayoutDashboard } from './useSellerStatus';

export default function SellerStatusCard({ status, loading, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (loading && !status) return <View style={[styles.box, { height: 90, backgroundColor: colors.mist }]} />;

  const run = async (fn) => {
    setError('');
    setBusy(true);
    try {
      await fn();
      await onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (status?.canSell) {
    return (
      <Pressable style={[styles.box, styles.ok]} onPress={() => run(openPayoutDashboard)} disabled={busy}>
        <Icon name="shield" size={20} color={colors.pine} />
        <Text style={[type.label, { flex: 1, color: colors.pine }]}>Payouts are set up</Text>
        <Text style={[type.small, { color: colors.pine, fontFamily: fonts.semibold }]}>Manage</Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.box, styles.todo]}>
      <Text style={type.h2}>Set up payouts to start selling</Text>
      <Text style={[type.body, { color: colors.inkSoft }]}>
        {status?.connected
          ? 'Stripe needs a few more details before you can get paid.'
          : 'We use Stripe to pay you. It takes about 3 minutes: your name, date of birth and bank account.'}{' '}
        You can write your listing now and publish it when you're done.
      </Text>
      <Button
        title={status?.connected ? 'Continue with Stripe' : 'Set up payouts with Stripe'}
        onPress={() => run(openOnboarding)}
        loading={busy}
      />
      {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, padding: 16, gap: 10 },
  ok: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(31,92,74,0.10)' },
  todo: { backgroundColor: 'rgba(242,194,48,0.22)' },
});
