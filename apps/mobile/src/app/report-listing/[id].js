// apps/mobile/src/app/report-listing/[id].js
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { colors, type } from '@/theme';
import Button from '@/components/Button';
import Chips from '@/components/Chips';
import Field from '@/components/Field';

const REASONS = {
  prohibited: 'It’s not allowed',
  scam: 'Looks like a scam',
  counterfeit: 'Fake or counterfeit',
  wrong_category: 'Wrong category or misleading',
  offensive: 'Offensive photos or text',
  other: 'Something else',
};

export default function ReportListingScreen() {
  const { id } = useLocalSearchParams();
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');

  const send = async () => {
    if (!reason) return setError('Choose a reason.');
    setState('busy');
    setError('');
    try {
      await api(`/api/listings/${id}/report`, { method: 'POST', body: { reason, text } });
      setState('done');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Text style={type.h2}>Thanks</Text>
        <Text style={type.body}>We’ll look at this listing.</Text>
        <Button title="Done" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
      <Text style={type.h2}>What’s wrong with this listing?</Text>
      <Chips label="Reason" options={REASONS} value={reason} onChange={setReason} />
      <Field label="Anything we should know? (optional)" value={text} onChangeText={setText} multiline maxLength={1000} />
      {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
      <Button title="Send report" onPress={send} loading={state === 'busy'} />
    </ScrollView>
  );
}
