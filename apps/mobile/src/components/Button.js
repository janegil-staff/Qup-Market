// apps/mobile/src/components/Button.js
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts } from '@/theme';

export default function Button({ title, onPress, variant = 'primary', loading, disabled, style }) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        v.box,
        pressed && { opacity: 0.85 },
        (disabled || loading) && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.text.color} /> : <Text style={[styles.text, v.text]}>{title}</Text>}
    </Pressable>
  );
}

const VARIANTS = {
  primary: { box: { backgroundColor: colors.ink }, text: { color: colors.snow } },
  ghost: { box: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.frost }, text: { color: colors.ink } },
  danger: { box: { backgroundColor: colors.alert }, text: { color: colors.white } },
};

const styles = StyleSheet.create({
  base: { minHeight: 50, borderRadius: 10, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.semibold, fontSize: 16 },
});
