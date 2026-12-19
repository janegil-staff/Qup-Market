#!/usr/bin/env bash
# qup-market-step8c.sh
# Step 8c: Expo app – checkout with Stripe's native PaymentSheet (card, Apple Pay, Google Pay)
# Works from inside the qup-market repo or from the folder above it.
set -euo pipefail

if [ -f "apps/mobile/src/app/_layout.js" ]; then
  ROOT="."
elif [ -f "qup-market/apps/mobile/src/app/_layout.js" ]; then
  ROOT="qup-market"
else
  echo "❌ Can't find qup-market/apps/mobile. Run steps 8a and 8b first." >&2
  exit 1
fi
cd "$ROOT/apps/mobile"

if [ ! -f "src/components/sell/ListingForm.js" ]; then
  echo "❌ Step 8b not found. Run it first." >&2
  exit 1
fi

npx expo install @stripe/stripe-react-native

# app.json: Stripe plugin (Apple Pay merchant id + Google Pay)
node -e '
const fs = require("fs");
const a = JSON.parse(fs.readFileSync("app.json", "utf8"));
const plugins = (a.expo.plugins || []).filter((p) => (Array.isArray(p) ? p[0] : p) !== "@stripe/stripe-react-native");
plugins.push(["@stripe/stripe-react-native", { merchantIdentifier: "merchant.com.qup.market", enableGooglePay: true }]);
a.expo.plugins = plugins;
fs.writeFileSync("app.json", JSON.stringify(a, null, 2) + "\n");
'

for f in .env.example .env; do
  [ -f "$f" ] || continue
  grep -q '^EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=' "$f" || cat >> "$f" <<'EOF'

# Same pk_test_ key as the website (Stripe sandbox → Developers → API keys)
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
EOF
done

mkdir -p src/app/checkout src/components/checkout

# ---------- Stripe setup ----------
cat > src/lib/stripe.js <<'EOF'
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
EOF

# ---------- countdown ----------
cat > src/lib/useCountdown.js <<'EOF'
// apps/mobile/src/lib/useCountdown.js
import { useEffect, useState } from 'react';

export function useCountdown(until) {
  const [left, setLeft] = useState(() => (until ? new Date(until).getTime() - Date.now() : 0));
  useEffect(() => {
    if (!until) return undefined;
    const tick = () => setLeft(new Date(until).getTime() - Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  const ms = Math.max(0, left);
  return { ms, text: `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}` };
}
EOF

# ---------- summary ----------
cat > src/components/checkout/OrderSummary.js <<'EOF'
// apps/mobile/src/components/checkout/OrderSummary.js
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { formatPrice, CONDITION_LABELS } from '@/lib/format';
import { colors, fonts, type } from '@/theme';

export default function OrderSummary({ listing, delivery }) {
  const shippingOre = delivery === 'shipping' ? listing.shipping?.priceOre || 0 : 0;
  const total = listing.priceOre + shippingOre;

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
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={[type.label, { fontFamily: fonts.semibold }]}>Total</Text>
        <Text style={styles.total}>{formatPrice(total)}</Text>
      </View>
    </View>
  );
}

function Line({ label, value }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={[type.body, { color: colors.slate }]}>{label}</Text>
      <Text style={type.body}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 64, height: 80, borderRadius: 6, backgroundColor: colors.mist },
  lines: { gap: 6, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.frost, paddingVertical: 12 },
  total: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
});
EOF

