import { Stack } from 'expo-router';

import { useI18n } from '@/i18n';
import { stackScreenOptions } from '@/theme';

// An order opened right after registration (or from a link) keeps the order
// list underneath it.
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsTicketsLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('my.title') }} />
      <Stack.Screen name="[orderId]" options={{ title: '' }} />
    </Stack>
  );
}
