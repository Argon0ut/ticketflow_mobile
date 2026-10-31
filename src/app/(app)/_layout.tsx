import { Link, Stack } from 'expo-router';
import { Text } from 'react-native';

import { useI18n } from '@/i18n';
import { colors } from '@/theme';

export default function AppLayout() {
  const { t } = useI18n();
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: t('events.title'),
          headerRight: () => (
            <Link href="/settings" accessibilityLabel={t('settings.title')}>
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
    </Stack>
  );
}
