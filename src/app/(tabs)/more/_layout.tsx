import { Stack } from 'expo-router';

import { useI18n } from '@/i18n';
import { stackScreenOptions } from '@/theme';

// Screens opened from another tab or a link keep this tab's list underneath.
export const unstable_settings = { initialRouteName: 'index' };

export default function MoreLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('tab.more') }} />
      <Stack.Screen name="notifications" options={{ title: t('notif.title') }} />
      <Stack.Screen name="settings" options={{ title: t('ci.settings.title') }} />
      <Stack.Screen name="support/index" options={{ title: t('support.title') }} />
      <Stack.Screen name="admin/index" options={{ title: t('admin.title') }} />
      <Stack.Screen name="admin/users" options={{ title: t('admin.users') }} />
      <Stack.Screen name="admin/events" options={{ title: t('nav.events') }} />
      <Stack.Screen name="admin/reports" options={{ title: t('admin.reports') }} />
      <Stack.Screen name="admin/orders" options={{ title: t('org.tab.orders') }} />
      <Stack.Screen name="admin/campaigns" options={{ title: t('org.tab.campaigns') }} />
    </Stack>
  );
}
