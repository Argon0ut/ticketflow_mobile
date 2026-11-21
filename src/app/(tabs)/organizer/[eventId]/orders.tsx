import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { platform, type Order } from '@/api/platform';
import { Badge, ConfirmAction, Empty, ErrorBox, Field, Pager, Screen, Select, kitStyles } from '@/components/kit';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useDebounced } from '@/hooks/useDebounced';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

const LIMIT = 50;

// Orders of the event; the organizer can cancel a confirmed one (web OrdersTab).
export default function OrdersScreen() {
  const { t, dateTime, money } = useI18n();
  const { event, reload: reloadEvent } = useManagedEvent();
  const [q, setQ] = useDebounced('');
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const { data, error, isRefreshing, reload, setData } = useLoad(
    () => platform.eventOrders(event.id, { q, order_status: status, limit: LIMIT, offset }),
    JSON.stringify([event.id, q, status, offset]),
  );

  const replace = (o: Order) => {
    if (data) setData({ ...data, items: data.items.map((x) => (x.id === o.id ? o : x)) });
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Field
        label={t('org.search')}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        onChangeText={(v) => {
          setQ(v);
          setOffset(0);
        }}
      />
      <Select
        label={t('org.status')}
        value={status}
        options={[
          { value: '', label: t('org.all') },
          { value: 'confirmed', label: t('order.confirmed') },
          { value: 'cancelled', label: t('order.cancelledLabel') },
        ]}
        onChange={(v) => (setStatus(v), setOffset(0))}
      />

      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : data.items.length === 0 ? (
        <Empty>{t('org.noOrders')}</Empty>
      ) : (
        <>
          {data.items.map((o) => (
            <View key={o.id} style={[kitStyles.card, styles.card]}>
              <View style={styles.head}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{o.buyer_name}</Text>
                  <Text style={styles.meta}>{o.buyer_email}</Text>
                </View>
                <Badge tone={o.status === 'confirmed' ? 'success' : 'neutral'}>
                  {o.status === 'confirmed' ? t('order.confirmed') : t('order.cancelledLabel')}
                </Badge>
              </View>
              <Text style={styles.body}>
                {o.items.map((i) => `${i.ticket_type_name} × ${i.quantity}`).join(', ')}
                {o.promo_code && ` · ${t('event.promo')}: ${o.promo_code}`}
                {o.total > 0 && ` · ${money(o.total, o.currency)}`}
              </Text>
              <Text style={styles.meta}>
                {t('order.number', { id: o.id.slice(0, 8) })} · {dateTime(o.created_at, event.timezone)}
              </Text>
              {o.cancel_reason ? <Text style={styles.reason}>{o.cancel_reason}</Text> : null}
              {o.status === 'confirmed' && (
                <ConfirmAction
                  label={t('order.cancel')}
                  title={t('order.cancel')}
                  description={t('org.cancelOrderBody')}
                  reasonLabel={t('org.reason')}
                  style={styles.action}
                  onConfirm={async (reason) => {
                    replace(await platform.cancelEventOrder(event.id, o.id, reason));
                    reloadEvent();
                  }}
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

const styles = StyleSheet.create({
  card: { gap: space.xs },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  body: { fontSize: 14, color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  reason: { fontSize: 13, color: colors.danger },
  action: { marginTop: space.sm, minHeight: 44 },
});
