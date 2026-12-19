// apps/mobile/src/components/orders/StatusBadge.js
import { Text, View } from 'react-native';
import { STATUS, TONES, statusLabel } from '@/lib/orders';
import { fonts } from '@/theme';

export default function StatusBadge({ status, role }) {
  const [bg, fg] = TONES[STATUS[status]?.tone || 'muted'];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2 }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: fg }}>{statusLabel(status, role)}</Text>
    </View>
  );
}
