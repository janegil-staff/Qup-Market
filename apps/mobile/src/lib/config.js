// apps/mobile/src/lib/config.js
import Constants from 'expo-constants';

// In development, use the same computer that runs Metro (your Mac), port 4000.
// A phone can't reach "localhost" on your Mac, but it can reach its LAN address.
function devApiUrl() {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:4000` : 'http://localhost:4000';
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL || devApiUrl();
