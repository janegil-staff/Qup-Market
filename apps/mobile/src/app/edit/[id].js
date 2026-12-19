// apps/mobile/src/app/edit/[id].js
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { colors } from '@/theme';
import Notice from '@/components/Notice';
import ListingForm from '@/components/sell/ListingForm';
import SellerStatusCard from '@/components/sell/SellerStatusCard';
import { useSellerStatus } from '@/components/sell/useSellerStatus';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams();
  const { status, loading, reload } = useSellerStatus();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/listings/${id}`)
      .then(({ listing: l, isOwner }) => {
        if (!isOwner) throw new Error("This isn't your listing.");
        if (!['draft', 'active'].includes(l.status)) throw new Error(`A ${l.status} listing can't be edited.`);
        setListing(l);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <View style={{ padding: 16 }}><Notice title="Can't edit" text={error} /></View>;
  if (!listing) return <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  return (
    <ListingForm
      listing={listing}
      canSell={Boolean(status?.canSell)}
      onSaved={(saved, published) => (published || saved.status === 'active' ? router.replace(`/listing/${saved._id}`) : router.back())}
      header={listing.status === 'draft' && !status?.canSell ? <SellerStatusCard status={status} loading={loading} onDone={reload} /> : null}
    />
  );
}
