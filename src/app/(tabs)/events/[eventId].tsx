import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { platform, type OrderIn, type OrderPreview, type Promo, type PublicEvent } from '@/api/platform';
import { useAuth } from '@/auth';
import { Cover } from '@/components/art';
import { ConfirmAction, ErrorBox, H1, H2, Muted, Notice, Screen, toneColors } from '@/components/kit';
import { Button, Card, Loading } from '@/components/ui';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

// A promo applied either by typing a code or by opening a Campaign QR link
// (`?c=<token>`). The server validates both and computes every discount.
type AppliedPromo = { promo: Promo; code?: string; campaignToken?: string };

export default function EventScreen() {
  const params = useLocalSearchParams<{ eventId: string; c?: string; key?: string }>();
  const eventId = params.eventId ?? '';
  const accessKey = params.key || null; // unlisted/private events
  const campaignToken = params.c || null;
  const { data: event, error, isRefreshing, reload } = useLoad(
    () => platform.event(eventId, accessKey),
    `${eventId}:${accessKey}`,
  );

  // A failed refresh keeps the page (and the ticket selection) on screen.
  if (error && !event)
    return (
      <Screen>
        <ErrorBox error={error} onRetry={reload} />
      </Screen>
    );
  if (!event) return <Loading />;
  return (
    <EventView
      event={event}
      accessKey={accessKey}
      campaignToken={campaignToken}
      refreshing={isRefreshing}
      onRefresh={reload}
    />
  );
}

