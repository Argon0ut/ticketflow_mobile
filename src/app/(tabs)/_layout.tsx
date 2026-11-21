import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';

import { isStaff, useAuth } from '@/auth';
import { UnreadProvider, useUnread } from '@/features/support/unread';
import { useI18n } from '@/i18n';
import { colors } from '@/theme';

const icon = (glyph: string) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ fontSize: 20, color }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  return (
    <UnreadProvider>
      <TabsNavigator />
    </UnreadProvider>
  );
}

function TabsNavigator() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { unread } = useUnread();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tabs.Screen name="events" options={{ title: t('nav.events'), tabBarIcon: icon('◎') }} />
      <Tabs.Screen name="tickets" options={{ title: t('nav.myTickets'), tabBarIcon: icon('▤') }} />
      <Tabs.Screen name="organizer" options={{ title: t('nav.organizer'), tabBarIcon: icon('▦') }} />
      <Tabs.Screen
        name="checkin"
        options={{ title: t('tab.checkin'), tabBarIcon: icon('⌗'), href: isStaff(user) ? undefined : null }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('tab.more'),
          tabBarIcon: icon('☰'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
        }}
      />
    </Tabs>
  );
}
