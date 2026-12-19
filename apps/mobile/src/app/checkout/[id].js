// apps/mobile/src/app/checkout/[id].js
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PaymentSheetError, useStripe } from '@stripe/stripe-react-native';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { RETURN_URL, STRIPE_PUBLISHABLE_KEY, sheetAppearance } from '@/lib/stripe';
import { buyerFee, useConfig } from '@/lib/fees';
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
  const config = useConfig();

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
        googlePay: { merchantCountryCode: 'NO', currencyCode: 'NOK', testEnv: !STRIPE_PUBLISHABLE_KEY.startsWith('pk_live_') },
        defaultBillingDetails: { name: address.name || user?.name, email: user?.email, address: { country: 'NO' } },
        allowsDelayedPaymentMethods: false,
      });
      if (initError) throw new Error(initError.message);

      setOrder(data.order);
      setSheetReady(true);
      await pay(data.order);
    } catch (err) {
      if (['ALREADY_PAID', 'PAYMENT_PROCESSING'].includes(err.code) && err.data?.orderId) {
        router.replace(`/order/${err.data.orderId}`);
        return;
      }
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
  const total = listing.priceOre + shippingOre + buyerFee(listing.priceOre, config);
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
