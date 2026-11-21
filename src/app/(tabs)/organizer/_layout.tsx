import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasRole, useAuth } from '@/auth';
import { RequireAuth } from '@/components/kit';
import { BecomeOrganizerPage } from '@/features/organizer/ProfileForm';
import { useI18n } from '@/i18n';
import { colors, stackScreenOptions } from '@/theme';

// Screens opened from another tab or a link keep this tab's list underneath.
export const unstable_settings = { initialRouteName: 'index' };

// Web RequireAuth + RequireOrganizer: organizer screens need the organizer
// role, which the backend grants when the user saves an organizer profile.
export default function OrganizerLayout() {
  const { t } = useI18n();
  const { user } = useAuth();

  if (!user || !hasRole(user, 'organizer'))
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
        <RequireAuth>
          <BecomeOrganizerPage />
        </RequireAuth>
      </SafeAreaView>
    );

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('org.title') }} />
      <Stack.Screen name="profile" options={{ title: t('org.profile.title') }} />
      <Stack.Screen name="new" options={{ title: t('org.event.create') }} />
      {/* Has its own stack: loads the event once for all its sections. */}
      <Stack.Screen name="[eventId]" options={{ headerShown: false }} />
    </Stack>
  );
}
