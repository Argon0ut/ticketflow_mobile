import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { Badge, Empty, ErrorBox, Pager, Screen } from '@/components/kit';
import { Loading } from '@/components/ui';
import { AdminGate, SearchBox } from '@/features/admin/components';
import { useDebounced } from '@/hooks/useDebounced';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

const LIMIT = 25;

function AdminOrders() {
  const { t, dateTime } = useI18n();
  const [q, setQ] = useDebounced('');
  const [offset, setOffset] = useState(0);
  const { data, error, reload, isRefreshing } = useLoad(
    () => platform.adminOrders({ q: q || undefined, limit: LIMIT, offset }),
    JSON.stringify([q, offset]),
  );

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <SearchBox
        onChange={(v) => {
          setQ(v);
          setOffset(0);
        }}
      />
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>{t('admin.noResults')}</Empty>
      ) : (
        <>
          <View style={styles.list}>
            {data.items.map((o, i) => (
              <View key={o.id} style={[styles.row, i > 0 && styles.divider]}>
                <Text style={styles.title}>
                  {o.event.title} · {o.buyer_name}
                </Text>
                <Text style={styles.muted}>
                  {o.buyer_email} · {o.items.map((it) => `${it.ticket_type_name} × ${it.quantity}`).join(', ')} ·{' '}
                  {dateTime(o.created_at, 'Asia/Almaty')}
                </Text>
                <Badge tone={o.status === 'confirmed' ? 'success' : 'neutral'}>
                  {o.status === 'confirmed' ? t('order.confirmed') : t('order.cancelledLabel')}
                </Badge>
              </View>
            ))}
          </View>
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

export default function AdminOrdersScreen() {
  return (
    <AdminGate>
      <AdminOrders />
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
});