function EventView({
  event,
  accessKey,
  campaignToken,
  refreshing,
  onRefresh,
}: {
  event: PublicEvent;
  accessKey: string | null;
  campaignToken: string | null;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { t, money, dateTime } = useI18n();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [applied, setApplied] = useState<AppliedPromo | null>(null);
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState<unknown>(null);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reported, setReported] = useState(false);

  // Campaign QR link: apply its promo automatically after server validation.
  useEffect(() => {
    if (!campaignToken) return;
    platform.promo(event.id, { c: campaignToken, key: accessKey }).then(
      (promo) => setApplied({ promo, campaignToken }),
      (e: unknown) => setPromoError(e),
    );
  }, [event.id, campaignToken, accessKey]);

  const items = Object.entries(qty)
    .filter(([, n]) => n > 0)
    .map(([ticket_type_id, quantity]) => ({ ticket_type_id, quantity }));
  const count = items.reduce((a, i) => a + i.quantity, 0);
  const orderBody: OrderIn = {
    items,
    promo_code: applied?.code ?? null,
    campaign_token: applied?.campaignToken ?? null,
    key: accessKey,
  };
  const bodyKey = JSON.stringify(orderBody);

  // Server-side totals for the current selection (discounts are never computed
  // here). The preview endpoint requires a signed-in user.
  const signedIn = user !== null;
  useEffect(() => {
    if (count === 0 || !signedIn) return;
    let cancelled = false;
    const id = setTimeout(() => {
      platform.previewOrder(event.id, JSON.parse(bodyKey) as OrderIn).then(
        (p) => {
          if (cancelled) return;
          setPreview(p);
          setSubmitError(null);
        },
        (e: unknown) => !cancelled && setSubmitError(e),
      );
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [event.id, bodyKey, count, signedIn]);

  const applyCode = async () => {
    const code = promoInput.trim();
    if (!code) return;
    setPromoError(null);
    try {
      setApplied({ promo: await platform.promo(event.id, { code, key: accessKey }), code });
      setPromoInput('');
    } catch (err) {
      setPromoError(err);
    }
  };

  const submit = async () => {
    if (!user) {
      router.push({ pathname: '/auth/login', params: { next: 'event' } });
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await platform.createOrder(event.id, orderBody);
      // This screen stays mounted in the Events tab: start over when the user comes back.
      setQty({});
      setSubmitting(false);
      // Another tab: keep its order list underneath.
      router.push({ pathname: '/tickets/[orderId]', params: { orderId: order.id } }, { withAnchor: true });
    } catch (err) {
      setSubmitError(err);
      setSubmitting(false);
    }
  };

  // A stale preview from an earlier selection is not shown.
  const shownPreview = count > 0 && signedIn ? preview : null;
  const types = event.ticket_types;
  const closed = !event.on_sale || event.phase === 'cancelled';

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh} automaticallyAdjustKeyboardInsets>
      <Cover event={event} orbSize={width * 0.4} style={styles.cover} />
      <View style={styles.head}>
        <Text style={styles.category}>{t(`category.${event.category}`)}</Text>
        <H1>{event.title}</H1>
        {event.phase === 'active' && (
          <View style={styles.activePill}>
            <View style={styles.activeDot} />
            <Text style={styles.activeText}>{t('phase.active')}</Text>
          </View>
        )}
      </View>
      <View style={styles.facts}>
        <View style={styles.factRow}>
          <Ionicons name="calendar-outline" size={19} color={colors.textMuted} />
          <Text style={styles.fact}>{dateTime(event.starts_at, event.timezone)}</Text>
        </View>
        <View style={[styles.factRow, styles.factDivider]}>
          <Ionicons name="location-outline" size={19} color={colors.textMuted} />
          <Text style={styles.fact}>
            {event.venue_name}, {event.venue_address}, {event.venue_city}
          </Text>
        </View>
        <View style={[styles.factRow, styles.factDivider]}>
          <Ionicons name="person-outline" size={19} color={colors.textMuted} />
          <Muted style={styles.factMuted}>{t('event.organizer', { name: event.organizer.display_name })}</Muted>
        </View>
      </View>
      {event.description ? <Text style={styles.description}>{event.description}</Text> : null}
      {user && (
        <View style={styles.actions}>
          <Button
            title={t('support.askOrganizer')}
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/support/new',
                params: accessKey ? { event_id: event.id, key: accessKey } : { event_id: event.id },
              })
            }
          />
          <ConfirmAction
            label={t('report.button')}
            title={t('report.title')}
            description={t('report.body')}
            reasonLabel={t('org.reason')}
            reasonRequired
            variant="secondary"
            onConfirm={async (reason) => {
              await platform.reportEvent(event.id, reason, accessKey);
              setReported(true);
            }}
          />
        </View>
      )}
      {reported && <Notice tone="success">{t('report.sent')}</Notice>}

      <Card style={styles.panel}>
        <H2>{t('event.tickets')}</H2>
        {event.phase === 'cancelled' ? (
          <Notice tone="warning">{t('event.cancelled')}</Notice>
        ) : (
          closed && <Notice tone="warning">{t('event.closed')}</Notice>
        )}

        {types.map((tt) => {
          const n = qty[tt.id] ?? 0;
          const limit = Math.min(tt.available, tt.max_per_order);
          const disabled = closed || !tt.on_sale || tt.sold_out;
          const set = (v: number) => setQty({ ...qty, [tt.id]: Math.max(0, Math.min(limit, v)) });
          return (
            <View key={tt.id} style={styles.type}>
              <View style={styles.typeInfo}>
                <Text style={styles.typeName}>{tt.name}</Text>
                <Text style={styles.typeMeta}>
                  {tt.price === 0 ? t('event.free') : money(tt.price, tt.currency)}
                  {' · '}
                  {tt.sold_out
                    ? t('event.soldOut')
                    : !tt.on_sale
                      ? t('event.notOnSale')
                      : t('event.left', { n: tt.available })}
                </Text>
                {tt.description ? <Text style={styles.typeHint}>{tt.description}</Text> : null}
                <Text style={styles.typeHint}>{t('event.max', { n: tt.max_per_order })}</Text>
              </View>
              <View style={styles.stepper}>
                <StepButton glyph="−" label={`− ${tt.name}`} disabled={disabled || n === 0} onPress={() => set(n - 1)} />
                <Text style={styles.qty} accessibilityLiveRegion="polite">
                  {n}
                </Text>
                <StepButton
                  glyph="+"
                  label={`+ ${tt.name}`}
                  disabled={disabled || n >= limit}
                  onPress={() => set(n + 1)}
                />
              </View>
            </View>
          );
        })}

        {applied ? (
          <Notice tone="success">
            <View style={styles.appliedRow}>
              <Text style={styles.appliedText}>{t('event.promoApplied', { code: applied.promo.code })}</Text>
              <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setApplied(null)}>
                <Text style={[styles.appliedText, styles.remove]}>{t('event.promoRemove')}</Text>
              </Pressable>
            </View>
          </Notice>
        ) : (
          !closed && (
            <View style={styles.promoRow}>
              <TextInput
                value={promoInput}
                onChangeText={setPromoInput}
                placeholder={t('event.promo')}
                accessibilityLabel={t('event.promo')}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={applyCode}
                style={styles.promoInput}
              />
              <Button
                title={t('event.promoApply')}
                variant="secondary"
                disabled={!promoInput.trim()}
                onPress={applyCode}
              />
            </View>
          )
        )}
        {promoError !== null && <ErrorBox error={promoError} />}

        {shownPreview && (
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{t('event.subtotal')}</Text>
              <Text style={styles.num}>{money(shownPreview.subtotal, shownPreview.currency)}</Text>
            </View>
            {shownPreview.discount_total > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.discount}>{t('event.discount')}</Text>
                <Text style={[styles.num, styles.discount]}>
                  −{money(shownPreview.discount_total, shownPreview.currency)}
                </Text>
              </View>
            )}
            <View style={styles.totalRow}>
              <Text style={styles.grand}>{t('event.total')}</Text>
              <Text style={[styles.num, styles.grand]}>{money(shownPreview.total, shownPreview.currency)}</Text>
            </View>
          </View>
        )}

        {submitError !== null && <ErrorBox error={submitError} />}
        <Button
          title={count === 0 ? t('event.pickTickets') : user ? t('event.register') : t('event.loginToRegister')}
          disabled={closed || count === 0}
          loading={submitting}
          onPress={submit}
        />
      </Card>
    </Screen>
  );
}

