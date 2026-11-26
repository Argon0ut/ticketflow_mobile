import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Analytics } from '@/api/platform';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

import { DataTable } from './DataTable';

const H = 180; // plot height
const GAP = 2; // gap between adjacent bars

// Tickets per day as plain View bars (web SalesChart). Tapping a bar shows its
// numbers (the web's hover tooltip); the same numbers are available as a table.
export function SalesChart({ points }: { points: Analytics['sales_over_time'] }) {
  const { t, locale } = useI18n();
  const [selected, setSelected] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  if (points.length === 0) return <Text style={styles.muted}>{t('org.noSales')}</Text>;

  const max = Math.max(1, ...points.map((p) => p.tickets));
  // Same format as the web.
  const day = (d: string) =>
    new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : `${locale}-KZ`, { day: 'numeric', month: 'short' }).format(
      new Date(`${d}T00:00:00`),
    );
  const sel = selected !== null ? points[selected] : null;

  return (
    <View style={{ gap: space.sm }}>
      <Text style={styles.tooltip} accessibilityLiveRegion="polite">
        {sel ? `${day(sel.date)} · ${t('org.tt.sold')}: ${sel.tickets} · ${t('org.tab.orders')}: ${sel.orders}` : ' '}
      </Text>
      <View style={styles.plot} accessibilityRole="image" accessibilityLabel={t('org.salesOverTime')}>
        {points.map((p, i) => (
          <Pressable
            key={p.date}
            accessibilityRole="button"
            accessibilityLabel={`${day(p.date)}: ${t('org.tt.sold')} ${p.tickets}, ${t('org.tab.orders')} ${p.orders}`}
            onPress={() => setSelected(selected === i ? null : i)}
            style={styles.slot}
          >
            <View
              style={[
                styles.bar,
                selected === i && { backgroundColor: colors.primary },
                { height: `${(p.tickets / max) * 100}%`, minHeight: p.tickets > 0 ? 2 : 0 },
              ]}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.axis}>
        <Text style={styles.small}>{day(points[0].date)}</Text>
        <Text style={styles.small}>
          {t('org.peak')}: {max}
        </Text>
        <Text style={styles.small}>{day(points[points.length - 1].date)}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showTable }}
        onPress={() => setShowTable(!showTable)}
        style={styles.toggle}
      >
        <Text style={styles.link}>
          {showTable ? '▾' : '▸'} {t('org.showTable')}
        </Text>
      </Pressable>
      {showTable && (
        <DataTable
          head={[t('org.date'), t('org.tab.orders'), t('org.tt.sold')]}
          rows={points.map((p) => [day(p.date), p.orders, p.tickets])}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { fontSize: 14, color: colors.textMuted },
  tooltip: { fontSize: 13, color: colors.text, fontWeight: '600', minHeight: 18 },
  plot: {
    height: H,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: GAP,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  slot: { flex: 1, maxWidth: 48, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', backgroundColor: '#A8A29E', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  small: { fontSize: 12, color: colors.textMuted },
  toggle: { minHeight: 44, justifyContent: 'center', borderRadius: radius.sm },
  link: { fontSize: 14, color: colors.primary, fontWeight: '600' },
});
