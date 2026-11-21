import { Link } from 'expo-router';
import { useState } from 'react';

import { platform, type CaseStatus } from '@/api/platform';
import { hasRole, useAuth } from '@/auth';
import { Empty, ErrorBox, Pager, RequireAuth, Screen, Segments, Select } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { CaseList } from '@/features/support/CaseList';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { CASE_STATUSES } from '@/lib/labels';

const LIMIT = 20;

function SupportList() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isStaff = hasRole(user, 'organizer') || hasRole(user, 'platform_admin');
  const [scope, setScope] = useState<'mine' | 'handling'>('mine');
  const [status, setStatus] = useState<CaseStatus | ''>('');
  const [offset, setOffset] = useState(0);
  const { data, error, reload, isRefreshing } = useLoad(
    () => platform.cases({ scope, case_status: status || undefined, limit: LIMIT, offset }),
    JSON.stringify([scope, status, offset]),
  );

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Link href="/support/new" asChild>
        <Button title={`+ ${t('support.new')}`} />
      </Link>
      {isStaff && (
        <Segments<'mine' | 'handling'>
          items={(['mine', 'handling'] as const).map((s) => ({ key: s, label: t(`support.scope.${s}`) }))}
          value={scope}
          onChange={(s) => {
            setScope(s);
            setOffset(0);
          }}
        />
      )}
      <Select
        label={t('org.status')}
        value={status}
        options={[
          { value: '', label: t('org.all') },
          ...CASE_STATUSES.map((s) => ({ value: s, label: t(`caseStatus.${s}`) })),
        ]}
        onChange={(v) => {
          setStatus(v as CaseStatus | '');
          setOffset(0);
        }}
      />
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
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

export default function SupportListScreen() {
  return (
    <RequireAuth>
      <SupportList />
    </RequireAuth>
  );
}
