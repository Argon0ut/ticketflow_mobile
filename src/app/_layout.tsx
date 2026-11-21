import { useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text, type ColorValue } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth';
import { I18nProvider, useI18n } from '@/i18n';
import { colors } from '@/theme';

// The scanner and its result fill the screen.
const FULL_SCREEN_ROUTES = new Set<string>(['scan', 'result']);

function TabIcon({ glyph, color }: { glyph: string; color: ColorValue }) {
  return <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;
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
        options={{ title: t('tabs.website'), tabBarIcon: ({ color }) => <TabIcon glyph="⌂" color={color} /> }}
      />
      <Tabs.Screen
        name="checkin"
        options={{ title: t('tabs.checkin'), tabBarIcon: ({ color }) => <TabIcon glyph="✓" color={color} /> }}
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
