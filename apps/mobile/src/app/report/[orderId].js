// apps/mobile/src/app/report/[orderId].js
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { DISPUTE_REASONS } from '@/lib/orders';
import { colors, type } from '@/theme';
import Button from '@/components/Button';
import Chips from '@/components/Chips';
import Field from '@/components/Field';
import PhotoPicker from '@/components/sell/PhotoPicker';

export default function ReportScreen() {
  const { orderId } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/orders/${orderId}`)
      .then(({ order: o }) => {
        setOrder(o);
        if (o.status === 'paid') setReason('not_received');
      })
      .catch((err) => setError(err.message));
  }, [orderId]);

  if (!order) return error ? <Text style={[type.body, { padding: 16 }]}>{error}</Text> : <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  const notShipped = order.status === 'paid';
  const reasons = notShipped ? { not_received: DISPUTE_REASONS.not_received } : DISPUTE_REASONS;

  const submit = async () => {
    if (!reason) return setError('Choose what went wrong.');
    if (text.trim().length < 10) return setError('Describe the problem in a sentence or two.');
    setBusy(true);
    setError('');
    try {
      const { dispute } = await api(`/api/orders/${orderId}/dispute`, { method: 'POST', body: { reason, text, images } });
      router.replace(`/dispute/${dispute._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Text style={[type.body, { color: colors.slate }]}>
          The money stays on hold while this is open. The seller can reply, and you can withdraw the report if you sort it out together.
        </Text>
        <View style={{ gap: 10 }}>
          <Text style={type.h2}>What went wrong?</Text>
          <Chips label="Reason" options={reasons} value={reason} onChange={setReason} />
        </View>
        <Field label="What happened?" value={text} onChangeText={setText} multiline maxLength={3000} />
        {!notShipped && (
          <View style={{ gap: 8 }}>
            <Text style={type.label}>Photos (helps a lot)</Text>
            <PhotoPicker images={images} onChange={setImages} />
          </View>
        )}
        {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
        <Button title="Report problem" variant="danger" loading={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
