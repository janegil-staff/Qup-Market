// apps/mobile/src/app/listing/[id].js
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { formatDate, formatPrice, CATEGORY_LABELS, CONDITION_LABELS } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, type } from '@/theme';
import PriceTag from '@/components/PriceTag';
import Stars from '@/components/Stars';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import Notice from '@/components/Notice';
import { buyerFee, useConfig } from '@/lib/fees';
import { openPage } from '@/lib/links';

export default function ListingScreen() {
  const { id } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);
  const config = useConfig();

  useEffect(() => {
    api(`/api/listings/${id}`).then(setData).catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <View style={{ padding: 20, paddingTop: insets.top + 60 }}>
        <Notice title="Not here anymore" text={error} />
      </View>
    );
  }
  if (!data) return <ActivityIndicator color={colors.ink} style={{ marginTop: insets.top + 80 }} />;

  const l = data.listing;
  const seller = l.seller;
  const available = l.status === 'active' && !data.isOwner && !l.isSeed;
  const photoH = width * 1.1;

  const buy = () => {
    if (!user) return router.push('/login');
    router.push(`/checkout/${l._id}`);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ height: photoH, backgroundColor: colors.mist }}>
          <FlatList
            data={l.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(img) => img.publicId}
            onMomentumScrollEnd={(e) => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item, index }) => (
              <Image
                source={item.url}
                style={{ width, height: photoH }}
                contentFit="cover"
                accessibilityLabel={`${l.title}, photo ${index + 1}`}
              />
            )}
          />
          {l.images.length > 1 && (
            <View style={styles.dots}>
              {l.images.map((img, i) => (
                <View key={img.publicId} style={[styles.dot, i === photo && styles.dotActive]} />
              ))}
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={type.small}>{CATEGORY_LABELS[l.category]}</Text>
          <Text style={type.h1}>{l.title}</Text>
          <PriceTag ore={l.priceOre} size="lg" style={{ marginTop: 6, marginLeft: -4 }} />
          <Text style={type.small}>
            {formatPrice(l.priceOre + buyerFee(l.priceOre, config))} with{' '}
            <Text style={{ textDecorationLine: 'underline' }} onPress={() => openPage('/buyer-protection')}>
              buyer protection
            </Text>
            , plus shipping
          </Text>

          <View style={styles.facts}>
            <Fact label="Condition" value={CONDITION_LABELS[l.condition]} />
            <Fact label="Location" value={l.city || 'Not given'} />
            <Fact
              label="Shipping"
              value={l.shipping?.offered ? (l.shipping.priceOre ? formatPrice(l.shipping.priceOre) : 'Free') : 'Not offered'}
            />
            <Fact label="Pickup" value={l.pickup ? 'Possible' : 'Not offered'} />
          </View>

          <Pressable style={styles.seller} onPress={() => router.push(`/user/${seller._id}`)}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{seller.name?.[0]?.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.label, { fontFamily: fonts.semibold }]}>{seller.name}</Text>
              <Stars value={seller.ratingAvg} count={seller.ratingCount} />
              <Text style={type.small}>On Qup Market since {formatDate(seller.createdAt)}</Text>
            </View>
            <Icon name="chevron" size={18} color={colors.slate} />
          </Pressable>

          {l.description ? (
            <View style={{ gap: 6 }}>
              <Text style={type.h2}>From the seller</Text>
              <Text style={[type.body, { color: colors.inkSoft }]}>{l.description}</Text>
            </View>
          ) : null}
          <Text style={type.small}>
            Listed {formatDate(l.publishedAt)}, seen {l.views} {l.views === 1 ? 'time' : 'times'}
          </Text>
          {!data.isOwner && (
            <Text style={[type.small, { textDecorationLine: 'underline' }]} onPress={() => report(l._id, user)}>
              Report this listing
            </Text>
          )}
        </View>
      </ScrollView>

      <View style={[styles.buyBar, { paddingBottom: insets.bottom + 12 }]}>
        {available ? (
          <>
            <Button title={`Buy for ${formatPrice(l.priceOre)}`} onPress={buy} />
            <View style={styles.trust}>
              <Icon name="shield" size={16} color={colors.pine} />
              <Text style={[type.small, { flex: 1 }]}>Your payment is held until you confirm the item arrived.</Text>
            </View>
          </>
        ) : (
          <Text style={[type.body, { textAlign: 'center' }]}>
            {l.isSeed
              ? 'Demo listing – it shows how Qup Market works, but it can’t be bought.'
              : data.isOwner
              ? 'This is your listing.'
              : l.status === 'reserved'
                ? 'Someone is paying for this right now.'
                : 'This item has been sold or taken down.'}
          </Text>
        )}
      </View>
    </View>
  );
}

function report(listingId, user) {
  router.push(user ? `/report-listing/${listingId}` : '/login');
}

function Fact({ label, value }) {
  return (
    <View style={styles.fact}>
      <Text style={type.small}>{label}</Text>
      <Text style={[type.label, { fontFamily: fonts.medium }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(245,246,244,0.6)' },
  dotActive: { backgroundColor: colors.snow, width: 18 },
  body: { padding: 20, gap: 14 },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    borderColor: colors.frost,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.frost,
    gap: 1,
    marginTop: 6,
  },
  fact: { width: '49.8%', backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 10, flexGrow: 1 },
  seller: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.frost,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.snow },
  buyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 8,
    backgroundColor: colors.snow,
    borderTopWidth: 1,
    borderTopColor: colors.frost,
  },
  trust: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
