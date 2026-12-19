// apps/mobile/src/components/sell/PhotoPicker.js
import { useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { api } from '@/lib/api';
import { colors, fonts, type } from '@/theme';
import Icon from '@/components/Icon';

const MAX = 8;

function choose(options, onPick) {
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { options: [...options.map((o) => o.label), 'Cancel'], cancelButtonIndex: options.length, destructiveButtonIndex: options.findIndex((o) => o.destructive) },
      (i) => i < options.length && onPick(options[i].value)
    );
  } else {
    Alert.alert('', '', [...options.map((o) => ({ text: o.label, style: o.destructive ? 'destructive' : 'default', onPress: () => onPick(o.value) })), { text: 'Cancel', style: 'cancel' }]);
  }
}

/**
 * images: [{ url, publicId }]
 * onChange(next)
 * onUploaded(publicIds) – so the form can clean up photos never saved
 */
export default function PhotoPicker({ images, onChange, onUploaded }) {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');

  const upload = async (assets) => {
    const room = MAX - images.length;
    const picked = assets.slice(0, room);
    if (!picked.length) return;

    const form = new FormData();
    picked.forEach((a, i) => {
      const type = a.mimeType || 'image/jpeg';
      const ext = type.split('/')[1] || 'jpg';
      form.append('images', { uri: a.uri, name: a.fileName || `photo-${Date.now()}-${i}.${ext}`, type });
    });

    setError('');
    setUploading(picked.length);
    try {
      const { images: added } = await api('/api/uploads/images', { method: 'POST', body: form });
      onChange([...images, ...added]);
      onUploaded?.(added.map((i) => i.publicId));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(0);
    }
  };

  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return setError('Allow camera access in Settings to take photos.');
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled) upload(res.assets);
  };

  const fromLibrary = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX - images.length,
      quality: 0.8,
      orderedSelection: true,
    });
    if (!res.canceled) upload(res.assets);
  };

  const add = () =>
    choose(
      [
        { label: 'Take photo', value: 'camera' },
        { label: 'Choose from library', value: 'library' },
      ],
      (v) => (v === 'camera' ? fromCamera() : fromLibrary())
    );

  const edit = (index) =>
    choose(
      [
        ...(index > 0 ? [{ label: 'Use as cover', value: 'cover' }] : []),
        { label: 'Remove photo', value: 'remove', destructive: true },
      ],
      (v) => {
        if (v === 'remove') onChange(images.filter((_, i) => i !== index));
        if (v === 'cover') onChange([images[index], ...images.filter((_, i) => i !== index)]);
      }
    );

  return (
    <View style={{ gap: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {images.map((img, i) => (
          <Pressable key={img.publicId} onPress={() => edit(i)} accessibilityLabel={`Photo ${i + 1}, tap for options`}>
            <Image source={img.url} style={styles.thumb} contentFit="cover" />
            {i === 0 && (
              <View style={styles.cover}>
                <Text style={styles.coverText}>Cover</Text>
              </View>
            )}
          </Pressable>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <View key={`u${i}`} style={[styles.thumb, styles.loading]}>
            <ActivityIndicator color={colors.slate} />
          </View>
        ))}
        {images.length + uploading < MAX && (
          <Pressable onPress={add} style={[styles.thumb, styles.add]} accessibilityRole="button" accessibilityLabel="Add photos">
            <Icon name="plus" size={26} color={colors.slate} />
            <Text style={type.small}>Add photos</Text>
          </Pressable>
        )}
      </ScrollView>
      <Text style={type.small}>Up to {MAX} photos. Tap a photo to make it the cover or remove it.</Text>
      {error ? <Text style={[type.small, { color: colors.alert }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 104, height: 130, borderRadius: 8, backgroundColor: colors.mist },
  loading: { alignItems: 'center', justifyContent: 'center' },
  add: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.frost,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cover: { position: 'absolute', left: 6, top: 6, backgroundColor: 'rgba(19,35,58,0.85)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  coverText: { color: colors.snow, fontFamily: fonts.semibold, fontSize: 11 },
});
