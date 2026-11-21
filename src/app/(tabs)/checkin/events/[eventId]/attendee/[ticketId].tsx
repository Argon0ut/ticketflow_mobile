import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError, type Ticket } from '@/api';
import { useAuth } from '@/auth';
import { Button, Card, ErrorState, Loading, TicketStatusBadge } from '@/components/ui';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

export default function AttendeeScreen() {
  const { eventId, ticketId } = useLocalSearchParams<{ eventId: string; ticketId: string }>();
  const { t, tError, formatDateTime } = useI18n();
  const { handleUnauthorized } = useAuth();
  const [pending, setPending] = useState<'check_in' | 'undo' | null>(null);
  const query = useApiQuery(
    async () => {
      const [event, ticket] = await Promise.all([api.getEvent(eventId), api.getTicket(eventId, ticketId)]);
      return { event, ticket };
    },
    [eventId, ticketId],
  );
  const { data, setData, error, isLoading, isRefreshing, refresh } = query;

  if (isLoading) return <Loading />;
  if (!data) return error ? <ErrorState error={error} onRetry={refresh} /> : null;
  const { event, ticket } = data;
  const canUndo = event.can_undo_check_in;

  const run = async (action: 'check_in' | 'undo', fn: () => Promise<Ticket>) => {
    setPending(action);
    try {
      const updated = await fn();
      setData({ event, ticket: updated });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'server';
      if (code === 'unauthorized') handleUnauthorized();
      Alert.alert(tError(code));
    } finally {
      setPending(null);
    }
  };

  const checkIn = () =>
    run('check_in', async () => {
      const result = await api.checkIn(eventId, ticketId);
      if (result.result !== 'admitted') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        Alert.alert(t(`ci.result.${result.result}`), t(`ci.result.${result.result}.body`));
      }
      return result.ticket ?? ticket;
    });

  const confirmUndo = () =>
    Alert.alert(t('ci.ticket.undoConfirmTitle'), t('ci.ticket.undoConfirmBody'), [
      { text: t('ci.common.cancel'), style: 'cancel' },
      {
        text: t('ci.common.confirm'),
        style: 'destructive',
        onPress: () => run('undo', () => api.undoCheckIn(eventId, ticketId)),
      },
    ]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
    >
      <Stack.Screen options={{ title: ticket.attendee_name }} />

      <View style={styles.header}>
        <Text style={styles.name}>{ticket.attendee_name}</Text>
        <Text style={styles.email}>{ticket.attendee_email}</Text>
        <TicketStatusBadge status={ticket.status} />
      </View>

      <Card style={styles.card}>
        <Row label={t('ci.ticket.type')} value={ticket.ticket_type_name} />
        {ticket.seat && (
          <Row label={t('ci.ticket.seat')} value={t('ci.result.seat', { ...ticket.seat })} />
        )}
        <Row label={t('ci.ticket.id')} value={ticket.id} />
        <Row label={t('ci.ticket.issuedAt')} value={formatDateTime(ticket.issued_at, event.timezone)} />
        {ticket.checked_in_at && (
          <Row label={t('ci.ticket.checkedInAt')} value={formatDateTime(ticket.checked_in_at, event.timezone)} />
        )}
      </Card>

      {ticket.status === 'valid' && (
        <Button title={t('ci.ticket.checkIn')} onPress={checkIn} loading={pending === 'check_in'} />
      )}
      {ticket.status === 'checked_in' &&
        (canUndo ? (
          <Button title={t('ci.ticket.undo')} variant="danger" onPress={confirmUndo} loading={pending === 'undo'} />
        ) : (
          <Text style={styles.note}>{t('ci.ticket.undoNotAllowed')}</Text>
        ))}
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.lg },
  header: { gap: space.xs },
  name: { fontSize: 24, fontWeight: '700', color: colors.text },
  email: { fontSize: 15, color: colors.textMuted, marginBottom: space.xs },
  card: { gap: space.md },
  row: { gap: 2 },
  rowLabel: { fontSize: 12, color: colors.textMuted, textTransform: 'uppercase' },
  rowValue: { fontSize: 16, color: colors.text, fontWeight: '500' },
  note: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
});
