import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SupportCase } from '@/api/platform';
import { Badge } from '@/components/kit';
import { useI18n } from '@/i18n';
import { STATUS_TONE } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

/** Support cases as one grouped list; each row opens the case (web CaseList). */
export function CaseList({ cases }: { cases: SupportCase[] }) {
  const { t, dateTime } = useI18n();
  return (
    <View style={styles.list}>
      {cases.map((c, i) => (
        <Link key={c.id} href={{ pathname: '/support/[caseId]', params: { caseId: c.id } }} asChild>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.subject} numberOfLines={1}>
              {c.subject}
            </Text>
            <Text style={styles.meta}>
              {t(`caseCategory.${c.category}`)}
              {c.event_title && ` · ${c.event_title}`} · {c.requester.full_name} ·{' '}
              {dateTime(c.last_message_at, 'Asia/Almaty')}
            </Text>
            <View style={styles.badges}>
              {c.escalated && <Badge tone="danger">{t('support.escalated')}</Badge>}
              <Badge tone={STATUS_TONE[c.status]}>{t(`caseStatus.${c.status}`)}</Badge>
            </View>
          </Pressable>
        </Link>
      ))}
    </View>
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
  row: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs, minHeight: 44 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  subject: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 14, color: colors.textMuted },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
