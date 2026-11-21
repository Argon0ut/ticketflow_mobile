import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { getLastResult } from '@/scan/lastResult';
import { colors, outcomeStyle, radius, space } from '@/theme';

export default function ScanResultScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const router = useRouter();
  const { t, formatTime } = useI18n();
  const result = getLastResult();

  const title = result ? t(`ci.result.${result.result}`) : '';
  useEffect(() => {
    if (title) AccessibilityInfo.announceForAccessibility(title);
  }, [title]);

  if (!result) return <Redirect href={{ pathname: '/scan/[eventId]', params: { eventId } }} />;

  const { result: outcome, ticket, previous_check_in, stats } = result;
  const style = outcomeStyle[outcome];
  const body =
    outcome === 'already_used' && previous_check_in
      ? t('ci.result.already_used.body', {
          time: formatTime(previous_check_in.created_at),
          staff: [previous_check_in.staff_name, previous_check_in.gate].filter(Boolean).join(', '),
        })
      : t(`ci.result.${outcome}.body`);

  const openDetails = () => {
    if (!ticket) return;
    router.replace({
      pathname: '/scan/[eventId]/attendee/[ticketId]',
      params: { eventId, ticketId: ticket.id },
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: style.bg }]}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.head} accessible accessibilityRole="header" accessibilityLabel={`${title}. ${body}`}>
          <Text style={styles.icon}>{style.icon}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>

        {ticket && (
          <View style={styles.ticket}>
            <Text style={styles.name}>{ticket.attendee_name}</Text>
            <Text style={styles.line}>{ticket.ticket_type_name}</Text>
            {ticket.seat && <Text style={styles.seat}>{t('ci.result.seat', { ...ticket.seat })}</Text>}
            <Text style={styles.ticketId}>{ticket.id}</Text>
          </View>
        )}

        <Text style={styles.stats}>
          {t('ci.event.checkedIn')}: {stats.checked_in} / {stats.registered}
        </Text>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.next, pressed && { opacity: 0.8 }]}
          >
            <Text style={[styles.nextText, { color: style.bg }]}>{t('ci.result.next')}</Text>
          </Pressable>
          {ticket && (
            <Pressable accessibilityRole="button" onPress={openDetails} style={styles.details}>
              <Text style={styles.detailsText}>{t('ci.result.details')}</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, padding: space.xl, justifyContent: 'space-between' },
  head: { alignItems: 'center', gap: space.md, marginTop: space.xxl },
  icon: { fontSize: 96, color: '#fff', fontWeight: '800' },
  title: { fontSize: 34, fontWeight: '800', color: '#fff', textAlign: 'center' },
  body: { fontSize: 18, color: '#fff', textAlign: 'center', opacity: 0.95 },
  ticket: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.xs,
  },
  name: { fontSize: 24, fontWeight: '700', color: '#fff' },
  line: { fontSize: 16, color: '#fff' },
  seat: { fontSize: 20, fontWeight: '700', color: '#fff' },
  ticketId: { fontSize: 13, color: '#fff', opacity: 0.85, fontVariant: ['tabular-nums'] },
  stats: { fontSize: 15, color: '#fff', textAlign: 'center', opacity: 0.9 },
  actions: { gap: space.md },
  next: {
    backgroundColor: colors.surface,
    minHeight: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: { fontSize: 20, fontWeight: '800' },
  details: { alignItems: 'center', padding: space.md },
  detailsText: { color: '#fff', fontSize: 16, fontWeight: '600', textDecorationLine: 'underline' },
});
