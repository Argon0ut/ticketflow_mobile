import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { platform } from '@/api/platform';
import { DateTimeField, ErrorBox, H2, Screen, Select, Stat, StatGrid, kitStyles } from '@/components/kit';
import { DataTable } from '@/features/organizer-sections/DataTable';
import { SalesChart } from '@/features/organizer-sections/SalesChart';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

// Basic organizer analytics (SRS 4.15), all computed by the backend from
// BiletFlow orders, tickets, campaigns and check-ins.
export default function AnalyticsScreen() {
  const { t, money } = useI18n();
  const { event } = useManagedEvent();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [typeId, setTypeId] = useState('');
  const { data, error, isRefreshing, reload } = useLoad(
    () =>
      platform.analytics(event.id, {
        date_from: from || undefined,
        date_to: to || undefined,
        ticket_type_id: typeId || undefined,
      }),
    JSON.stringify([event.id, from, to, typeId]),
  );

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <DateTimeField label={t('org.dateFrom')} dateOnly clearable value={from} onChange={setFrom} />
      <DateTimeField label={t('org.dateTo')} dateOnly clearable value={to} onChange={setTo} />
      <Select
        label={t('org.tab.tickets')}
        value={typeId}
        options={[{ value: '', label: t('org.all') }, ...event.ticket_types.map((tt) => ({ value: tt.id, label: tt.name }))]}
        onChange={setTypeId}
      />

      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : (
        <>
          <StatGrid>
            <Stat label={t('org.capacity')} value={data.capacity} />
            <Stat label={t('org.tt.sold')} value={data.tickets_sold} />
            <Stat label={t('org.remaining')} value={data.tickets_remaining} />
            <Stat label={t('org.percentSold')} value={`${Math.round(data.percentage_sold)}%`} />
          </StatGrid>

          <StatGrid>
            <Stat label={t('org.revenue.gross')} value={money(data.revenue.gross_sales, data.revenue.currency)} />
            <Stat label={t('event.discount')} value={money(data.revenue.discounts, data.revenue.currency)} />
            <Stat label={t('org.revenue.refunds')} value={money(data.revenue.refunds, data.revenue.currency)} />
            <Stat
              label={t('org.revenue.net')}
              value={money(data.revenue.net_revenue, data.revenue.currency)}
              sub={t('org.revenue.demo')}
            />
          </StatGrid>

          <View style={[kitStyles.card, { gap: space.sm }]}>
            <H2>{t('org.salesOverTime')}</H2>
            <SalesChart points={data.sales_over_time} />
          </View>

          <View style={{ gap: space.sm }}>
            <H2>{t('org.byTicketType')}</H2>
            <DataTable
              head={[t('org.tt.name'), t('org.tt.quantity'), t('org.tt.sold'), t('org.checkedIn'), t('org.revenue.gross')]}
              rows={data.by_ticket_type.map((r) => [r.name, r.quantity, r.sold, r.checked_in, money(r.revenue)])}
            />
          </View>

          {data.campaigns.length > 0 && (
            <View style={{ gap: space.sm }}>
              <H2>{t('org.tab.campaigns')}</H2>
              <DataTable
                head={[t('org.promo.name'), t('event.promo'), t('org.promo.redemptions'), t('org.tt.sold'), t('org.revenue.net')]}
                rows={data.campaigns.map((c) => [c.name, c.code, c.redemptions, c.tickets_sold, money(c.net_revenue)])}
              />
            </View>
          )}

          <View style={{ gap: space.sm }}>
            <H2>{t('org.attendance')}</H2>
            <StatGrid>
              <Stat label={t('org.checkedIn')} value={data.attendance.checked_in} />
              <Stat label={t('org.absent')} value={data.attendance.absent} />
              <Stat label={t('org.checkInRate')} value={`${Math.round(data.attendance.check_in_percentage)}%`} />
            </StatGrid>
          </View>
        </>
      )}
    </Screen>
  );
}
