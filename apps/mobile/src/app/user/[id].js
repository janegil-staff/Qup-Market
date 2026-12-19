// apps/mobile/src/app/user/[id].js
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { colors, fonts, type } from '@/theme';
import ListingCard from '@/components/ListingCard';
import Stars from '@/components/Stars';
import Notice from '@/components/Notice';

export default function UserScreen() {
  const { id } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const cardW = (width - 32 - 14) / 2;
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api(`/api/users/${id}`), api(`/api/users/${id}/reviews?as=seller`)])
      .then(([p, r]) => {
        setProfile(p);
        setReviews(r);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <View style={{ padding: 20 }}><Notice title="Profile not found" text={error} /></View>;
  if (!profile) return <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  const u = profile.user;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 28, paddingBottom: 48 }}>
      <View style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{u.name?.[0]?.toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={type.h1}>{u.name}</Text>
            <Stars value={u.ratingAvg} count={u.ratingCount} />
          </View>
        </View>
        <View style={styles.stats}>
          <Stat label="Sold" value={u.soldCount} />
          <Stat label="For sale" value={profile.activeListings.length} />
          <Stat label="Member since" value={new Date(u.memberSince).getFullYear()} />
        </View>
      </View>

      <View style={{ gap: 14 }}>
        <Text style={type.h2}>For sale</Text>
        {profile.activeListings.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 24 }}>
            {profile.activeListings.map((l) => <ListingCard key={l._id} listing={l} width={cardW} />)}
          </View>
        ) : (
          <Text style={type.small}>Nothing for sale right now.</Text>
        )}
      </View>

      <View style={{ gap: 4 }}>
        <Text style={type.h2}>What buyers say</Text>
        {reviews?.items?.length ? (
          reviews.items.map((r) => (
            <View key={r._id} style={styles.review}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Stars value={r.rating} />
                <Text style={type.small}>{formatDate(r.createdAt)}</Text>
              </View>
              {r.text ? <Text style={type.body}>{r.text}</Text> : null}
              <Text style={type.small}>
                {r.reviewer?.name} bought {r.snapshot?.title ? `“${r.snapshot.title}”` : 'an item'}
              </Text>
              {r.reply?.text ? (
                <Text style={styles.reply}>
                  <Text style={{ fontFamily: fonts.semibold }}>{u.name}: </Text>
                  {r.reply.text}
                </Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={type.small}>No reviews yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={type.small}>{label}</Text>
      <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.snow },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.frost, paddingVertical: 14 },
  review: { gap: 6, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.frost },
  reply: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, borderLeftWidth: 2, borderLeftColor: colors.tag, paddingLeft: 12, marginLeft: 8 },
});
