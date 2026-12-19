// apps/mobile/src/app/checkout/done.js
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';

// The webhook marks the order paid – poll until it has
export default function CheckoutDoneScreen() {
  const { order: orderId } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let stop = false;
    let tries = 0;
    const poll = async () => {
      try {
        const { order: o } = await api(`/api/orders/${orderId}`);
        if (stop) return;
        setOrder(o);
        if (o.status !== 'pending_payment') return;
      } catch {
        // keep trying
      }
      tries += 1;
      if (tries > 20) return setTimedOut(true);
      setTimeout(poll, 1500);
    };
    poll();
    return () => {
      stop = true;
    };
  }, [orderId]);

  if (!order || (order.status === 'pending_payment' && !timedOut)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
        <Text style={type.h2}>Confirming your payment</Text>
        <Text style={type.small}>This usually takes a few seconds.</Text>
      </View>
    );
  }

  if (order.status === 'pending_payment') {
    return (
      <View style={styles.center}>
        <Text style={type.h2}>Still waiting for the bank</Text>
        <Text style={[type.body, { color: colors.slate, textAlign: 'center' }]}>
          You'll see the order in your purchases once it's confirmed.
        </Text>
        <Button title="Back to browsing" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  if (order.status === 'refunded') {
    return (
      <View style={styles.center}>
        <Text style={type.h2}>Someone else got there first</Text>
        <Text style={[type.body, { color: colors.slate, textAlign: 'center' }]}>
          The item sold to another buyer before your payment finished. You've been refunded in full.
        </Text>
        <Button title="Browse other items" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const pickup = order.delivery === 'pickup';
  const steps = [
    ['Paid', 'Your money is held by Qup Market.', true],
    [pickup ? 'Pick it up' : 'Seller ships it', pickup ? 'Agree on a time with the seller.' : "You'll see the tracking number in your purchases.", false],
    ['Confirm it arrived', 'Then the seller gets paid. Something wrong? Report it instead.', false],
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 24, paddingTop: 32 }}>
      <View style={{ gap: 8 }}>
        <Text style={type.hero}>It's yours.</Text>
        <Text style={[type.body, { color: colors.slate }]}>
          You paid {formatPrice(order.amounts.totalOre)} for “{order.snapshot?.title}”. We're holding the money until you have the item.
        </Text>
      </View>

      <View style={styles.steps}>
        {steps.map(([title, text, done], i) => (
          <View key={title} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[styles.num, done && styles.numDone]}>
              <Text style={[styles.numText, done && { color: colors.snow }]}>{done ? '✓' : i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.label, { fontFamily: fonts.semibold }]}>{title}</Text>
              <Text style={type.small}>{text}</Text>
            </View>
          </View>
        ))}
      </View>

      <Button title="Keep browsing" onPress={() => router.replace('/')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  steps: { gap: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.frost, paddingVertical: 20 },
  num: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.frost, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  numDone: { backgroundColor: colors.pine, borderColor: colors.pine },
  numText: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.slate },
});
