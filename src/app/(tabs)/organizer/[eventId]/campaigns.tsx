import { View } from 'react-native';

import { platform, type Campaign } from '@/api/platform';
import { Empty, ErrorBox, H2, Screen } from '@/components/kit';
import { Card, Loading } from '@/components/ui';
import { CampaignCard } from '@/features/organizer-sections/CampaignCard';
import { CampaignForm } from '@/features/organizer-sections/CampaignForm';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { space } from '@/theme';

// Promo codes with Campaign QR codes (SRS 4.14). The server validates every
// redemption; this screen only configures campaigns and shows their results.
export default function CampaignsScreen() {
  const { t } = useI18n();
  const { event } = useManagedEvent();
  const { data, error, isRefreshing, reload, setData } = useLoad(() => platform.campaigns(event.id), event.id);

  const replace = (c: Campaign) => {
    if (data) setData(data.map((x) => (x.id === c.id ? c : x)));
  };

  if (error)
    return (
      <Screen>
        <ErrorBox error={error} onRetry={reload} />
      </Screen>
    );
  if (!data) return <Loading />;

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      {data.length === 0 ? (
        <Empty>{t('org.promo.none')}</Empty>
      ) : (
        data.map((c) => <CampaignCard key={c.id} campaign={c} onChange={replace} />)
      )}
      <Card>
        <View style={{ gap: space.md }}>
          <H2>{t('org.promo.create')}</H2>
          <CampaignForm onCreated={(c) => setData([c, ...data])} />
        </View>
      </Card>
    </Screen>
  );
}
