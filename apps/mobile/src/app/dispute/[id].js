// apps/mobile/src/app/dispute/[id].js
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { DISPUTE_REASONS, RESOLUTION_TEXT } from '@/lib/orders';
import { colors, fonts, type } from '@/theme';
import Icon from '@/components/Icon';
import PhotoPicker from '@/components/sell/PhotoPicker';

export default function DisputeScreen() {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [showPhotos, setShowPhotos] = useState(false);
  const [sending, setSending] = useState(false);
  const list = useRef(null);

  const load = useCallback(() => api(`/api/disputes/${id}`).then(setData).catch((err) => setError(err.message)), [id]);
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  if (error) return <Text style={[type.body, { padding: 16 }]}>{error}</Text>;
  if (!data) return <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />;

  const { dispute: d, role } = data;
  const open = d.status === 'open';

  const send = async () => {
    if (!text.trim() && !images.length) return;
    setSending(true);
    try {
      await api(`/api/disputes/${d._id}/messages`, { method: 'POST', body: { text, images } });
      setText('');
      setImages([]);
      setShowPhotos(false);
      await load();
      setTimeout(() => list.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      Alert.alert('Message not sent', err.message);
    } finally {
      setSending(false);
    }
  };

  const act = (path, title, message, label) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: label,
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/api/disputes/${d._id}${path}`, { method: 'POST' });
            load();
          } catch (err) {
            Alert.alert('That didn’t work', err.message);
          }
        },
      },
    ]);

  const nameFor = (m) =>
    m.role === 'system' ? 'Qup Market' : m.role === 'admin' ? 'Qup Market support' : m.role === 'buyer' ? d.buyer?.name : d.seller?.name;

  const header = (
    <View style={{ gap: 10, marginBottom: 12 }}>
      <Text style={type.h1}>{DISPUTE_REASONS[d.reason]}</Text>
      <Text style={type.small}>
        {open ? 'Open case' : 'Closed case'}, reported {formatDate(d.createdAt)}. “{d.order?.snapshot?.title}”
      </Text>
      {!open ? (
        <View style={styles.resolved}>
          <Text style={[type.label, { color: colors.pine, fontFamily: fonts.semibold }]}>{RESOLUTION_TEXT[d.resolution]}</Text>
          {d.resolutionNote ? <Text style={type.small}>{d.resolutionNote}</Text> : null}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {role === 'buyer' && d.source !== 'chargeback' && (
            <Pressable onPress={() => act('/withdraw', 'Withdraw the report?', 'The order continues as normal.', 'Withdraw')}>
              <Text style={styles.link}>Problem solved, withdraw</Text>
            </Pressable>
          )}
          {role === 'seller' && (
            <Pressable onPress={() => act('/accept-refund', 'Refund the buyer in full?', 'This closes the case and can’t be undone.', 'Refund')}>
              <Text style={styles.link}>Refund the buyer in full</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
      <FlatList
        ref={list}
        data={d.messages}
        keyExtractor={(m) => m._id}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        ListHeaderComponent={header}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        renderItem={({ item: m }) => {
          const mine = m.role === role;
          const system = m.role === 'system' || m.role === 'admin';
          return (
            <View style={{ alignItems: system ? 'stretch' : mine ? 'flex-end' : 'flex-start', gap: 4 }}>
              <Text style={type.small}>{mine ? 'You' : nameFor(m)}, {formatDate(m.at)}</Text>
              {m.text ? (
                <View style={[styles.bubble, system ? styles.system : mine ? styles.mine : styles.theirs]}>
                  <Text style={[type.body, mine && !system && { color: colors.snow }]}>{m.text}</Text>
                </View>
              ) : null}
              {m.images?.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {m.images.map((img) => (
                    <Image key={img.url} source={img.url} style={{ width: 90, height: 90, borderRadius: 6 }} contentFit="cover" />
                  ))}
                </View>
              ) : null}
            </View>
          );
        }}
      />
      {open && (
        <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
          {showPhotos && <PhotoPicker images={images} onChange={setImages} />}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Pressable onPress={() => setShowPhotos((s) => !s)} style={styles.iconBtn} accessibilityLabel="Add photos">
              <Icon name="plus" size={22} color={colors.ink} />
            </Pressable>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Write a message"
              placeholderTextColor="#8A93A0"
              multiline
              style={styles.input}
              maxLength={3000}
            />
            <Pressable onPress={send} disabled={sending} style={[styles.send, sending && { opacity: 0.5 }]}>
              <Text style={{ color: colors.snow, fontFamily: fonts.semibold }}>Send</Text>
            </Pressable>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  resolved: { backgroundColor: 'rgba(31,92,74,0.10)', borderRadius: 10, padding: 12, gap: 4 },
  link: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, textDecorationLine: 'underline' },
  bubble: { maxWidth: '85%', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.ink },
  theirs: { backgroundColor: colors.white },
  system: { maxWidth: '100%', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.frost },
  composer: { borderTopWidth: 1, borderTopColor: colors.frost, backgroundColor: colors.snow, padding: 10, gap: 10 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.frost, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: colors.frost, borderRadius: 22, backgroundColor: colors.white, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  send: { height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
