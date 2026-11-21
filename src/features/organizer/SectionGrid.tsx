import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { OrganizerEvent } from '@/api/platform';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

import { EVENT_SECTIONS, type EventSection } from './managedEvent';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Each section gets its own icon and tint so the grid can be scanned at a glance.
const SECTION_LOOK: Record<EventSection, { icon: IconName; tint: string; bg: string }> = {
  tickets: { icon: 'pricetags-outline', tint: '#4F46E5', bg: '#EEF2FF' },
  attendees: { icon: 'people-outline', tint: '#0284C7', bg: '#E0F2FE' },
  orders: { icon: 'receipt-outline', tint: '#059669', bg: '#D1FAE5' },
  staff: { icon: 'id-card-outline', tint: '#7C3AED', bg: '#EDE9FE' },
  campaigns: { icon: 'megaphone-outline', tint: '#DB2777', bg: '#FCE7F3' },
  analytics: { icon: 'stats-chart-outline', tint: '#D97706', bg: '#FEF3C7' },
  history: { icon: 'time-outline', tint: '#475569', bg: '#F1F5F9' },
  support: { icon: 'chatbubbles-outline', tint: '#0D9488', bg: '#CCFBF1' },
};

/** The web's event tab bar as a grid of section cards. */
export function SectionGrid({ event }: { event: OrganizerEvent }) {
  const { t } = useI18n();
  // Counts the event already carries; other sections load their own data.
  const counts: Partial<Record<EventSection, number>> = {
    tickets: event.ticket_types.length,
    attendees: event.registered,
  };

  return (
    <View style={styles.grid}>
      {EVENT_SECTIONS.map((s) => {
        const look = SECTION_LOOK[s];
        const label = t(`org.tab.${s}`);
        const count = counts[s];
        return (
          <Link key={s} href={{ pathname: `/organizer/[eventId]/${s}` as const, params: { eventId: event.id } }} asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={count !== undefined ? `${label}: ${count}` : label}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.top}>
                <View style={[styles.bubble, { backgroundColor: look.bg }]}>
                  <Ionicons name={look.icon} size={22} color={look.tint} />
                </View>
                {count !== undefined && <Text style={[styles.count, { color: look.tint }]}>{count}</Text>}
              </View>
              <View style={styles.bottom}>
                <Text style={styles.label} numberOfLines={1}>
                  {label}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </View>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 104,
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  bubble: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  label: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.text },
});
