import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';

import { platform, type Order } from '@/api/platform';
import { Badge, ErrorBox, H1, Muted, Notice, RequireAuth, Screen, type Tone } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';
import { SvgImage } from '@/components/SvgImage';
import { Mesh, TearLine } from '@/components/art';

// Refresh so a ticket flips to "checked in" while the attendee is at the door.
const POLL_MS = 5000;
const QR_SIZE = 180;

export default function OrderScreen() {
  return (
    <RequireAuth>
      <OrderView />
    </RequireAuth>
  );
}

function OrderView() {
  const { orderId = '' } = useLocalSearchParams<{ orderId: string }>();
  const { t, money } = useI18n();
  const { data: order, error, isRefreshing, reload, setData } = useLoad(
    () => platform.myOrder(orderId),
    orderId,
    POLL_MS,
  );
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (error && !order)
    return (
      <Screen>
        <ErrorBox error={error} onRetry={reload} />
      </Screen>
    );
  if (!order) return <Loading />;

  const confirmed = order.status === 'confirmed';
  const canCancel = confirmed && order.event.phase === 'upcoming';

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(e);
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = () =>
    run(async () => {
      await platform.shareOrderPdf(order.id);
    });

  const cancel = () =>
    Alert.alert(t('order.cancel'), t('order.cancelConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.confirm'),
        style: 'destructive',
        onPress: () => run(async () => setData(await platform.cancelOrder(order.id))),
      },
    ]);

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Stack.Screen options={{ title: t('order.number', { id: order.id.slice(0, 8) }) }} />
      <View style={styles.head}>
        <H1>{confirmed ? t('order.youAreGoing') : order.event.title}</H1>
        {confirmed ? (
          <Text style={styles.body}>{t('order.showQr', { email: order.buyer_email })}</Text>
        ) : (
          <Notice tone="warning">{t('order.cancelledBody')}</Notice>
        )}
        {order.total > 0 && (
          <Muted>
            {t('event.total')}: {money(order.total, order.currency)}
          </Muted>
        )}
      </View>

      {actionError !== null && <ErrorBox error={actionError} />}
      <Button
        title={t('support.askAboutOrder')}
        variant="secondary"
        onPress={() =>
          router.push({ pathname: '/support/new', params: { event_id: order.event.id, order_id: order.id } })
        }
      />
      {confirmed && (
        <View style={styles.actions}>
          <Button title={`⬇ ${t('order.downloadPdf')}`} onPress={downloadPdf} disabled={busy} />
          {canCancel && <Button title={t('order.cancel')} variant="danger" onPress={cancel} disabled={busy} />}
        </View>
      )}

      {order.tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} order={order} />
      ))}
    </Screen>
  );
}

function TicketCard({ ticket, order }: { ticket: Order['tickets'][number]; order: Order }) {
  const { t, dateTime, time } = useI18n();
  const { event } = order;
  const status: { text: string; tone: Tone } = {
    valid: { text: t('ticket.valid'), tone: 'success' as const },
    checked_in: {
      text: t('ticket.checked_in', { time: ticket.checked_in_at ? time(ticket.checked_in_at, event.timezone) : '' }),
      tone: 'neutral' as const,
    },
    cancelled: { text: t('ticket.cancelled'), tone: 'danger' as const },
    refunded: { text: t('ticket.refunded'), tone: 'danger' as const },
  }[ticket.status];

  return (
    <View style={styles.ticket}>
      <View style={styles.band}>
        <Mesh category={event.category} />
        <Text style={styles.brand}>BiletFlow · {ticket.ticket_type_name}</Text>
        <Text style={styles.bandTitle}>{event.title}</Text>
      </View>
      <TearLine />
      <View style={styles.ticketBody}>
        {ticket.status === 'cancelled' || ticket.status === 'refunded' ? (
          <View style={[styles.qrBox, styles.void]} accessibilityLabel={status.text}>
            <Text style={styles.voidMark}>✕</Text>
          </View>
        ) : (
          <TicketQr ticketId={ticket.id} dim={ticket.status === 'checked_in'} />
        )}
        <View style={styles.details}>
          <View>
            <Muted>{dateTime(event.starts_at, event.timezone)}</Muted>
            <Text style={styles.value}>
              {event.venue_name}, {event.venue_city}
            </Text>
          </View>
          <View>
            <Muted>{t('ticket.attendee')}</Muted>
            <Text style={styles.value}>{ticket.attendee_name}</Text>
          </View>
          <View>
            <Muted>{ticket.ticket_type_name}</Muted>
            <Text style={styles.mono} selectable>
              {ticket.id}
            </Text>
          </View>
          <Badge tone={status.tone}>{status.text}</Badge>
        </View>
      </View>
    </View>
  );
}

// The QR is an authenticated endpoint, fetched with the token as SVG markup.
// It is drawn black on white with no tint so it scans reliably at the door.
function TicketQr({ ticketId, dim }: { ticketId: string; dim: boolean }) {
  const [xml, setXml] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    platform.ticketQrSvg(ticketId).then(
      (svg) => !cancelled && setXml(svg),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  if (failed || !xml) return <View style={[styles.qrBox, styles.placeholder]} />;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`QR ${ticketId}`}
      style={[styles.qrBox, styles.qr, dim && { opacity: 0.3 }]}
    >
      <SvgImage xml={xml} size={QR_SIZE} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
  actions: { gap: space.sm },
  ticket: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  band: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.lg, gap: space.xs },
  brand: {
    color: '#FFFFFF',
    opacity: 0.85,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  bandTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.3,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  ticketBody: { padding: space.lg, paddingTop: space.lg + space.xs, gap: space.lg, alignItems: 'center' },
  qrBox: { width: QR_SIZE, height: QR_SIZE, borderRadius: radius.sm },
  qr: { backgroundColor: '#FFFFFF' },
  placeholder: { backgroundColor: '#F5F5F4' },
  void: { backgroundColor: '#F5F5F4', alignItems: 'center', justifyContent: 'center' },
  voidMark: { fontSize: 40, color: '#A8A29E' },
  details: { alignSelf: 'stretch', gap: space.sm },
  value: { fontSize: 15, fontWeight: '600', color: colors.text },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 12, color: colors.textMuted },
});
