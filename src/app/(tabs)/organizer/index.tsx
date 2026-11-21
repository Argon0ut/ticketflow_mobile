import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { platform, type PlatformEventPhase } from '@/api/platform';
import { Badge, Empty, ErrorBox, LinkRow, Pager, Row, Screen } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { PHASE_TONE, PHASES } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

const LIMIT = 20;

// Organizer dashboard (web OrganizerHomePage): events grouped as Upcoming /
// Active / Completed / Cancelled (SRS 4.16) plus drafts.
export default function OrganizerHomeScreen() {
  const { t, dateTime } = useI18n();
  const [phase, setPhase] = useState<PlatformEventPhase | ''>('');
  const [offset, setOffset] = useState(0);
  const dashboard = useLoad(() => platform.organizerDashboard(), 'dashboard');
  const events = useLoad(
    () => platform.organizerEvents({ phase: phase || undefined, limit: LIMIT, offset }),
    `${phase}:${offset}`,
  );
  const counts = dashboard.data?.counts ?? {};

  return (
    <Screen
      refreshing={dashboard.isRefreshing || events.isRefreshing}
      onRefresh={() => {
        dashboard.reload();
        events.reload();
      }}
    >
      <Row>
        <Link href="/organizer/profile" asChild>
          <Button title={t('org.profile.title')} variant="secondary" style={styles.flex} />
        </Link>
        <Link href="/organizer/new" asChild>
          <Button title={`+ ${t('org.event.create')}`} style={styles.flex} />
        </Link>
      </Row>

      <View style={styles.phases}>
        {PHASES.map((p) => {
          const active = phase === p;
          return (
            <Pressable
              key={p}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${t(`phase.${p}`)}: ${counts[p] ?? 0}`}
              onPress={() => {
                setPhase(active ? '' : p);
                setOffset(0);
              }}
              style={({ pressed }) => [styles.phase, active && styles.phaseActive, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.muted}>{t(`phase.${p}`)}</Text>
              <Text style={styles.count}>{counts[p] ?? 0}</Text>
            </Pressable>
          );
        })}
      </View>

      {dashboard.data && dashboard.data.events.length > 0 && !phase && (
        <View style={{ gap: space.md }}>
          {dashboard.data.events.slice(0, 3).map((e) => (
            <LinkRow key={e.id} href={{ pathname: '/organizer/[eventId]', params: { eventId: e.id } }}>
              <Text style={styles.muted} numberOfLines={1}>
                {e.title}
              </Text>
              <Text style={styles.count}>{e.tickets_sold}</Text>
              <Text style={styles.hint}>
                {t('org.checkedIn')}: {e.checked_in} · {t(`phase.${e.phase}`)}
              </Text>
            </LinkRow>
          ))}
        </View>
      )}

      {events.error ? (
        <ErrorBox error={events.error} onRetry={events.reload} />
      ) : !events.data ? (
        <Loading />
      ) : events.data.items.length === 0 ? (
        <Empty>{t('org.noEvents')}</Empty>
      ) : (
        <>
          <View style={{ gap: space.sm }}>
            {events.data.items.map((e) => (
              <LinkRow key={e.id} href={{ pathname: '/organizer/[eventId]', params: { eventId: e.id } }}>
                <Row>
                  <View style={styles.flex}>
                    <Text style={styles.title} numberOfLines={1}>
                      {e.title}
                    </Text>
                    <Text style={styles.muted}>
                      {dateTime(e.starts_at, e.timezone)} · {e.venue_city}
                    </Text>
                  </View>
                  <Badge tone={PHASE_TONE[e.phase]}>{t(`phase.${e.phase}`)}</Badge>
                </Row>
              </LinkRow>
            ))}
          </View>
          <Pager total={events.data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  phases: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  phase: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: space.md,
    gap: 2,
  },
  phaseActive: { borderColor: colors.primary, backgroundColor: '#EEF2FF' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  hint: { fontSize: 12, color: colors.textMuted },
  count: { fontSize: 22, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
});
