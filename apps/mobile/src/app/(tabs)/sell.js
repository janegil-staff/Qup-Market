// apps/mobile/src/app/(tabs)/sell.js
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { colors, type } from '@/theme';
import Button from '@/components/Button';
import ListingForm from '@/components/sell/ListingForm';
import SellerStatusCard from '@/components/sell/SellerStatusCard';
import { useSellerStatus } from '@/components/sell/useSellerStatus';

export default function SellTab() {
  const insets = useSafeAreaInsets();
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) {
    return (
      <View style={{ padding: 20, paddingTop: insets.top + 24, gap: 12 }}>
        <Text style={type.h1}>Sell an item</Text>
        <Text style={[type.body, { color: colors.slate }]}>
          Log in to sell. Buyers pay through Qup Market, and you're paid when they confirm the item arrived.
        </Text>
        <Button title="Log in" onPress={() => router.push('/login')} />
        <Button title="Create an account" variant="ghost" onPress={() => router.push('/register')} />
      </View>
    );
  }
  return <SellForm />;
}

function SellForm() {
  const insets = useSafeAreaInsets();
  const { status, loading, reload } = useSellerStatus();
  const [formKey, setFormKey] = useState(0);

  // Coming back to the tab (e.g. after Stripe) refreshes the payout status
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ListingForm
        key={formKey}
        canSell={Boolean(status?.canSell)}
        onSaved={(saved, published) => {
          setFormKey((k) => k + 1); // fresh form for the next item
          router.push(published ? `/listing/${saved._id}` : '/my-listings');
        }}
        header={
          <View style={{ gap: 12 }}>
            <View style={{ gap: 4 }}>
              <Text style={type.h1}>Sell an item</Text>
              <Text style={[type.body, { color: colors.slate }]}>Good photos and an honest description sell faster.</Text>
            </View>
            <SellerStatusCard status={status} loading={loading} onDone={reload} />
          </View>
        }
      />
    </View>
  );
}
