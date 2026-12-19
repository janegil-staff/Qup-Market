// apps/mobile/src/app/delete-account.js
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { colors, type } from '@/theme';
import Button from '@/components/Button';
import Field from '@/components/Field';

export default function DeleteAccountScreen() {
  const { logout } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remove = () =>
    Alert.alert('Delete your account?', 'Your listings and photos are removed. This can’t be undone.', [
      { text: 'Keep my account', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          setError('');
          try {
            await api('/api/users/me', { method: 'DELETE', body: { password } });
            await logout();
            router.replace('/');
            Alert.alert('Account deleted', 'Thanks for using Qup Market.');
          } catch (err) {
            setError(err.message);
            setBusy(false);
          }
        },
      },
    ]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={type.body}>
          Your listings and photos are removed and your name is replaced with “Deleted user”. Records of past orders are
          kept for 5 years because the law requires it.
        </Text>
        <Text style={[type.body, { color: colors.slate }]}>Orders in progress must be finished first.</Text>
        <Field
          label="Your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
        />
        {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
        <Button title="Delete my account" variant="danger" onPress={remove} loading={busy} disabled={!password} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
