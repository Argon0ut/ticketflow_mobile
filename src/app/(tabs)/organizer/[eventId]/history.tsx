import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { DateTimeField, Empty, ErrorBox, Pager, Screen, Select } from '@/components/kit';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useLoad } from '@/hooks/useLoad';
import { useI18n, type MessageKey } from '@/i18n';
import { HISTORY_ACTIONS } from '@/lib/labels';
import { colors, space } from '@/theme';

const LIMIT = 50;

// Read-only activity timeline (SRS 4.16).
export default function HistoryScreen() {
  const { t, dateTime } = useI18n();
  const { event } = useManagedEvent();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [action, setAction] = useState('');
  const [offset, setOffset] = useState(0);
  const { data, error, isRefreshing, reload } = useLoad(
    () =>
      platform.history(event.id, {
        date_from: from || undefined,
        date_to: to || undefined,
        action: action || undefined,
        limit: LIMIT,
        offset,
      }),
    JSON.stringify([event.id, from, to, action, offset]),
  );
  const label = (a: string) => {
    const key = `action.${a}` as MessageKey;
    return (HISTORY_ACTIONS as readonly string[]).includes(a) ? t(key) : a;
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <DateTimeField label={t('org.dateFrom')} dateOnly clearable value={from} onChange={(v) => (setFrom(v), setOffset(0))} />
      <DateTimeField label={t('org.dateTo')} dateOnly clearable value={to} onChange={(v) => (setTo(v), setOffset(0))} />
      <Select
        label={t('org.activity')}
        value={action}
        options={[{ value: '', label: t('org.all') }, ...HISTORY_ACTIONS.map((a) => ({ value: a, label: label(a) }))]}
        onChange={(v) => (setAction(v), setOffset(0))}
      />
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : data.items.length === 0 ? (
        <Empty>{t('org.noHistory')}</Empty>
      ) : (
        <>
          <View style={styles.timeline}>
            {data.items.map((h) => (
              <View key={h.id} style={styles.entry}>
                <View style={styles.dot} />
                <Text style={styles.text}>
                  <Text style={styles.action}>{label(h.action)}</Text> · {h.description}
                </Text>
                <Text style={styles.meta}>
                  {dateTime(h.created_at, event.timezone)}
                  {h.actor_name && ` · ${h.actor_name}`}
                </Text>
              </View>
            ))}
          </View>
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  timeline: { borderLeftWidth: 2, borderLeftColor: colors.border, paddingLeft: space.lg, gap: space.md, marginLeft: space.xs },
  entry: { gap: 2 },
  dot: {
    position: 'absolute',
    left: -space.lg - 6,
    top: 5,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  text: { fontSize: 14, color: colors.text },
  action: { fontWeight: '700' },
  meta: { fontSize: 12, color: colors.textMuted },
});
