import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { Badge, ErrorBox, LinkRow, Muted, RequireAuth, Screen } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

export default function OrdersScreen() {
  return (
    <RequireAuth>
      <Orders />
    </RequireAuth>
  );
}

function Orders() {
  const { t, dateTime } = useI18n();
  const { data, error, isRefreshing, reload } = useLoad(() => platform.myOrders({ limit: 100 }), 'orders');

  // A failed refresh keeps the orders already shown.
  if (error && !data)
    return (
      <Screen>
        <ErrorBox error={error} onRetry={reload} />
      </Screen>
    );
  if (!data) return <Loading />;

  return (
    <FlatList
      data={data.items}
      keyExtractor={(o) => o.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.list}
      refreshing={isRefreshing}
      onRefresh={reload}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Muted>{t('my.empty')}</Muted>
          <Button title={t('my.findEvents')} onPress={() => router.navigate('/events')} />
        </View>
      }
      renderItem={({ item: o }) => (
        <LinkRow href={{ pathname: '/tickets/[orderId]', params: { orderId: o.id } }} style={styles.row}>
          <View style={styles.info}>
            <Text style={styles.title}>{o.event.title}</Text>
            <Muted>
              {dateTime(o.event.starts_at, o.event.timezone)} · {o.event.venue_name}
            </Muted>
            <Muted>{t('order.tickets', { n: o.tickets.length })}</Muted>
          </View>
          <Badge tone={o.status === 'confirmed' ? 'success' : 'neutral'}>
            {o.status === 'confirmed' ? t('order.confirmed') : t('order.cancelledLabel')}
          </Badge>
        </LinkRow>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  empty: { gap: space.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  info: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
});
