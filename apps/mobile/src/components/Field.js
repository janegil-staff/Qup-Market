// apps/mobile/src/components/Field.js
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts, type } from '@/theme';

export default function Field({ label, hint, style, inputStyle, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && (
        <View style={styles.row}>
          <Text style={type.label}>{label}</Text>
          {hint && <Text style={type.small}>{hint}</Text>}
        </View>
      )}
      <TextInput
        placeholderTextColor="#8A93A0"
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.input, focused && { borderColor: colors.ink }, props.multiline && styles.multi, inputStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.frost,
    backgroundColor: colors.white,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
  },
  multi: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
});
