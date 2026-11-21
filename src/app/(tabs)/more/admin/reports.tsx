import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { platform, type ReportStatus } from '@/api/platform';
import { Badge, Empty, ErrorBox, Pager, Screen, Select, kitStyles } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { AdminGate } from '@/features/admin/components';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

const LIMIT = 25;
const REPORT_TONE: Record<ReportStatus, 'warning' | 'success' | 'neutral'> = {
  open: 'warning',
  reviewed: 'success',
  dismissed: 'neutral',
};

function AdminReports() {
  const { t, dateTime } = useI18n();
  const [status, setStatus] = useState<ReportStatus | ''>('open');
  const [offset, setOffset] = useState(0);
  const { data, error, reload, setData, isRefreshing } = useLoad(
    () => platform.adminReports({ report_status: status || undefined, limit: LIMIT, offset }),
    JSON.stringify([status, offset]),
  );
  const [actionError, setActionError] = useState<unknown>(null);
  const setReport = async (id: string, s: ReportStatus) => {
    setActionError(null);
    try {
      const updated = await platform.updateReport(id, s);
      if (data) setData({ ...data, items: data.items.map((x) => (x.id === id ? updated : x)) });
    } catch (e) {
      setActionError(e);
    }
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Select
        label={t('org.status')}
        value={status}
        options={[
          { value: '', label: t('org.all') },
          ...(['open', 'reviewed', 'dismissed'] as const).map((s) => ({ value: s, label: t(`reportStatus.${s}`) })),
        ]}
        onChange={(v) => {
          setStatus(v as ReportStatus | '');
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
          {data.items.map((r) => (
            <View key={r.id} style={[kitStyles.card, styles.card]}>
              <Link href={{ pathname: '/events/[eventId]', params: { eventId: r.event_id } }} withAnchor asChild>
                <Text accessibilityRole="link" style={styles.title}>
                  {r.event_title}
                </Text>
              </Link>
              <Badge tone={REPORT_TONE[r.status]}>{t(`reportStatus.${r.status}`)}</Badge>
              <Text style={styles.reason}>{r.reason}</Text>
              <Text style={styles.meta}>
                {r.reporter_email} · {dateTime(r.created_at, 'Asia/Almaty')}
              </Text>
              {r.status === 'open' && (
                <View style={styles.actions}>
                  <Button
                    title={t('admin.markReviewed')}
                    variant="secondary"
                    style={styles.action}
                    onPress={() => setReport(r.id, 'reviewed')}
                  />
                  <Button
                    title={t('admin.dismiss')}
                    variant="secondary"
                    style={styles.action}
                    onPress={() => setReport(r.id, 'dismissed')}
                  />
                </View>
              )}
            </View>
          ))}
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

export default function AdminReportsScreen() {
  return (
    <AdminGate>
      <AdminReports />
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  title: { fontSize: 16, fontWeight: '700', color: colors.primary, paddingVertical: space.xs },
  reason: { fontSize: 15, color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1 },
});
