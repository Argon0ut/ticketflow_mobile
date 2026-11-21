import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { Button, Card, ErrorState, Loading } from '@/components/ui';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

export default function EventDashboardScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { t, formatDateTime, formatTime } = useI18n();
  const { data, error, isLoading, isRefreshing, refresh, updatedAt } = useApiQuery(
    async () => {
      const [event, stats] = await Promise.all([api.getEvent(eventId), api.getStats(eventId)]);
      return { event, stats };
    },
    [eventId],
    { pollMs: 10_000 },
  );

  if (isLoading) return <Loading />;
  if (!data) return error ? <ErrorState error={error} onRetry={refresh} /> : null;

  const { event, stats } = data;
  const { registered, checked_in, remaining } = stats;
  const pct = Math.round(stats.check_in_percentage);
  const cancelled = event.phase === 'cancelled';

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
    >
      <Stack.Screen options={{ title: event.title }} />

      <View>
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.meta}>{formatDateTime(event.starts_at, event.timezone)}</Text>
        <Text style={styles.meta}>
          {event.venue_name}, {event.venue_address}, {event.venue_city}
        </Text>
      </View>

      {cancelled && (
        <Text style={styles.banner} accessibilityRole="alert">
          {t('event.cancelledBanner')}
        </Text>
      )}

      <Card style={styles.statsCard}>
        <View
          accessible
          accessibilityLabel={`${t('event.checkedIn')} ${checked_in} / ${registered}, ${pct}%`}
          style={styles.bigRow}
        >
          <Text style={styles.big}>{checked_in}</Text>
          <Text style={styles.bigOf}>/ {registered}</Text>
          {/* Nobody in yet is not a success: grey until the first check-in. */}
          <Text style={[styles.pct, pct === 0 && { color: colors.textMuted }]}>{pct}%</Text>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${pct}%` }]} />
        </View>
        <View style={styles.statsRow}>
          <Stat label={t('event.checkedIn')} value={checked_in} />
          <Stat label={t('event.remaining')} value={remaining} />
          <Stat label={t('event.registered')} value={registered} />
        </View>
        {updatedAt && (
          <Text style={[styles.updated, error && { color: colors.danger }]}>
            {error ? t(`error.${error.code}`) : t('event.updated', { time: formatTime(updatedAt.toISOString()) })}
          </Text>
        )}
      </Card>

      <Link href={{ pathname: '/checkin/events/[eventId]/scan', params: { eventId } }} asChild>
        <Button title={t('event.scan')} disabled={cancelled} style={styles.scanButton} />
      </Link>
      <Link href={{ pathname: '/checkin/events/[eventId]/attendees', params: { eventId } }} asChild>
        <Button title={t('event.search')} variant="secondary" />
      </Link>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.lg },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: space.xs },
  meta: { fontSize: 15, color: colors.textMuted },
  banner: {
    backgroundColor: colors.danger,
    color: colors.primaryText,
    padding: space.md,
    borderRadius: radius.md,
    fontWeight: '600',
  },
  statsCard: { gap: space.md },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  big: { fontSize: 48, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  bigOf: { fontSize: 22, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  pct: { marginLeft: 'auto', fontSize: 22, fontWeight: '700', color: colors.success, fontVariant: ['tabular-nums'] },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.success },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  updated: { fontSize: 12, color: colors.textMuted, textAlign: 'right' },
  scanButton: { minHeight: 64 },
});
