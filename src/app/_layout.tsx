import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Appearance } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, isStaff, useAuth } from '@/auth';
import { Loading } from '@/components/ui';
import { I18nProvider, useI18n } from '@/i18n';
import { colors } from '@/theme';

// The UI is designed light-only (app.json userInterfaceStyle), but Expo Go
// ignores that setting: native pickers, alerts and keyboards would follow a
// dark system theme and draw white text on our white screens.
Appearance.setColorScheme('light');

function RootNavigator() {
  const { user, isLoading } = useAuth();
  const { t } = useI18n();
  if (isLoading) return <Loading />;

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Sign-in is only for signed-out users and closes itself once signed in. */}
      <Stack.Protected guard={!user}>
        <Stack.Screen name="auth/login" options={{ title: t('auth.loginTitle'), presentation: 'modal' }} />
      </Stack.Protected>
      {/* Like the website, these stay reachable when signed in: registration signs the
          user in and then shows "check your email"; reset/verify come from email links. */}
      <Stack.Screen name="auth/register" options={{ title: t('auth.registerTitle'), presentation: 'modal' }} />
      <Stack.Screen name="auth/forgot-password" options={{ title: t('auth.forgotTitle'), presentation: 'modal' }} />
      <Stack.Screen name="auth/reset-password" options={{ title: t('auth.resetTitle'), presentation: 'modal' }} />
      <Stack.Screen name="auth/verify-email" options={{ title: t('auth.verifying'), presentation: 'modal' }} />
      {/* Support cases open over any tab (event, order, organizer section, More) and go back there. */}
      <Stack.Screen name="support/new" options={{ title: t('support.new') }} />
      <Stack.Screen name="support/[caseId]" options={{ title: t('support.title') }} />
      {/* The scanner covers the tab bar; only organizers and event admins can scan.
          Attendee search and details opened from it stay inside the scanner flow. */}
      <Stack.Protected guard={isStaff(user)}>
        <Stack.Screen name="scan/[eventId]/index" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen
          name="scan/[eventId]/result"
          options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen
          name="scan/[eventId]/attendees"
          options={{ title: t('ci.attendees.title'), headerTransparent: false }}
        />
        <Stack.Screen name="scan/[eventId]/attendee/[ticketId]" options={{ title: '' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
