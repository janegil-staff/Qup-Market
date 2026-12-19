// apps/mobile/src/app/(tabs)/_layout.js
import { Tabs } from 'expo-router';
import Icon from '@/components/Icon';
import { colors, fonts } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.slate,
        tabBarStyle: { backgroundColor: colors.snow, borderTopColor: colors.frost },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
        sceneStyle: { backgroundColor: colors.snow },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Browse', tabBarIcon: ({ color }) => <Icon name="search" color={color} /> }} />
      <Tabs.Screen name="sell" options={{ title: 'Sell', tabBarIcon: ({ color }) => <Icon name="tag" color={color} /> }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: ({ color }) => <Icon name="box" color={color} /> }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: ({ color }) => <Icon name="user" color={color} /> }} />
    </Tabs>
  );
}
