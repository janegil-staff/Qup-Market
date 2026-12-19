// apps/mobile/src/components/sell/ListingForm.js
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { CATEGORY_LABELS, CONDITION_LABELS, formatPrice } from '@/lib/format';
import { colors, type } from '@/theme';
import Field from '@/components/Field';
import Button from '@/components/Button';
import Chips from '@/components/Chips';
import PhotoPicker from './PhotoPicker';
import { buyerFee, sellerFee, useConfig } from '@/lib/fees';

const EMPTY = {
  title: '',
  description: '',
  price: '',
  category: '',
  condition: '',
  city: '',
  shippingOffered: true,
  shippingPrice: '79',
  pickup: false,
  images: [],
};

function fromListing(l) {
  return {
    title: l.title,
    description: l.description || '',
    price: String(l.priceOre / 100),
    category: l.category,
    condition: l.condition,
    city: l.city || '',
    shippingOffered: l.shipping?.offered ?? true,
    shippingPrice: String((l.shipping?.priceOre || 0) / 100),
    pickup: Boolean(l.pickup),
    images: l.images || [],
  };
}

const toNumber = (s) => Number(String(s).replace(',', '.').replace(/\s/g, ''));

function validate(f, publishing) {
  if (f.title.trim().length < 3) return 'Give your item a title (at least 3 characters).';
  const price = toNumber(f.price);
  if (!price || price < 10) return 'Price must be at least 10 kr.';
  if (price > 100000) return 'Price can be at most 100 000 kr.';
  if (!f.category) return 'Choose a category.';
  if (!f.condition) return 'Choose the condition.';
  if (publishing && !f.images.length) return 'Add at least one photo.';
  if (publishing && !f.shippingOffered && !f.pickup) return 'Offer shipping, pickup, or both.';
  return null;
}

