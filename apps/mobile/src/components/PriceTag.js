// apps/mobile/src/components/PriceTag.js
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '@/theme';
import { formatPrice } from '@/lib/format';

const SIZES = {
  sm: { h: 26, font: 13, notch: 9, padL: 16, padR: 9, hole: 5 },
  md: { h: 32, font: 16, notch: 11, padL: 20, padR: 11, hole: 6 },
  lg: { h: 48, font: 26, notch: 16, padL: 28, padR: 16, hole: 8 },
};

// The signature yellow price tag with a punched hole
export default function PriceTag({ ore, size = 'md', style }) {
  const s = SIZES[size];
  return (
    <View style={[styles.wrap, { height: s.h }, style]}>
      <Svg width={s.notch} height={s.h} viewBox={`0 0 ${s.notch} ${s.h}`} style={styles.notch}>
        <Path d={`M${s.notch} 0 L0 ${s.h / 2} L${s.notch} ${s.h} Z`} fill={colors.tag} />
      </Svg>
      <View style={[styles.body, { paddingLeft: s.padL - s.notch, paddingRight: s.padR }]}>
        <View style={[styles.hole, { width: s.hole, height: s.hole, borderRadius: s.hole, left: 2, marginTop: -s.hole / 2 }]} />
        <Text style={[styles.text, { fontSize: s.font }]}>{formatPrice(ore)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignSelf: 'flex-start' },
  notch: { marginRight: -0.5 },
  body: {
    backgroundColor: colors.tag,
    justifyContent: 'center',
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
  },
  hole: { position: 'absolute', top: '50%', backgroundColor: colors.snow },
  text: { fontFamily: fonts.display, color: colors.ink, fontVariant: ['tabular-nums'] },
});