# ---------- checkout screen ----------
cat > src/app/checkout/'[id]'.js <<'EOF'
// apps/mobile/src/app/checkout/[id].js
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PaymentSheetError, useStripe } from '@stripe/stripe-react-native';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { RETURN_URL, sheetAppearance } from '@/lib/stripe';
import { useCountdown } from '@/lib/useCountdown';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';
import Field from '@/components/Field';
import Icon from '@/components/Icon';
import Notice from '@/components/Notice';
import OrderSummary from '@/components/checkout/OrderSummary';

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [listing, setListing] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [delivery, setDelivery] = useState(null);
  const [address, setAddress] = useState({ name: user?.name || '', line1: '', line2: '', postalCode: '', city: '', phone: '' });
  const [order, setOrder] = useState(null);
  const [sheetReady, setSheetReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const countdown = useCountdown(order?.expiresAt);

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    api(`/api/listings/${id}`)
      .then(({ listing: l, isOwner }) => {
        if (isOwner) throw new Error("This is your own listing, so you can't buy it.");
        if (!['active', 'reserved'].includes(l.status)) throw new Error('This item is no longer for sale.');
        setListing(l);
        setDelivery(l.shipping?.offered ? 'shipping' : 'pickup');
      })
      .catch((err) => setLoadError(err.message));
  }, [id, user]);

  const setA = (k) => (v) => setAddress((a) => ({ ...a, [k]: v }));

  const addressProblem = () => {
    if (!address.name.trim()) return 'Enter the name the parcel is addressed to.';
    if (!address.line1.trim()) return 'Enter a street address.';
    if (!/^\d{4}$/.test(address.postalCode.trim())) return 'Enter a 4-digit Norwegian postcode.';
    if (!address.city.trim()) return 'Enter a city.';
    return null;
  };

  // 1) reserve the item and prepare the payment sheet
  const reserve = async () => {
    setError('');
    if (delivery === 'shipping') {
      const p = addressProblem();
      if (p) return setError(p);
    }
    setBusy(true);
    try {
      const data = await api('/api/orders/checkout', {
        method: 'POST',
        body: {
          listingId: id,
          delivery,
          shippingAddress: delivery === 'shipping' ? { ...address, country: 'NO' } : undefined,
        },
      });

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Qup Market',
        paymentIntentClientSecret: data.clientSecret,
        returnURL: RETURN_URL,
        appearance: sheetAppearance,
        applePay: { merchantCountryCode: 'NO' },
        googlePay: { merchantCountryCode: 'NO', currencyCode: 'NOK', testEnv: true },
        defaultBillingDetails: { name: address.name || user?.name, email: user?.email, address: { country: 'NO' } },
        allowsDelayedPaymentMethods: false,
      });
      if (initError) throw new Error(initError.message);

      setOrder(data.order);
      setSheetReady(true);
      await pay(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // 2) show Stripe's sheet; on success go to the confirmation screen
  const pay = async (o = order) => {
    setError('');
    const { error: payError } = await presentPaymentSheet();
    if (!payError) {
      router.replace(`/checkout/done?order=${o._id}`);
      return;
    }
    if (payError.code !== PaymentSheetError.Canceled) setError(payError.message);
  };

  const cancel = () =>
    Alert.alert('Cancel this purchase?', 'The item goes back on sale.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel purchase',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/api/orders/${order._id}/cancel`, { method: 'POST' });
          } catch {
            // the reservation expires by itself anyway
          }
          router.back();
        },
      },
    ]);

  if (loadError) return <View style={{ padding: 16 }}><Notice title="Can't check out" text={loadError} /></View>;
  if (!listing) return <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  const shippingOre = delivery === 'shipping' ? listing.shipping?.priceOre || 0 : 0;
  const total = listing.priceOre + shippingOre;
  const expired = order && countdown.ms === 0;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <OrderSummary listing={listing} delivery={delivery} />

        {!order ? (
          <>
            <View style={{ gap: 10 }}>
              <Text style={type.h2}>How do you want to get it?</Text>
              {listing.shipping?.offered && (
                <Option
                  active={delivery === 'shipping'}
                  onPress={() => setDelivery('shipping')}
                  title="Ship it to me"
                  detail={listing.shipping.priceOre ? formatPrice(listing.shipping.priceOre) : 'Free'}
                  text="The seller sends it with tracking."
                />
              )}
              {listing.pickup && (
                <Option
                  active={delivery === 'pickup'}
                  onPress={() => setDelivery('pickup')}
                  title="I'll pick it up"
                  detail="Free"
                  text={`Meet the seller${listing.city ? ` in ${listing.city}` : ''}.`}
                />
              )}
            </View>

            {delivery === 'shipping' && (
              <View style={{ gap: 12 }}>
                <Text style={type.h2}>Where should it go?</Text>
                <Field label="Full name" value={address.name} onChangeText={setA('name')} textContentType="name" autoComplete="name" />
                <Field label="Street address" value={address.line1} onChangeText={setA('line1')} textContentType="streetAddressLine1" autoComplete="street-address" />
                <Field label="Apartment, c/o (optional)" value={address.line2} onChangeText={setA('line2')} textContentType="streetAddressLine2" />
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Field
                    label="Postcode"
                    value={address.postalCode}
                    onChangeText={setA('postalCode')}
                    keyboardType="number-pad"
                    maxLength={4}
                    textContentType="postalCode"
                    autoComplete="postal-code"
                    style={{ width: 110 }}
                  />
                  <Field label="City" value={address.city} onChangeText={setA('city')} textContentType="addressCity" style={{ flex: 1 }} />
                </View>
                <Field label="Mobile (for delivery notices)" value={address.phone} onChangeText={setA('phone')} keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" />
                <Text style={type.small}>The seller only sees your address after you've paid.</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.reserved}>
            <Text style={[type.label, { fontFamily: fonts.semibold }]}>
              {expired ? 'The reservation ran out' : `Reserved for you for ${countdown.text}`}
            </Text>
            <Text style={type.small}>
              {expired
                ? 'The item went back on sale. Go back and try again if it’s still available.'
                : delivery === 'pickup'
                  ? 'Pickup from the seller.'
                  : `Shipping to ${address.name}, ${address.line1}, ${address.postalCode} ${address.city}.`}
            </Text>
          </View>
        )}

        <View style={styles.trust}>
          <Icon name="shield" size={20} color={colors.pine} />
          <Text style={[type.small, { flex: 1, color: colors.inkSoft }]}>
            Your money is held by Qup Market. The seller is paid only after you confirm the item arrived as described.
          </Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        {!order ? (
          <Button title={`Continue to payment, ${formatPrice(total)}`} onPress={reserve} loading={busy} />
        ) : expired ? (
          <Button title="Back to the item" variant="ghost" onPress={() => router.back()} />
        ) : (
          <>
            <Button title={`Pay ${formatPrice(order.amounts.totalOre)}`} onPress={() => pay()} disabled={!sheetReady} />
            <Pressable onPress={cancel} hitSlop={8}>
              <Text style={[type.small, { textAlign: 'center', textDecorationLine: 'underline' }]}>Cancel and release the item</Text>
            </Pressable>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function Option({ active, onPress, title, detail, text }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      style={[styles.option, active && { borderColor: colors.ink }]}
    >
      <View style={[styles.radio, active && styles.radioOn]}>{active && <View style={styles.radioDot} />}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={[type.label, { fontFamily: fonts.semibold }]}>{title}</Text>
          <Text style={[type.label, { fontFamily: fonts.semibold }]}>{detail}</Text>
        </View>
        <Text style={type.small}>{text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: colors.frost, backgroundColor: colors.white, borderRadius: 10, padding: 14 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.slate, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  radioOn: { borderColor: colors.ink },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink },
  reserved: { backgroundColor: 'rgba(242,194,48,0.22)', borderRadius: 10, padding: 14, gap: 4 },
  trust: { flexDirection: 'row', gap: 10, backgroundColor: 'rgba(31,92,74,0.08)', borderRadius: 10, padding: 14 },
  error: { fontFamily: fonts.medium, color: colors.alert, backgroundColor: 'rgba(180,35,44,0.08)', borderRadius: 8, padding: 12 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingTop: 12, gap: 10, backgroundColor: colors.snow, borderTopWidth: 1, borderTopColor: colors.frost },
});
EOF

# ---------- confirmation ----------
cat > src/app/checkout/done.js <<'EOF'
// apps/mobile/src/app/checkout/done.js
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';

// The webhook marks the order paid – poll until it has
export default function CheckoutDoneScreen() {
  const { order: orderId } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let stop = false;
    let tries = 0;
    const poll = async () => {
      try {
        const { order: o } = await api(`/api/orders/${orderId}`);
        if (stop) return;
        setOrder(o);
        if (o.status !== 'pending_payment') return;
      } catch {
        // keep trying
      }
      tries += 1;
      if (tries > 20) return setTimedOut(true);
      setTimeout(poll, 1500);
    };
    poll();
    return () => {
      stop = true;
    };
  }, [orderId]);

  if (!order || (order.status === 'pending_payment' && !timedOut)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
        <Text style={type.h2}>Confirming your payment</Text>
        <Text style={type.small}>This usually takes a few seconds.</Text>
      </View>
    );
  }

  if (order.status === 'pending_payment') {
    return (
      <View style={styles.center}>
        <Text style={type.h2}>Still waiting for the bank</Text>
        <Text style={[type.body, { color: colors.slate, textAlign: 'center' }]}>
          You'll see the order in your purchases once it's confirmed.
        </Text>
        <Button title="Back to browsing" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  if (order.status === 'refunded') {
    return (
      <View style={styles.center}>
        <Text style={type.h2}>Someone else got there first</Text>
        <Text style={[type.body, { color: colors.slate, textAlign: 'center' }]}>
          The item sold to another buyer before your payment finished. You've been refunded in full.
        </Text>
        <Button title="Browse other items" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const pickup = order.delivery === 'pickup';
  const steps = [
    ['Paid', 'Your money is held by Qup Market.', true],
    [pickup ? 'Pick it up' : 'Seller ships it', pickup ? 'Agree on a time with the seller.' : "You'll see the tracking number in your purchases.", false],
    ['Confirm it arrived', 'Then the seller gets paid. Something wrong? Report it instead.', false],
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 24, paddingTop: 32 }}>
      <View style={{ gap: 8 }}>
        <Text style={type.hero}>It's yours.</Text>
        <Text style={[type.body, { color: colors.slate }]}>
          You paid {formatPrice(order.amounts.totalOre)} for “{order.snapshot?.title}”. We're holding the money until you have the item.
        </Text>
      </View>

      <View style={styles.steps}>
        {steps.map(([title, text, done], i) => (
          <View key={title} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[styles.num, done && styles.numDone]}>
              <Text style={[styles.numText, done && { color: colors.snow }]}>{done ? '✓' : i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.label, { fontFamily: fonts.semibold }]}>{title}</Text>
              <Text style={type.small}>{text}</Text>
            </View>
          </View>
        ))}
      </View>

      <Button title="Keep browsing" onPress={() => router.replace('/')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  steps: { gap: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.frost, paddingVertical: 20 },
  num: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.frost, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  numDone: { backgroundColor: colors.pine, borderColor: colors.pine },
  numText: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.slate },
});
EOF

# ---------- root layout: StripeProvider + routes ----------
node -e '
const fs = require("fs");
const f = "src/app/_layout.js";
let s = fs.readFileSync(f, "utf8");
if (!s.includes("StripeProvider")) {
  s = s.replace(
    `import { AuthProvider } from "@/context/AuthContext";`.replace(/"/g, "\x27"),
    `import { StripeProvider } from \x27@stripe/stripe-react-native\x27;\nimport { AuthProvider } from \x27@/context/AuthContext\x27;\nimport { MERCHANT_ID, STRIPE_PUBLISHABLE_KEY } from \x27@/lib/stripe\x27;`
  );
  s = s.replace(
    "<AuthProvider>",
    `<StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY} merchantIdentifier={MERCHANT_ID} urlScheme="qupmarket">\n    <AuthProvider>`
  );
  s = s.replace("</AuthProvider>", "</AuthProvider>\n    </StripeProvider>");
}
if (!s.includes("checkout/[id]")) {
  s = s.replace(
    `<Stack.Screen name="login"`,
    `<Stack.Screen name="checkout/[id]" options={{ title: "Checkout" }} />\n        <Stack.Screen name="checkout/done" options={{ title: "", headerBackVisible: false, gestureEnabled: false }} />\n        <Stack.Screen name="login"`
  );
}
fs.writeFileSync(f, s);
'

grep -q "StripeProvider" src/app/_layout.js || { echo "❌ Could not add StripeProvider to src/app/_layout.js" >&2; exit 1; }

echo ""
echo "✅ Step 8c done."
echo "  1. Put your pk_test_ key in apps/mobile/.env (EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY)"
echo "  2. Keep 'stripe listen' running, then restart Expo: npm run dev:mobile -- --clear"
echo "  3. Test card in the sheet: 4242 4242 4242 4242, any future date, any CVC, any postcode"
