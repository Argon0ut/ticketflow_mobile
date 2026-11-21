import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { platform, type CaseStatus } from '@/api/platform';
import { Empty, ErrorBox, Pager, Screen, Select } from '@/components/kit';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { CaseList } from '@/features/support/CaseList';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { CASE_STATUSES } from '@/lib/labels';
import { colors } from '@/theme';

const LIMIT = 20;

// Attendee support cases about this event, handled by the organizer's team.
export default function EventSupportScreen() {
  const { t } = useI18n();
  const { event } = useManagedEvent();
  const [status, setStatus] = useState<CaseStatus | ''>('');
  const [offset, setOffset] = useState(0);
  const { data, error, isRefreshing, reload } = useLoad(
    () => platform.cases({ scope: 'all', event_id: event.id, case_status: status || undefined, limit: LIMIT, offset }),
    JSON.stringify([event.id, status, offset]),
  );

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Select
        label={t('org.status')}
        value={status}
        options={[{ value: '', label: t('org.all') }, ...CASE_STATUSES.map((s) => ({ value: s, label: t(`caseStatus.${s}`) }))]}
        onChange={(v) => (setStatus(v as CaseStatus | ''), setOffset(0))}
      />
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : data.items.length === 0 ? (
        <Empty>{t('support.none')}</Empty>
      ) : (
        <>
          <CaseList cases={data.items} />
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}
