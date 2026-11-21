import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { ErrorBox, LinkRow, Screen, Stat, StatGrid } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { AdminGate } from '@/features/admin/components';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

function StatLink({ href, label, value }: { href: Href; label: string; value: number }) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        style={({ pressed }) => [styles.statLink, pressed && { opacity: 0.7 }]}
      >
        <Stat label={label} value={value} />
      </Pressable>
    </Link>
  );
}

// Platform administration (SRS 4.12): overview, then the sections the website
// shows as tabs.
function AdminOverview() {
  const { t } = useI18n();
  const { data, error, reload, isRefreshing } = useLoad(() => platform.adminOverview(), 'overview');
  const [exportError, setExportError] = useState<unknown>(null);

  const exportCsv = async (kind: 'events' | 'orders') => {
    setExportError(null);
    try {
      await platform.shareAdminExport(kind);
    } catch (e) {
      setExportError(e);
    }
  };

  const sections: { href: Href; label: string }[] = [
    { href: '/more/admin/users', label: t('admin.users') },
    { href: '/more/admin/events', label: t('nav.events') },
    { href: '/more/admin/reports', label: t('admin.reports') },
    { href: '/more/admin/orders', label: t('org.tab.orders') },
    { href: '/more/admin/campaigns', label: t('org.tab.campaigns') },
    { href: '/more/support', label: t('support.title') },
  ];

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <StatGrid>
            <Stat label={t('admin.users')} value={data.users} sub={`${t('admin.suspended')}: ${data.suspended_users}`} />
            <Stat label={t('admin.organizers')} value={data.organizers} />
            <Stat
              label={t('admin.eventsPublished')}
              value={data.events_published}
              sub={`${t('admin.suspended')}: ${data.events_suspended}`}
            />
            <Stat label={t('admin.ordersConfirmed')} value={data.orders_confirmed} />
            <Stat label={t('admin.ticketsIssued')} value={data.tickets_issued} />
            <StatLink href="/more/admin/reports" label={t('admin.openReports')} value={data.open_reports} />
            <StatLink href="/more/support" label={t('admin.escalatedCases')} value={data.escalated_cases} />
          </StatGrid>
          <View style={styles.exports}>
            <Button title={`⬇ ${t('admin.exportEvents')}`} variant="secondary" onPress={() => exportCsv('events')} />
            <Button title={`⬇ ${t('admin.exportOrders')}`} variant="secondary" onPress={() => exportCsv('orders')} />
          </View>
          {exportError !== null && <ErrorBox error={exportError} />}
        </>
      )}
      <View style={styles.sections}>
        {sections.map((s) => (
          <LinkRow key={s.label} href={s.href} style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>{s.label}</Text>
            <Text style={styles.chevron}>›</Text>
          </LinkRow>
        ))}
      </View>
    </Screen>
  );
}

export default function AdminOverviewScreen() {
  return (
    <AdminGate>
      <AdminOverview />
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  // Row direction so the wrapped Stat (flexGrow) fills the link's grid cell.
  statLink: { flexGrow: 1, flexBasis: '45%', flexDirection: 'row' },
  exports: { gap: space.sm },
  sections: { gap: space.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingVertical: space.md },
  sectionLabel: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  chevron: { fontSize: 22, color: colors.textMuted },
});
