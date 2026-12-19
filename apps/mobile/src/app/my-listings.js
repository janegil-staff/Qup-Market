// apps/mobile/src/app/my-listings.js
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { api } from '@/lib/api';
import { formatPrice, timeAgo } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import Notice from '@/components/Notice';
import Button from '@/components/Button';

const STATUS = {
  draft: ['Draft', colors.mist, colors.slate],
  active: ['For sale', 'rgba(31,92,74,0.12)', colors.pine],
  reserved: ['Reserved', colors.tag, colors.ink],
  sold: ['Sold', 'rgba(19,35,58,0.08)', colors.ink],
};

export default function MyListingsScreen() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/api/listings/mine')
      .then(({ items: list }) => setItems(list))
      .catch((err) => setError(err.message));
  }, []);

  useFocusEffect(load);

  const act = async (l, path, method = 'POST') => {
    try {
      await api(`/api/listings/${l._id}${path}`, { method });
      load();
    } catch (err) {
      Alert.alert('That didn’t work', err.message);
    }
  };

  const options = (l) => {
    const buttons = [];
    if (['draft', 'active'].includes(l.status)) buttons.push({ text: 'Edit', onPress: () => router.push(`/edit/${l._id}`) });
    if (l.status === 'draft') buttons.push({ text: 'Publish', onPress: () => act(l, '/publish') });
    if (l.status === 'active') buttons.push({ text: 'Unpublish', onPress: () => act(l, '/unpublish') });
    if (l.status !== 'reserved') {
      buttons.push({
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete listing?', `"${l.title}" will be removed.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => act(l, '', 'DELETE') },
          ]),
      });
    }
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(l.title, undefined, buttons);
  };

  if (error) return <View style={{ padding: 16 }}><Notice title="Couldn't load your listings" text={error} /></View>;
  if (!items) return <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  return (
    <FlatList
      data={items}
      keyExtractor={(l) => l._id}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.frost }} />}
      ListEmptyComponent={
        <Notice title="Nothing listed yet" text="Items you put up for sale show up here.">
          <Button title="Sell an item" onPress={() => router.push('/sell')} style={{ marginTop: 8 }} />
        </Notice>
      }
      renderItem={({ item: l }) => {
        const [label, bg, fg] = STATUS[l.status] || [l.status, colors.mist, colors.slate];
        return (
          <Pressable
            onPress={() => (l.status === 'draft' ? router.push(`/edit/${l._id}`) : router.push(`/listing/${l._id}`))}
            onLongPress={() => options(l)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <Image source={l.images?.[0]?.url} style={styles.thumb} contentFit="cover" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={[type.label, { fontFamily: fonts.medium }]}>{l.title}</Text>
              <Text style={type.small}>
                {formatPrice(l.priceOre)}, updated {timeAgo(l.updatedAt)}
                {l.status === 'active' ? `, ${l.views} views` : ''}
              </Text>
              <View style={[styles.badge, { backgroundColor: bg }]}>
                <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
              </View>
            </View>
            <Pressable onPress={() => options(l)} hitSlop={12} accessibilityLabel={`Options for ${l.title}`}>
              <Text style={{ fontSize: 22, color: colors.slate }}>⋯</Text>
            </Pressable>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  thumb: { width: 60, height: 74, borderRadius: 6, backgroundColor: colors.mist },
  badge: { alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginTop: 2 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 11 },
});
