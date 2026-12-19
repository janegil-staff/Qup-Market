// apps/mobile/src/components/PushListener.js
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { registerForPush } from '@/lib/push';

// Registers for push after login, and opens the right screen when a notification is tapped
export default function PushListener() {
  const { user } = useAuth();
  const last = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (user) registerForPush();
  }, [user]);

  useEffect(() => {
    const url = last?.notification?.request?.content?.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) router.push(url);
  }, [last]);

  return null;
}
