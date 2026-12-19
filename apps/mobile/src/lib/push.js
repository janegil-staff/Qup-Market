// apps/mobile/src/lib/push.js
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { api } from './api';

let currentToken = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Ask for permission, get the Expo push token and send it to the API.
// Quietly does nothing on simulators, without an EAS project id, or if the user says no.
export async function registerForPush() {
  try {
    if (!Device.isDevice) return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.log('Push: no EAS projectId yet – run `npx eas-cli@latest init` in apps/mobile');
      return null;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Orders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return null;

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    currentToken = token;
    await api('/api/users/me/push-token', { method: 'POST', body: { token } });
    return token;
  } catch (err) {
    console.log('Push registration skipped:', err.message);
    return null;
  }
}

export async function unregisterPush() {
  if (!currentToken) return;
  await api('/api/users/me/push-token', { method: 'DELETE', body: { token: currentToken } }).catch(() => {});
  currentToken = null;
}
