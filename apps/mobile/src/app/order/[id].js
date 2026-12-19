// apps/mobile/src/app/order/[id].js
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import Notice from '@/components/Notice';
import StatusBadge from '@/components/orders/StatusBadge';
import Timeline from '@/components/orders/Timeline';
import OrderActions from '@/components/orders/OrderActions';
import ReviewBox from '@/components/orders/ReviewBox';

export default function OrderScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      api(`/api/orders/${id}`)
        .then(({ order: o }) => setOrder(o))
        .catch((err) => setError(err.message))
        .finally(() => setRefreshing(false)),
    [id]
  );
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (error) return <View style={{ padding: 16 }}><Notice title="Order not found" text={error} /></View>;
  if (!order) return <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  const role = order.role;
  const other = role === 'seller' ? order.buyer : order.seller;
  const a = order.amounts;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.ink} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Pressable onPress={() => router.push(`/listing/${order.listing}`)}>
          <Image source={order.snapshot?.imageUrl} style={styles.thumb} contentFit="cover" />
        </Pressable>
        <View style={{ flex: 1, gap: 6 }}>
          <StatusBadge status={order.status} role={role} />
          <Text style={[type.h1, { fontSize: 22, lineHeight: 26 }]}>{order.snapshot?.title}</Text>
          <Text style={type.small} onPress={() => router.push(`/user/${other?._id}`)}>
            {role === 'seller' ? 'Buyer' : 'Seller'}: <Text style={{ color: colors.ink, fontFamily: fonts.medium }}>{other?.name}</Text>
          </Text>
          <Text style={type.small}>Ordered {formatDate(order.createdAt)}</Text>
        </View>
      </View>

      {['paid', 'shipped', 'completed', 'disputed'].includes(order.status) && <Timeline order={order} />}

      <OrderActions order={order} role={role} onChange={load} />

      <View style={styles.money}>
        <Text style={type.h2}>Money</Text>
        <Line label="Item" value={formatPrice(a.itemOre)} />
        <Line label={order.delivery === 'pickup' ? 'Pickup' : 'Shipping'} value={a.shippingOre ? formatPrice(a.shippingOre) : 'Free'} />
        {role === 'seller' ? (
          <>
            {a.sellerFeeOre > 0 && <Line label="Qup Market fee" value={`− ${formatPrice(a.sellerFeeOre)}`} />}
            <Line label="You get" value={formatPrice(a.sellerPayoutOre)} strong />
          </>
        ) : (
          <>
            {a.buyerFeeOre > 0 && <Line label="Buyer protection" value={formatPrice(a.buyerFeeOre)} />}
            <Line label="You paid" value={formatPrice(a.totalOre)} strong />
          </>
        )}
      </View>

      {order.status === 'completed' && <ReviewBox orderId={order._id} otherName={other?.name} />}
    </ScrollView>
  );
}

function Line({ label, value, strong }) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between' }, strong && { borderTopWidth: 1, borderColor: colors.frost, paddingTop: 8 }]}>
      <Text style={[type.body, { color: strong ? colors.ink : colors.slate, fontFamily: strong ? fonts.semibold : fonts.body }]}>{label}</Text>
      <Text style={[type.body, strong && { fontFamily: fonts.semibold }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 84, height: 104, borderRadius: 6, backgroundColor: colors.mist },
  money: { gap: 8, borderTopWidth: 1, borderColor: colors.frost, paddingTop: 20 },
});