export default function ListingForm({ listing, canSell, onNeedOnboarding, onSaved, header }) {
  const config = useConfig();
  const [form, setForm] = useState(listing ? fromListing(listing) : EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const savedId = useRef(listing?._id || null);
  const unsaved = useRef(new Set());
  const scroll = useRef(null);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(
    () => () => {
      const ids = [...unsaved.current];
      if (ids.length) api('/api/uploads/images', { method: 'DELETE', body: { publicIds: ids } }).catch(() => {});
    },
    []
  );

  const fail = (msg) => {
    setError(msg);
    scroll.current?.scrollToEnd({ animated: true });
  };

  const save = async (publish) => {
    setError('');
    const problem = validate(form, publish);
    if (problem) return fail(problem);
    if (publish && !canSell) {
      onNeedOnboarding?.();
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setBusy(publish ? 'publish' : 'save');
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        priceOre: Math.round(toNumber(form.price) * 100),
        category: form.category,
        condition: form.condition,
        city: form.city.trim(),
        shipping: {
          offered: form.shippingOffered,
          priceOre: form.shippingOffered ? Math.round(toNumber(form.shippingPrice || 0) * 100) : 0,
        },
        pickup: form.pickup,
        images: form.images,
      };

      let saved;
      if (savedId.current) {
        ({ listing: saved } = await api(`/api/listings/${savedId.current}`, { method: 'PATCH', body }));
      } else {
        ({ listing: saved } = await api('/api/listings', { method: 'POST', body }));
        savedId.current = saved._id;
      }

      const kept = new Set(form.images.map((i) => i.publicId));
      const dropped = [...unsaved.current].filter((id) => !kept.has(id));
      if (dropped.length) api('/api/uploads/images', { method: 'DELETE', body: { publicIds: dropped } }).catch(() => {});
      unsaved.current.clear();

      if (publish && saved.status === 'draft') {
        await api(`/api/listings/${saved._id}/publish`, { method: 'POST' });
      }

      setBusy('');
      if (onSaved) return onSaved(saved, publish);
      if (publish || saved.status === 'active') router.replace(`/listing/${saved._id}`);
      else {
        Alert.alert('Saved as draft', 'You can find it under My listings.');
        router.replace('/my-listings');
      }
    } catch (err) {
      setBusy('');
      if (err.code === 'SELLER_ONBOARDING_REQUIRED') onNeedOnboarding?.();
      fail(err.message);
    }
  };

  const price = toNumber(form.price) || 0;
  const fee = sellerFee(Math.round(price * 100), config);
  const protection = buyerFee(Math.round(price * 100), config);
  const isActive = listing?.status === 'active';

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
      <ScrollView ref={scroll} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        {header}

        <Section title="Photos">
          <PhotoPicker
            images={form.images}
            onChange={set('images')}
            onUploaded={(ids) => ids.forEach((id) => unsaved.current.add(id))}
          />
        </Section>

        <Section title="About the item">
          <Field label="Title" value={form.title} onChangeText={set('title')} maxLength={100} placeholder="E.g. IKEA Poäng armchair, beige" />
          <Text style={type.label}>Category</Text>
          <Chips label="Category" options={CATEGORY_LABELS} value={form.category} onChange={set('category')} />
          <Text style={[type.label, { marginTop: 4 }]}>Condition</Text>
          <Chips label="Condition" options={CONDITION_LABELS} value={form.condition} onChange={set('condition')} />
          <Field
            label="Description"
            hint={`${form.description.length}/5000`}
            value={form.description}
            onChangeText={set('description')}
            maxLength={5000}
            multiline
            placeholder="Size, age, any flaws, why you're selling…"
          />
        </Section>

        <Section title="Price and delivery">
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Field label="Price (kr)" value={form.price} onChangeText={set('price')} keyboardType="decimal-pad" placeholder="499" style={{ flex: 1 }} />
            <Field label="City" value={form.city} onChangeText={set('city')} placeholder="Oslo" style={{ flex: 1 }} />
          </View>
          <Toggle label="I can ship it" value={form.shippingOffered} onChange={set('shippingOffered')} />
          {form.shippingOffered && (
            <Field
              label="Shipping price the buyer pays (kr)"
              hint="0 = free"
              value={form.shippingPrice}
              onChangeText={set('shippingPrice')}
              keyboardType="decimal-pad"
            />
          )}
          <Toggle label="Buyer can pick it up" value={form.pickup} onChange={set('pickup')} />
          {price > 0 && (
            <Text style={styles.payout}>
              You get <Text style={{ color: colors.ink, fontFamily: 'InstrumentSans_600SemiBold' }}>{formatPrice(price * 100 - fee)}</Text>{' '}
              for the item, plus shipping{fee ? ` (Qup Market fee: ${formatPrice(fee)})` : ''}. The buyer pays{' '}
              {formatPrice(protection)} for buyer protection on top.
            </Text>
          )}
        </Section>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={{ gap: 10 }}>
          <Button
            title={busy === 'publish' ? 'Publishing…' : isActive ? 'Save changes' : 'Publish'}
            onPress={() => save(!isActive)}
            loading={Boolean(busy) && busy !== 'save'}
            disabled={Boolean(busy)}
          />
          {!isActive && (
            <Button title="Save as draft" variant="ghost" onPress={() => save(false)} loading={busy === 'save'} disabled={Boolean(busy)} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={type.h2}>{title}</Text>
      {children}
    </View>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <View style={styles.toggle}>
      <Text style={[type.body, { flex: 1 }]}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.pine, false: colors.frost }} thumbColor={colors.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16, paddingBottom: 48 },
  section: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.frost, borderRadius: 12, padding: 16, gap: 12 },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  payout: { fontFamily: 'InstrumentSans_400Regular', fontSize: 14, lineHeight: 20, color: colors.slate, backgroundColor: colors.mist, borderRadius: 8, padding: 12 },
  error: { fontFamily: 'InstrumentSans_500Medium', color: colors.alert, backgroundColor: 'rgba(180,35,44,0.08)', borderRadius: 8, padding: 12 },
});