function StepButton({
  glyph,
  label,
  disabled,
  onPress,
}: {
  glyph: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        disabled ? { opacity: 0.3 } : pressed && { transform: [{ scale: 0.92 }], backgroundColor: colors.border },
      ]}
    >
      <Text style={styles.stepText}>{glyph}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cover: { aspectRatio: 16 / 10, borderRadius: 28 },
  head: { gap: space.xs },
  category: { fontSize: 12, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted },
  activePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    marginTop: space.xs,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  activeText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  facts: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  factRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  factDivider: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: colors.border },
  fact: { flex: 1, fontSize: 15, color: colors.text },
  factMuted: { flex: 1 },
  description: { fontSize: 16, lineHeight: 24, color: colors.neutral },
  actions: { gap: space.sm },
  panel: { gap: space.md, borderRadius: radius.lg },
  type: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
  },
  typeInfo: { flex: 1, gap: 2 },
  typeName: { fontSize: 16, fontWeight: '600', color: colors.text },
  typeMeta: { fontSize: 14, color: colors.textMuted },
  typeHint: { fontSize: 12, color: colors.textMuted },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  step: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 20, color: colors.text },
  qty: { minWidth: 24, textAlign: 'center', fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  appliedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  appliedText: { color: toneColors.success.fg, fontSize: 15, flexShrink: 1 },
  remove: { fontWeight: '700', textDecorationLine: 'underline' },
  promoRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  promoInput: {
    flex: 1,
    minHeight: 52,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.text,
  },
  totals: {
    gap: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: space.md,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 14, color: colors.textMuted },
  num: { fontSize: 14, color: colors.text, fontVariant: ['tabular-nums'] },
  discount: { color: colors.success },
  grand: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3, color: colors.text },
});
