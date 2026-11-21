import { Stack } from 'expo-router';

import { useI18n } from '@/i18n';
import { stackScreenOptions } from '@/theme';

// Deep links (Campaign QR, shared event links) open the event with the list
// underneath, so the back button leads to all events (web "← event.back").
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsEventsLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('events.title') }} />
      <Stack.Screen name="[eventId]" options={{ title: '' }} />
    </Stack>
  );
}
