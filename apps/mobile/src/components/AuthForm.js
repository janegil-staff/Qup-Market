// apps/mobile/src/components/AuthForm.js
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { colors, type } from '@/theme';
import Field from './Field';
import Button from './Button';
import { openPage } from '@/lib/links';

export default function AuthForm({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(email.trim(), password);
      else await register(name.trim(), email.trim(), password);
      router.back();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={[type.body, { color: colors.slate }]}>
          {isLogin ? 'Pick up where you left off.' : 'Free to join. You need an account to buy or sell.'}
        </Text>
        {!isLogin && <Field label="Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          hint={isLogin ? null : 'At least 8 characters'}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          textContentType={isLogin ? 'password' : 'newPassword'}
          onSubmitEditing={submit}
        />
        {isLogin && (
          <Text style={[type.small, { alignSelf: 'flex-end', textDecorationLine: 'underline' }]} onPress={() => openPage('/forgot-password')}>
            Forgot password?
          </Text>
        )}
        {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
        {!isLogin && (
          <Text style={type.small}>
            By creating an account you accept the{' '}
            <Text style={{ color: colors.ink, textDecorationLine: 'underline' }} onPress={() => openPage('/terms')}>
              terms of use
            </Text>{' '}
            and the{' '}
            <Text style={{ color: colors.ink, textDecorationLine: 'underline' }} onPress={() => openPage('/privacy')}>
              privacy policy
            </Text>
            .
          </Text>
        )}
        <Button title={isLogin ? 'Log in' : 'Create account'} onPress={submit} loading={busy} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 }}>
          <Text style={type.small}>{isLogin ? 'No account yet?' : 'Already have an account?'}</Text>
          <Text
            style={[type.small, { color: colors.ink, textDecorationLine: 'underline' }]}
            onPress={() => router.replace(isLogin ? '/register' : '/login')}
          >
            {isLogin ? 'Create one' : 'Log in'}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
