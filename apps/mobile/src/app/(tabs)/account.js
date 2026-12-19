// apps/mobile/src/app/(tabs)/account.js
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, type } from '@/theme';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { openPage } from '@/lib/links';

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { user, loading, logout } = useAuth();

  if (loading) return null;

  if (!user) {
    return (
      <View style={[styles.wrap, { paddingTop: insets.top + 24 }]}>
        <Text style={type.h1}>Your account</Text>
        <Text style={[type.body, { color: colors.slate }]}>
          Log in to buy with held payment, sell your things and follow your orders.
        </Text>
        <Button title="Log in" onPress={() => router.push('/login')} style={{ marginTop: 12 }} />
        <Button title="Create an account" variant="ghost" onPress={() => router.push('/register')} />
      </View>
    );
  }

  const id = user.id || user._id;
  return (
    <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 24 }]}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name?.[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.h1}>{user.name}</Text>
          <Text style={type.small}>{user.email}</Text>
        </View>
      </View>

      <View style={styles.list}>
        <Row label="My listings" onPress={() => router.push("/my-listings")} />
        <Row label="My public profile" onPress={() => router.push(`/user/${id}`)} />
      </View>

      <View style={[styles.list, { marginTop: 24 }]}>
        <Row label="Buyer protection" onPress={() => openPage('/buyer-protection')} />
        <Row label="Terms of use" onPress={() => openPage('/terms')} />
        <Row label="Privacy policy" onPress={() => openPage('/privacy')} />
      </View>

      <View style={[styles.list, { marginTop: 24 }]}>
        <Row label="Delete account" onPress={() => router.push('/delete-account')} />
      </View>

      <Button title="Log out" variant="ghost" onPress={logout} style={{ marginTop: 24 }} />
    </ScrollView>
  );
}

function Row({ label, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.mist }]}>
      <Text style={[type.body, { flex: 1 }]}>{label}</Text>
      <Icon name="chevron" size={18} color={colors.slate} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.snow },
  list: { borderTopWidth: 1, borderColor: colors.frost },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.frost },
});
