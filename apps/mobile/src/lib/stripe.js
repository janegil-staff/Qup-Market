// apps/mobile/src/lib/stripe.js
import { colors } from '@/theme';

export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
export const MERCHANT_ID = 'merchant.com.qup.market';
export const RETURN_URL = 'qupmarket://stripe-redirect';

// Payment sheet styled like the rest of the app
export const sheetAppearance = {
  colors: {
    primary: colors.ink,
    background: colors.snow,
    componentBackground: colors.white,
    componentBorder: colors.frost,
    componentDivider: colors.frost,
    primaryText: colors.ink,
    secondaryText: colors.slate,
    componentText: colors.ink,
    placeholderText: '#8A93A0',
    danger: colors.alert,
  },
  shapes: { borderRadius: 10, borderWidth: 1 },
  primaryButton: {
    colors: { background: colors.ink, text: colors.snow },
    shapes: { borderRadius: 10, height: 52 },
  },
};
