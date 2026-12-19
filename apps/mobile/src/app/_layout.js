// apps/mobile/src/app/_layout.js
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
} from '@expo-google-fonts/instrument-sans';
import { AuthProvider } from '@/context/AuthContext';
import { colors, fonts } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerStyle: { backgroundColor: colors.snow },
          headerTitleStyle: { fontFamily: fonts.displayBold },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.snow },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="listing/[id]" options={{ title: '', headerTransparent: true }} />
        <Stack.Screen name="user/[id]" options={{ title: '' }} />
        <Stack.Screen name="my-listings" options={{ title: "My listings" }} />
        <Stack.Screen name="edit/[id]" options={{ title: "Edit listing" }} />
        <Stack.Screen name="login" options={{ presentation: 'modal', title: 'Log in' }} />
        <Stack.Screen name="register" options={{ presentation: 'modal', title: 'Create an account' }} />
      </Stack>
    </AuthProvider>
  );
}
