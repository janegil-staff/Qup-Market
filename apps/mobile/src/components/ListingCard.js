// apps/mobile/src/components/ListingCard.js
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { colors, fonts, type } from '@/theme';
import { CONDITION_LABELS, timeAgo } from '@/lib/format';
import PriceTag from './PriceTag';

export default function ListingCard({ listing, width }) {
  const img = listing.images?.[0];
  return (
    <Pressable
      onPress={() => router.push(`/listing/${listing._id}`)}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.8 }]}
      accessibilityRole="link"
      accessibilityLabel={`${listing.title}`}
    >
      <View style={[styles.photo, { height: width * 1.25 }]}>
        {img ? (
          <Image source={img.url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={listing._id} />
        ) : (
          <Text style={[type.small, { alignSelf: 'center' }]}>No photo</Text>
        )}
        <PriceTag ore={listing.priceOre} size="sm" style={styles.tag} />
        {listing.isSeed && (
          <View style={styles.demo}>
            <Text style={styles.demoText}>Demo</Text>
          </View>
        )}
        {listing.status === 'reserved' && (
          <View style={styles.reserved}>
            <Text style={styles.reservedText}>Reserved</Text>
          </View>
        )}
      </View>
      <Text numberOfLines={1} style={styles.title}>{listing.title}</Text>
      <View style={styles.meta}>
        <Text numberOfLines={1} style={[type.small, { flexShrink: 1 }]}>
          {listing.city || CONDITION_LABELS[listing.condition]}
        </Text>
        <Text style={type.small}>{timeAgo(listing.publishedAt)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  photo: { borderRadius: 6, overflow: 'hidden', backgroundColor: colors.mist, justifyContent: 'center' },
  tag: { position: 'absolute', left: 0, bottom: 10 },
  reserved: { position: 'absolute', right: 6, top: 6, backgroundColor: colors.ink, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  demo: { position: 'absolute', left: 6, top: 6, backgroundColor: 'rgba(245,246,244,0.9)', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  demoText: { color: colors.slate, fontFamily: fonts.semibold, fontSize: 10 },
  reservedText: { color: colors.snow, fontFamily: fonts.semibold, fontSize: 11 },
  title: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink, marginTop: 8 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
});
