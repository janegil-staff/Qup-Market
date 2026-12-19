// apps/mobile/src/app/(tabs)/orders.js
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';
import Notice from '@/components/Notice';
import StatusBadge from '@/components/orders/StatusBadge';

export default function OrdersTab() {
  const insets = useSafeAreaInsets();
  const { user, loading } = useAuth();
  const [role, setRole] = useState('buyer');
  const [items, setItems] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setError('');
      const [{ items: list }, earn] = await Promise.all([
        api(`/api/orders?role=${role}`),
        role === 'seller' ? api('/api/orders/earnings').catch(() => null) : Promise.resolve(null),
      ]);
      setItems(list.filter((o) => role === 'buyer' || !['expired', 'canceled'].includes(o.status)));
      setEarnings(earn);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [role, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return null;
  if (!user) {
    return (
      <View style={{ padding: 20, paddingTop: insets.top + 24, gap: 12 }}>
        <Text style={type.h1}>Orders</Text>
        <Text style={[type.body, { color: colors.slate }]}>Log in to see what you've bought and sold.</Text>
        <Button title="Log in" onPress={() => router.push('/login')} />
      </View>
    );
  }

  const needsYou = (o) => (role === 'seller' ? o.status === 'paid' : o.status === 'shipped');

  return (
    <FlatList
      data={items || []}
      keyExtractor={(o) => o._id}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.ink} onRefresh={() => { setRefreshing(true); load(); }} />}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 8 }}>
          <Text style={type.h1}>{role === 'seller' ? 'My sales' : 'My purchases'}</Text>
          <View style={styles.tabs}>
            {[['buyer', 'Purchases'], ['seller', 'Sales']].map(([r, label]) => (
              <Pressable
                key={r}
                onPress={() => {
                  setItems(null);
                  setRole(r);
                }}
                style={styles.tab}
                accessibilityState={{ selected: role === r }}
              >
                <Text style={[styles.tabText, role === r && { color: colors.ink, fontFamily: fonts.semibold }]}>{label}</Text>
                {role === r && <View style={styles.tabBar} />}
              </Pressable>
            ))}
          </View>
          {role === 'seller' && earnings && (
            <View style={styles.stats}>
              <Stat label="On hold for you" value={formatPrice(earnings.summary.onHoldOre)} />
              <Stat label="Paid to you" value={formatPrice(earnings.summary.releasedOre)} />
            </View>
          )}
        </View>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.frost }} />}
      ListEmptyComponent={
        !items ? (
          <ActivityIndicator color={colors.ink} style={{ marginTop: 30 }} />
        ) : error ? (
          <Notice title="Couldn't load orders" text={error} />
        ) : (
          <Notice
            title={role === 'seller' ? 'No sales yet' : 'No purchases yet'}
            text={role === 'seller' ? 'When someone buys your item, it shows up here.' : 'Things you buy show up here.'}
          />
        )
      }
      renderItem={({ item: o }) => {
        const other = role === 'seller' ? o.buyer : o.seller;
        return (
          <Pressable onPress={() => router.push(`/order/${o._id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <Image source={o.snapshot?.imageUrl} style={styles.thumb} contentFit="cover" />
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={[type.label, { fontFamily: fonts.medium }]}>{o.snapshot?.title}</Text>
              <Text style={type.small}>
                {role === 'seller' ? `Bought by ${other?.name}` : `From ${other?.name}`}, {formatDate(o.createdAt)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {needsYou(o) && <View style={styles.dot} />}
                <StatusBadge status={o.status} role={role} />
              </View>
            </View>
            <Text style={styles.price}>{formatPrice(role === 'seller' ? o.amounts.sellerPayoutOre : o.amounts.totalOre)}</Text>
          </Pressable>
        );
      }}
    />
  );
}

function Stat({ label, value }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.white, padding: 14 }}>
      <Text style={type.small}>{label}</Text>
      <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 22, borderBottomWidth: 1, borderBottomColor: colors.frost },
  tab: { paddingBottom: 10 },
  tabText: { fontFamily: fonts.body, fontSize: 15, color: colors.slate },
  tabBar: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, backgroundColor: colors.tag },
  stats: { flexDirection: 'row', gap: 1, backgroundColor: colors.frost, borderWidth: 1, borderColor: colors.frost, borderRadius: 10, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  thumb: { width: 56, height: 70, borderRadius: 6, backgroundColor: colors.mist },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.alert },
  price: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.ink },
});
