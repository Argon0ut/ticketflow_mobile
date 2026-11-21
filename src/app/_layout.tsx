import Ionicons from '@expo/vector-icons/Ionicons';
import { useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth';
import { I18nProvider, useI18n } from '@/i18n';
import { colors, type IconName } from '@/theme';

// The scanner and its result fill the screen.
const FULL_SCREEN_ROUTES = new Set<string>(['scan', 'result']);

// The selected tab shows the filled icon in the tint color, the others the grey outline.
function TabIcon({ name, outline, focused }: { name: IconName; outline: IconName; focused: boolean }) {
  return <Ionicons name={focused ? name : outline} size={24} color={focused ? colors.primary : colors.textMuted} />;
}

// Two sections: the website for attendees, organizers and admins (WebView), and
// the native check-in app for event staff (SRS 4.8).
function RootTabs() {
  const { t } = useI18n();
  const segments = useSegments();
  const fullScreen = segments.some((s) => FULL_SCREEN_ROUTES.has(s));

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: fullScreen ? { display: 'none' } : undefined,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.website'), tabBarIcon: ({ focused }) => <TabIcon name="ticket" outline="ticket-outline" focused={focused} /> }}
      />
      <Tabs.Screen
        name="checkin"
        options={{ title: t('tabs.checkin'), tabBarIcon: ({ focused }) => <TabIcon name="scan" outline="scan-outline" focused={focused} /> }}
      />
    </Tabs>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootTabs />
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
