// apps/mobile/src/components/checkout/OrderSummary.js
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { formatPrice, CONDITION_LABELS } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import { buyerFee, useConfig } from '@/lib/fees';
import { openPage } from '@/lib/links';

export default function OrderSummary({ listing, delivery }) {
  const shippingOre = delivery === 'shipping' ? listing.shipping?.priceOre || 0 : 0;
  const config = useConfig();
  const protectionOre = buyerFee(listing.priceOre, config);
  const total = listing.priceOre + shippingOre + protectionOre;

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Image source={listing.images?.[0]?.url} style={styles.thumb} contentFit="cover" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.label, { fontFamily: fonts.medium }]} numberOfLines={2}>{listing.title}</Text>
          <Text style={type.small}>{CONDITION_LABELS[listing.condition]}</Text>
          <Text style={type.small}>Sold by {listing.seller?.name}</Text>
        </View>
      </View>
      <View style={styles.lines}>
        <Line label="Item" value={formatPrice(listing.priceOre)} />
        <Line label={delivery === 'pickup' ? 'Pickup' : 'Shipping'} value={shippingOre ? formatPrice(shippingOre) : 'Free'} />
        <Line label="Buyer protection" value={formatPrice(protectionOre)} onPress={() => openPage('/buyer-protection')} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={[type.label, { fontFamily: fonts.semibold }]}>Total</Text>
        <Text style={styles.total}>{formatPrice(total)}</Text>
      </View>
    </View>
  );
}

function Line({ label, value, onPress }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={[type.body, { color: colors.slate }, onPress && { textDecorationLine: 'underline' }]} onPress={onPress}>
        {label}
      </Text>
      <Text style={type.body}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 64, height: 80, borderRadius: 6, backgroundColor: colors.mist },
  lines: { gap: 6, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.frost, paddingVertical: 12 },
  total: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
});
