// apps/mobile/src/app/(tabs)/index.js
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { CATEGORY_LABELS } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import ListingCard from '@/components/ListingCard';
import Notice from '@/components/Notice';
import Icon from '@/components/Icon';

const GAP = 14;
const PAD = 16;
const SORTS = [
  ['newest', 'Newest'],
  ['price-asc', 'Cheapest'],
  ['price-desc', 'Priciest'],
];

export default function BrowseScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = (width - PAD * 2 - GAP) / 2;

  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [sort, setSort] = useState('newest');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const req = useRef(0);

  const load = useCallback(
    async (nextPage = 1, mode = 'replace') => {
      const id = ++req.current;
      const params = new URLSearchParams({ page: String(nextPage), limit: '20', sort });
      if (query) params.set('q', query);
      if (category) params.set('category', category);
      try {
        setError('');
        const data = await api(`/api/listings?${params}`);
        if (id !== req.current) return; // a newer search started
        setItems((prev) => (mode === 'append' ? [...prev, ...data.items] : data.items));
        setPage(data.page);
        setPages(data.pages);
        setTotal(data.total);
      } catch (err) {
        if (id === req.current) setError(err.message);
      } finally {
        if (id === req.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [query, category, sort]
  );

  useEffect(() => {
    setLoading(true);
    load(1);
  }, [load]);

  const browsing = Boolean(query || category);

  const header = (
    <View style={{ gap: 16, paddingBottom: 18 }}>
      {!browsing && (
        <View style={{ gap: 6 }}>
          <Text style={type.hero}>Second‑hand,{'\n'}without the gamble.</Text>
          <Text style={[type.body, { color: colors.slate }]}>
            We hold your payment until the item is in your hands.
          </Text>
        </View>
      )}

      <View style={styles.search}>
        <Icon name="search" size={20} color={colors.slate} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => setQuery(q.trim())}
          placeholder="Sofa, bike, PlayStation…"
          placeholderTextColor="#8A93A0"
          returnKeyType="search"
          style={styles.searchInput}
          accessibilityLabel="Search for items"
        />
        {q ? (
          <Pressable
            onPress={() => {
              setQ('');
              setQuery('');
            }}
            hitSlop={10}
            accessibilityLabel="Clear search"
          >
            <Icon name="close" size={18} color={colors.slate} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 20 }} style={styles.tabs}>
        {[[null, 'Everything'], ...Object.entries(CATEGORY_LABELS)].map(([v, label]) => {
          const active = category === v;
          return (
            <Pressable key={label} onPress={() => setCategory(v)} style={styles.tab} accessibilityState={{ selected: active }}>
              <Text style={[styles.tabText, active && styles.tabActive]}>{label}</Text>
              {active && <View style={styles.tabBar} />}
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.sortRow}>
        <Text style={type.small}>
          {loading ? ' ' : query ? `${total} results for “${query}”` : `${total} items for sale`}
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {SORTS.map(([v, l]) => (
            <Pressable key={v} onPress={() => setSort(v)} hitSlop={6}>
              <Text style={[type.small, sort === v && { color: colors.ink, fontFamily: fonts.semibold }]}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <FlatList
      data={loading ? [] : items}
      keyExtractor={(l) => l._id}
      numColumns={2}
      columnWrapperStyle={{ gap: GAP }}
      contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: insets.top + 16, paddingBottom: 40, gap: 26 }}
      ListHeaderComponent={header}
      renderItem={({ item }) => <ListingCard listing={item} width={cardW} />}
      keyboardShouldPersistTaps="handled"
      onEndReachedThreshold={0.6}
      onEndReached={() => {
        if (!loading && page < pages) load(page + 1, 'append');
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.ink}
          onRefresh={() => {
            setRefreshing(true);
            load(1);
          }}
        />
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />
        ) : error ? (
          <Notice title="The market can't be reached" text={error} />
        ) : (
          <Notice
            title={browsing ? 'No items match' : 'No items for sale yet'}
            text={browsing ? 'Try another word or category.' : 'Be the first to sell something.'}
          />
        )
      }
      ListFooterComponent={page < pages && !loading ? <ActivityIndicator color={colors.slate} /> : null}
    />
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(19,35,58,0.15)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.ink, height: '100%' },
  tabs: { borderBottomWidth: 1, borderBottomColor: colors.frost, flexGrow: 0 },
  tab: { paddingBottom: 10, paddingTop: 2 },
  tabText: { fontFamily: fonts.body, fontSize: 15, color: colors.slate },
  tabActive: { fontFamily: fonts.semibold, color: colors.ink },
  tabBar: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, backgroundColor: colors.tag, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
