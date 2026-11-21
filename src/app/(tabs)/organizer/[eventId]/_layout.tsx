import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { platform } from '@/api/platform';
import { ErrorBox } from '@/components/kit';
import { Centered, Loading } from '@/components/ui';
import { ManagedEventProvider } from '@/features/organizer/managedEvent';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space, stackScreenOptions } from '@/theme';

// Deep links and "create event" land on a section; keep the overview under it.
export const unstable_settings = { initialRouteName: 'index' };

// Loads the organizer event once for all its sections (web EventManageLayout).
export default function ManagedEventLayout() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { t } = useI18n();
  const { data: event, error, reload, setData } = useLoad(() => platform.organizerEvent(eventId), eventId);

  if (!event)
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
        {/* No navigator yet, so no header: give the web's "← org.title" link. */}
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ padding: space.lg }} hitSlop={8}>
          <Text style={{ color: colors.primary, fontSize: 16 }}>← {t('org.title')}</Text>
        </Pressable>
        {error ? (
          <Centered>
            <ErrorBox error={error} onRetry={reload} />
          </Centered>
        ) : (
          <Loading />
        )}
      </SafeAreaView>
    );

  return (
    <ManagedEventProvider value={{ event, setEvent: setData, reload }}>
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="index" options={{ title: event.title }} />
        <Stack.Screen name="tickets" options={{ title: t('org.tab.tickets') }} />
        <Stack.Screen name="attendees" options={{ title: t('org.tab.attendees') }} />
        <Stack.Screen name="orders" options={{ title: t('org.tab.orders') }} />
        <Stack.Screen name="staff" options={{ title: t('org.tab.staff') }} />
        <Stack.Screen name="campaigns" options={{ title: t('org.tab.campaigns') }} />
        <Stack.Screen name="analytics" options={{ title: t('org.tab.analytics') }} />
        <Stack.Screen name="history" options={{ title: t('org.tab.history') }} />
        <Stack.Screen name="support" options={{ title: t('org.tab.support') }} />
      </Stack>
    </ManagedEventProvider>
  );
}
