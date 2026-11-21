import { router } from 'expo-router';

import { platform } from '@/api/platform';
import { Muted, Screen } from '@/components/kit';
import { EventForm } from '@/features/organizer/EventForm';
import { useI18n } from '@/i18n';

// Web NewEventPage: the event is created as a draft, then its ticket types are set up.
export default function NewEventScreen() {
  const { t } = useI18n();
  return (
    <Screen>
      <Muted>{t('org.event.createHint')}</Muted>
      <EventForm
        submitLabel={t('org.event.createSubmit')}
        onSubmit={async (body) => {
          const event = await platform.createEvent(body);
          // Anchor: the event's overview (publish etc.) sits under its tickets screen.
          router.replace(
            { pathname: '/organizer/[eventId]/tickets', params: { eventId: event.id } },
            { withAnchor: true },
          );
        }}
      />
    </Screen>
  );
}
