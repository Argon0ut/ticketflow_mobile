import { ApiError } from '@/api';
import { platform } from '@/api/platform';
import { ErrorBox, Screen } from '@/components/kit';
import { Card, Loading } from '@/components/ui';
import { ProfileForm } from '@/features/organizer/ProfileForm';
import { useLoad } from '@/hooks/useLoad';

// Web OrganizerProfilePage.
export default function OrganizerProfileScreen() {
  // 404 means "no profile yet": show an empty form.
  const { data, error, isLoading, reload } = useLoad(
    () =>
      platform
        .organizerProfile()
        .catch((e: unknown) => (e instanceof ApiError && e.code === 'not_found' ? null : Promise.reject(e))),
    'profile',
  );
  if (error)
    return (
      <Screen>
        <ErrorBox error={error} onRetry={reload} />
      </Screen>
    );
  if (isLoading) return <Loading />;
  return (
    <Screen>
      <Card>
        <ProfileForm initial={data ?? {}} onSaved={async () => reload()} />
      </Card>
    </Screen>
  );
}
