import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { Badge, Empty, ErrorBox, Pager, Screen, kitStyles } from '@/components/kit';
import { Loading } from '@/components/ui';
import { AdminGate, SearchBox } from '@/features/admin/components';
import { useDebounced } from '@/hooks/useDebounced';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

const LIMIT = 25;

// The website's campaigns table as one card per campaign.
function AdminCampaigns() {
  const { t, money } = useI18n();
  const [q, setQ] = useDebounced('');
  const [offset, setOffset] = useState(0);
  const { data, error, reload, isRefreshing } = useLoad(
    () => platform.adminCampaigns({ q: q || undefined, limit: LIMIT, offset }),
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
          {data.items.map((c) => (
            <View key={c.id} style={[kitStyles.card, styles.card]}>
              <Text style={styles.label}>{t('event.promo')}</Text>
              <Text style={styles.code}>{c.code}</Text>
              <Text style={styles.muted}>{c.name}</Text>
              {!c.is_active && <Badge>{t('org.promo.inactive')}</Badge>}
              <Text style={styles.muted}>
                {t('support.event')}: <Text style={styles.value}>{c.event_title}</Text>
              </Text>
              <View style={styles.figures}>
                <Figure
                  label={t('org.promo.redemptions')}
                  value={`${c.stats.redemptions}${c.max_redemptions !== null ? ` / ${c.max_redemptions}` : ''}`}
                />
                <Figure label={t('org.tt.sold')} value={String(c.stats.tickets_sold)} />
                <Figure label={t('org.revenue.net')} value={money(c.stats.net_revenue)} />
              </View>
            </View>
          ))}
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureLabel}>{label}</Text>
      <Text style={styles.figureValue}>{value}</Text>
    </View>
  );
}

export default function AdminCampaignsScreen() {
  return (
    <AdminGate>
      <AdminCampaigns />
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  label: { fontSize: 12, color: colors.textMuted },
  code: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  muted: { fontSize: 14, color: colors.textMuted },
  value: { color: colors.text },
  figures: { flexDirection: 'row', gap: space.md },
  figure: { flex: 1, gap: 2 },
  figureLabel: { fontSize: 12, color: colors.textMuted },
  figureValue: { fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
});
