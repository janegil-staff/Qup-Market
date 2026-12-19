// apps/mobile/src/components/Notice.js
import { StyleSheet, Text, View } from 'react-native';
import { colors, type } from '@/theme';

export default function Notice({ title, text, children }) {
  return (
    <View style={styles.box}>
      <Text style={[type.h2, { textAlign: 'center' }]}>{title}</Text>
      {text && <Text style={[type.body, { color: colors.slate, textAlign: 'center' }]}>{text}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.frost,
    borderRadius: 12,
    padding: 28,
    gap: 8,
    alignItems: 'center',
  },
});
