// apps/mobile/src/components/orders/Timeline.js
import { Text, View } from 'react-native';
import { formatDate } from '@/lib/format';
import { colors, fonts, type } from '@/theme';

export default function Timeline({ order }) {
  const steps = [
    ['Paid', order.paidAt],
    [order.delivery === 'pickup' ? 'Handed over' : 'Shipped', order.shippedAt],
    [order.status === 'refunded' ? 'Refunded' : 'Completed', order.completedAt],
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {steps.map(([label, at]) => (
        <View key={label} style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 5, borderRadius: 3, backgroundColor: at ? colors.pine : colors.frost }} />
          <Text style={[type.label, { fontFamily: fonts.semibold, color: at ? colors.ink : colors.slate }]}>{label}</Text>
          <Text style={type.small}>{at ? formatDate(at) : '—'}</Text>
        </View>
      ))}
    </View>
  );
}
