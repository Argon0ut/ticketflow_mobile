import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { platform, type AdminEvent } from '@/api/platform';
import { Badge, Checkbox, ConfirmAction, Empty, ErrorBox, Pager, Screen, kitStyles } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { AdminGate, SearchBox } from '@/features/admin/components';
import { useDebounced } from '@/hooks/useDebounced';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { PHASE_TONE } from '@/lib/labels';
import { colors, space } from '@/theme';

const LIMIT = 25;

function AdminEvents() {
  const { t, dateTime } = useI18n();
  const [q, setQ] = useDebounced('');
  const [reported, setReported] = useState(false);
  const [suspended, setSuspended] = useState(false);
  const [offset, setOffset] = useState(0);
  const { data, error, reload, setData, isRefreshing } = useLoad(
    () =>
      platform.adminEvents({
        q: q || undefined,
        reported: reported || undefined,
        suspended: suspended || undefined,
        limit: LIMIT,
        offset,
      }),
    JSON.stringify([q, reported, suspended, offset]),
  );
  const [actionError, setActionError] = useState<unknown>(null);
  const replace = (e: AdminEvent) => {
    if (data) setData({ ...data, items: data.items.map((x) => (x.id === e.id ? e : x)) });
  };

  const unsuspend = async (e: AdminEvent) => {
    setActionError(null);
    try {
      replace(await platform.unsuspendEvent(e.id));
    } catch (err) {
      setActionError(err);
    }
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <SearchBox
        onChange={(v) => {
          setQ(v);
          setOffset(0);
        }}
      />
      <Checkbox
        label={t('admin.onlyReported')}
        checked={reported}
        onChange={(v) => {
          setReported(v);
          setOffset(0);
        }}
      />
      <Checkbox
        label={t('admin.onlySuspended')}
        checked={suspended}
        onChange={(v) => {
          setSuspended(v);
          setOffset(0);
        }}
      />
      {actionError !== null && <ErrorBox error={actionError} />}
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>{t('admin.noResults')}</Empty>
      ) : (
        <>
          {data.items.map((e) => (
            <View key={e.id} style={[kitStyles.card, styles.card]}>
              <Link href={{ pathname: '/events/[eventId]', params: { eventId: e.id } }} withAnchor asChild>
                <Text accessibilityRole="link" style={styles.title}>
                  {e.title}
                </Text>
              </Link>
              <View style={styles.badges}>
                <Badge tone={PHASE_TONE[e.phase]}>{t(`phase.${e.phase}`)}</Badge>
                {e.is_suspended && <Badge tone="danger">{t('admin.suspended')}</Badge>}
                {e.open_reports > 0 && <Badge tone="warning">{t('admin.reportsCount', { n: e.open_reports })}</Badge>}
              </View>
              <Text style={styles.muted}>
                {dateTime(e.starts_at, e.timezone)} · {e.venue_city} · {e.organizer_email} · {t('org.registered')}:{' '}
                {e.registered}
              </Text>
              {e.suspended_reason && <Text style={styles.reason}>{e.suspended_reason}</Text>}
              {e.is_suspended ? (
                <Button title={t('admin.unsuspend')} variant="secondary" onPress={() => unsuspend(e)} />
              ) : (
                <ConfirmAction
                  label={t('admin.suspend')}
                  title={t('admin.suspendEvent', { name: e.title })}
                  description={t('admin.suspendEventBody')}
                  reasonLabel={t('org.reason')}
                  reasonRequired
                  onConfirm={async (reason) => replace(await platform.suspendEvent(e.id, reason))}
                />
              )}
            </View>
          ))}
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

export default function AdminEventsScreen() {
  return (
    <AdminGate>
      <AdminEvents />
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  title: { fontSize: 16, fontWeight: '700', color: colors.primary, paddingVertical: space.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  muted: { fontSize: 14, color: colors.textMuted },
  reason: { fontSize: 12, color: colors.danger },
});
