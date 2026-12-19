// apps/mobile/src/components/orders/OrderActions.js
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { CARRIERS } from '@/lib/orders';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';
import Chips from '@/components/Chips';
import Field from '@/components/Field';

// The one thing each side should do next
export default function OrderActions({ order, role, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dispute, setDispute] = useState(null);
  const pickup = order.delivery === 'pickup';

  useEffect(() => {
    if (['disputed', 'refunded', 'completed'].includes(order.status)) {
      api(`/api/orders/${order._id}/dispute`).then(({ dispute: d }) => setDispute(d)).catch(() => {});
    }
  }, [order._id, order.status]);

  const run = async (path, body) => {
    setBusy(true);
    setError('');
    try {
      await api(`/api/orders/${order._id}${path}`, { method: 'POST', body });
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = (title, message, action, actionLabel, destructive) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: actionLabel, style: destructive ? 'destructive' : 'default', onPress: action },
    ]);

  const err = error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null;

  if (dispute) {
    return (
      <Panel title={dispute.status === 'open' ? 'A problem was reported' : 'The reported problem is closed'}>
        <Text style={styles.text}>
          {dispute.status === 'open' ? 'The money is on hold. Talk it through in the case.' : 'See the case for the outcome.'}
        </Text>
        <Button title="Open the case" onPress={() => router.push(`/dispute/${dispute._id}`)} />
      </Panel>
    );
  }

  if (role === 'buyer') {
    if (order.status === 'pending_payment') {
      return (
        <Panel title="Payment not finished">
          <Button title="Finish payment" onPress={() => router.push(`/checkout/${order.listing}`)} />
          <Button title="Cancel order" variant="ghost" loading={busy} onPress={() => run('/cancel')} />
          {err}
        </Panel>
      );
    }
    if (order.status === 'paid') {
      return (
        <Panel title={pickup ? 'Arrange the pickup' : 'Waiting for the seller to ship'}>
          <Text style={styles.text}>
            {pickup
              ? `Agree on a time with ${order.seller?.name}. They'll mark it as handed over, then you confirm.`
              : `${order.seller?.name} has been told to ship it. You'll get a notification with the tracking number.`}
          </Text>
          <Pressable onPress={() => router.push(`/report/${order._id}`)}>
            <Text style={[type.small, { textDecorationLine: 'underline' }]}>Seller hasn't shipped?</Text>
          </Pressable>
        </Panel>
      );
    }
    if (order.status === 'shipped') {
      return (
        <Panel title={pickup ? 'Did you get it?' : 'Has it arrived?'}>
          {!pickup && <Tracking tracking={order.tracking} />}
          <Text style={styles.text}>
            Check the item, then confirm. That releases the money to the seller. If you don't answer, the seller is paid
            automatically on {formatDate(order.autoReleaseAt)}.
          </Text>
          <Button
            title="Received, all OK"
            loading={busy}
            onPress={() => confirm('Item arrived as described?', 'The seller will be paid.', () => run('/confirm'), 'Confirm')}
          />
          <Button title="Report a problem" variant="ghost" onPress={() => router.push(`/report/${order._id}`)} />
          {err}
        </Panel>
      );
    }
  }

  if (role === 'seller') {
    if (order.status === 'paid') return <ShipForm order={order} pickup={pickup} busy={busy} run={run} confirm={confirm} err={err} />;
    if (order.status === 'shipped') {
      return (
        <Panel title="Waiting for the buyer">
          {!pickup && <Tracking tracking={order.tracking} />}
          <Text style={styles.text}>
            You get {formatPrice(order.amounts.sellerPayoutOre)} when the buyer confirms, or automatically on {formatDate(order.autoReleaseAt)}.
          </Text>
        </Panel>
      );
    }
    if (order.status === 'completed') {
      return (
        <Panel title="You've been paid">
          <Text style={styles.text}>
            {formatPrice(order.amounts.sellerPayoutOre)} was sent to your Stripe account. Stripe pays it out to your bank on its normal schedule.
          </Text>
        </Panel>
      );
    }
  }

  if (order.status === 'completed') {
    return (
      <Panel title="All done">
        <Text style={styles.text}>You confirmed the item and the seller has been paid.</Text>
      </Panel>
    );
  }
  return null;
}

function ShipForm({ order, pickup, busy, run, confirm, err }) {
  const [carrier, setCarrier] = useState('posten');
  const [number, setNumber] = useState('');
  const a = order.shippingAddress;

  return (
    <Panel title={pickup ? 'Hand it over' : 'Ship it now'} tone="action">
      {pickup ? (
        <Text style={styles.text}>Meet {order.buyer?.name} and hand over the item, then mark it here.</Text>
      ) : (
        <View style={styles.address}>
          <Text style={[type.label, { fontFamily: fonts.semibold }]}>Send to</Text>
          <Text style={type.body}>{a?.name}</Text>
          <Text style={type.body}>{a?.line1}{a?.line2 ? `, ${a.line2}` : ''}</Text>
          <Text style={type.body}>{a?.postalCode} {a?.city}</Text>
          {a?.phone ? <Text style={type.small}>{a.phone}</Text> : null}
        </View>
      )}
      {!pickup && (
        <>
          <Chips label="Carrier" options={CARRIERS} value={carrier} onChange={setCarrier} />
          <Field placeholder="Tracking number" value={number} onChangeText={setNumber} autoCapitalize="characters" />
        </>
      )}
      <Button
        title={pickup ? 'Mark as handed over' : 'Mark as shipped'}
        loading={busy}
        onPress={() => run('/ship', pickup ? {} : { carrier: CARRIERS[carrier], number: number.trim() })}
      />
      <Button
        title="I can't sell it after all"
        variant="ghost"
        onPress={() =>
          confirm('Cancel the sale?', 'The buyer gets a full refund and the item goes back on sale.', () => run('/seller-cancel', {}), 'Cancel sale', true)
        }
      />
      {err}
    </Panel>
  );
}

function Tracking({ tracking }) {
  if (!tracking?.number) return null;
  const open = () => tracking.url && Linking.openURL(tracking.url);
  return (
    <Pressable onPress={open} disabled={!tracking.url} style={styles.tracking}>
      <Text style={type.small}>{tracking.carrier || 'Tracking'}</Text>
      <Text style={[type.label, { fontFamily: fonts.semibold, textDecorationLine: tracking.url ? 'underline' : 'none' }]} selectable>
        {tracking.number}
      </Text>
    </Pressable>
  );
}

function Panel({ title, children, tone }) {
  return (
    <View style={[styles.panel, tone === 'action' && { backgroundColor: 'rgba(242,194,48,0.25)' }]}>
      <Text style={type.h2}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.mist, borderRadius: 12, padding: 16, gap: 12 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  address: { backgroundColor: colors.white, borderRadius: 8, padding: 12, gap: 2 },
  tracking: { backgroundColor: colors.white, borderRadius: 8, padding: 12, gap: 2 },
});
