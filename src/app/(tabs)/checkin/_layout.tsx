import { Stack } from 'expo-router';

import { useI18n } from '@/i18n';
import { stackScreenOptions } from '@/theme';

// Screens opened from another tab or a link keep this tab's list underneath.
export const unstable_settings = { initialRouteName: 'index' };

export default function CheckinLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('ci.events.title') }} />
      <Stack.Screen name="events/[eventId]/index" options={{ title: '' }} />
      <Stack.Screen
        name="events/[eventId]/attendees"
        // The search field sits above the list, so the header must not overlay it.
        options={{ title: t('ci.attendees.title'), headerTransparent: false }}
      />
      <Stack.Screen name="events/[eventId]/attendee/[ticketId]" options={{ title: '' }} />
    </Stack>
  );
}
