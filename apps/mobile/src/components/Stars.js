// apps/mobile/src/components/Stars.js
import { Text } from 'react-native';
import { colors, type } from '@/theme';

export default function Stars({ value = 0, count, style }) {
  const full = Math.round(value);
  return (
    <Text style={[type.small, style]}>
      <Text style={{ color: colors.tagDeep }}>{'★'.repeat(full)}</Text>
      <Text style={{ color: colors.frost }}>{'★'.repeat(5 - full)}</Text>
      {count != null && (count > 0 ? `  ${value.toFixed(1)} from ${count}` : '  No reviews yet')}
    </Text>
  );
}
