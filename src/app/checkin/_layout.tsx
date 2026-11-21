import { Link, Stack } from 'expo-router';
import { Text } from 'react-native';

import { useAuth } from '@/auth';
import { Loading } from '@/components/ui';
import { useI18n } from '@/i18n';
import { colors } from '@/theme';

// Event staff sign in here; the website tab keeps its own session, since the
// backend rotates refresh tokens and two holders of one token would sign each other out.
export default function CheckInLayout() {
  const { t } = useI18n();
  const { user, isLoading } = useAuth();
  if (isLoading) return <Loading />;

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Protected guard={!user}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen
          name="index"
          options={{
            title: t('events.title'),
            headerRight: () => (
              <Link href="/checkin/settings" accessibilityLabel={t('settings.title')}>
                <Text style={{ color: colors.primary, fontSize: 16 }}>{t('settings.title')}</Text>
              </Link>
            ),
          }}
        />
        <Stack.Screen name="settings" options={{ title: t('settings.title'), presentation: 'modal' }} />
        <Stack.Screen name="events/[eventId]/index" options={{ title: '' }} />
        <Stack.Screen name="events/[eventId]/scan" options={{ headerShown: false }} />
        <Stack.Screen
          name="events/[eventId]/result"
          options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen
          name="events/[eventId]/attendees"
          // The search field sits above the list, so the header must not overlay it.
          options={{ title: t('attendees.title'), headerTransparent: false }}
        />
        <Stack.Screen name="events/[eventId]/attendee/[ticketId]" options={{ title: '' }} />
      </Stack.Protected>
    </Stack>
  );
}
