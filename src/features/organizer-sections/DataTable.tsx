import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, space } from '@/theme';

/**
 * The web's analytics <table> on a phone: one block per row, the first column as
 * its title and the other columns as label/value pairs (numbers right-aligned).
 */
export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <View style={styles.table}>
      {rows.map((r, i) => (
        <View key={i} style={[styles.row, i > 0 && styles.divider]}>
          <Text style={styles.title}>{r[0]}</Text>
          {r.slice(1).map((c, j) => (
            <View key={j} style={styles.pair}>
              <Text style={styles.label}>{head[j + 1]}</Text>
              <Text style={styles.value}>{c}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: { padding: space.md, gap: 2 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  title: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  pair: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  label: { fontSize: 14, color: colors.textMuted, flexShrink: 1 },
  value: { fontSize: 14, color: colors.text, fontVariant: ['tabular-nums'] },
});
