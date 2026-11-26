import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { isStaff, useAuth } from '@/auth';
import { UnreadProvider, useUnread } from '@/features/support/unread';
import { useI18n } from '@/i18n';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Filled icon for the active tab, outline for the others (iOS convention).
const icon = (name: string) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={(focused ? name : `${name}-outline`) as IconName} size={size} color={color as string} />;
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
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="events" options={{ title: t('nav.events'), tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="tickets" options={{ title: t('nav.myTickets'), tabBarIcon: icon('ticket') }} />
      <Tabs.Screen name="organizer" options={{ title: t('nav.organizer'), tabBarIcon: icon('briefcase') }} />
      <Tabs.Screen
        name="checkin"
        options={{ title: t('tab.checkin'), tabBarIcon: icon('qr-code'), href: isStaff(user) ? undefined : null }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('tab.more'),
          tabBarIcon: icon('ellipsis-horizontal-circle'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
        }}
      />
    </Tabs>
  );
}
