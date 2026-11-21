import { Link } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { api, type StaffEvent } from '@/api';
import { Card, ErrorState, Loading } from '@/components/ui';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

const PHASE_COLOR: Record<StaffEvent['phase'], string> = {
  draft: colors.textMuted,
  active: colors.success,
  upcoming: colors.info,
  completed: colors.textMuted,
  cancelled: colors.danger,
};

// Stats are a separate endpoint; staff are assigned to a handful of events.
async function loadEvents() {
  const events = await api.listEvents();
  const stats = await Promise.all(events.map((e) => api.getStats(e.id)));
  return events.map((event, i) => ({ ...event, stats: stats[i] }));
}

export default function EventsScreen() {
  const { t, formatDateTime } = useI18n();
  const { data, error, isLoading, isRefreshing, refresh } = useApiQuery(loadEvents, [], { pollMs: 30_000 });

  if (isLoading) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  return (
    <FlatList
      data={data ?? []}
      keyExtractor={(e) => e.id}
      contentContainerStyle={styles.list}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      ListEmptyComponent={<Text style={styles.empty}>{t('ci.events.empty')}</Text>}
      renderItem={({ item }) => (
        <Link href={{ pathname: '/checkin/events/[eventId]', params: { eventId: item.id } }} asChild>
          <Pressable accessibilityRole="button">
            <Card style={styles.card}>
              <Text style={[styles.status, { color: PHASE_COLOR[item.phase] }]}>
                ● {t(`ci.events.status.${item.phase}`)}
              </Text>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.meta}>
                {formatDateTime(item.starts_at, item.timezone)} · {item.venue_name}
              </Text>
              <View style={styles.statsRow}>
                <Text style={styles.stat}>
                  {t('ci.event.checkedIn')}: <Text style={styles.statValue}>{item.stats.checked_in}</Text> /{' '}
                  {item.stats.registered}
                </Text>
              </View>
            </Card>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md },
  card: { gap: space.xs },
  status: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontSize: 14, color: colors.textMuted },
  statsRow: { marginTop: space.sm },
  stat: { fontSize: 14, color: colors.textMuted },
  statValue: { color: colors.text, fontWeight: '700' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: space.xxl, fontSize: 15 },
});
