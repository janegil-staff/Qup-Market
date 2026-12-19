// apps/mobile/src/components/Chips.js
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';

// Single-choice chips (category, condition…)
export default function Chips({ options, value, onChange, label }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {Object.entries(options).map(([v, l]) => {
        const active = value === v;
        return (
          <Pressable
            key={v}
            onPress={() => onChange(v)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.text, active && { color: colors.snow }]}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.frost, backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  active: { backgroundColor: colors.ink, borderColor: colors.ink },
  text: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
});
