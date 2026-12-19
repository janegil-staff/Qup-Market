// apps/mobile/src/lib/links.js
import * as WebBrowser from 'expo-web-browser';

// Legal pages live on the website
export const WEBSITE = process.env.EXPO_PUBLIC_WEBSITE_URL || 'https://market.qupda.com';

export function openPage(path) {
  return WebBrowser.openBrowserAsync(`${WEBSITE}${path}`);
}
