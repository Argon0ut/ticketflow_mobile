import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, useSegments } from 'expo-router';
import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { Ticket, TicketStatus } from '@/api';
import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { ErrorState, Loading } from '@/components/ui';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

const DEBOUNCE_MS = 300;

type IconName = ComponentProps<typeof Ionicons>['name'];

// Status = color + icon + text (never color alone).
const STATUS_LOOK: Record<TicketStatus, { fg: string; bg: string; icon: IconName }> = {
  valid: { fg: '#334155', bg: '#F1F5F9', icon: 'ellipse-outline' },
  checked_in: { fg: '#065F46', bg: '#D1FAE5', icon: 'checkmark-circle' },
  cancelled: { fg: '#991B1B', bg: '#FEE2E2', icon: 'close-circle' },
  refunded: { fg: '#991B1B', bg: '#FEE2E2', icon: 'close-circle' },
};

const FILTERS = ['all', 'valid', 'checked_in', 'cancelled'] as const;
type Filter = (typeof FILTERS)[number];

function matches(filter: Filter, status: TicketStatus) {
  if (filter === 'all') return true;
  if (filter === 'cancelled') return status === 'cancelled' || status === 'refunded';
  return status === filter;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

export default function AttendeesScreen() {
  const { eventId, q: initialQuery } = useLocalSearchParams<{ eventId: string; q?: string }>();
  const { t } = useI18n();
  // Also mounted inside the full-screen scanner flow (/scan/...): keep details there.
  const inScanner = useSegments()[0] === 'scan';
  const [input, setInput] = useState(initialQuery ?? '');
  const [query, setQuery] = useState(input);
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    const id = setTimeout(() => setQuery(input), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [input]);

  const { data, setData, error, isLoading, isRefreshing, refresh } = useApiQuery(
    () => api.searchAttendees(eventId, query),
    [eventId, query],
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, valid: 0, checked_in: 0, cancelled: 0 };
    for (const tk of data ?? []) for (const f of FILTERS) if (matches(f, tk.status)) c[f] += 1;
    return c;
  }, [data]);
  const shown = useMemo(() => (data ?? []).filter((tk) => matches(filter, tk.status)), [data, filter]);

  const filterLabel = (f: Filter) => (f === 'all' ? t('org.all') : t(`ci.ticket.status.${f}`));

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('ci.attendees.search')}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t('ci.attendees.search')}
            value={input}
            onChangeText={setInput}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {/* Keep the current results on screen while the next search loads. */}
          {isLoading && data ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : input !== '' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('ci.common.cancel')}
              onPress={() => setInput('')}
              hitSlop={10}
            >
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {FILTERS.map((f) => {
            const active = f === filter;
            return (
              <Pressable
                key={f}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(f)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{filterLabel(f)}</Text>
                <View style={[styles.chipCount, active && styles.chipCountActive]}>
                  <Text style={[styles.chipCountText, active && styles.chipTextActive]}>{counts[f]}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refresh} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="person-outline" size={28} color={colors.textMuted} />
              </View>
              <Text style={styles.emptyText}>{t('ci.attendees.empty')}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <AttendeeRow
              item={item}
              eventId={eventId}
              inScanner={inScanner}
              onUpdated={(updated) => setData((data ?? []).map((x) => (x.id === updated.id ? updated : x)))}
            />
          )}
        />
      )}
    </View>
  );
}

function AttendeeRow({
  item,
  eventId,
  inScanner,
  onUpdated,
}: {
  item: Ticket;
  eventId: string;
  inScanner: boolean;
  onUpdated: (ticket: Ticket) => void;
}) {
  const { t, tError, formatTime } = useI18n();
  const { handleUnauthorized } = useAuth();
  const [busy, setBusy] = useState(false);
  const look = STATUS_LOOK[item.status];
  const status =
    item.status === 'checked_in' && item.checked_in_at
      ? `${t('ci.ticket.status.checked_in')} · ${formatTime(item.checked_in_at)}`
      : t(`ci.ticket.status.${item.status}`);
  const voided = item.status === 'cancelled' || item.status === 'refunded';

  // Same request and feedback as "Check in manually" on the attendee screen,
  // without opening it: the fast path at the door.
  const checkIn = async () => {
    setBusy(true);
    try {
      const result = await api.checkIn(eventId, item.id);
      if (result.ticket) onUpdated(result.ticket);
      if (result.result === 'admitted') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        Alert.alert(t(`ci.result.${result.result}`), t(`ci.result.${result.result}.body`));
      }
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'server';
      if (code === 'unauthorized') handleUnauthorized();
      Alert.alert(tError(code));
    } finally {
      setBusy(false);
    }
  };

  const href = inScanner
    ? ({ pathname: '/scan/[eventId]/attendee/[ticketId]', params: { eventId, ticketId: item.id } } as const)
    : ({ pathname: '/checkin/events/[eventId]/attendee/[ticketId]', params: { eventId, ticketId: item.id } } as const);

  // A separate card per attendee; actions are explicit buttons at the bottom
  // so it is obvious what can be tapped.
  return (
    <View style={styles.card} accessible={false}>
      <View style={styles.info}>
        <View style={[styles.avatar, { backgroundColor: look.bg }]}>
          <Text style={[styles.avatarText, { color: look.fg }]}>{initials(item.attendee_name)}</Text>
        </View>
        <View style={styles.main}>
          <Text style={[styles.name, voided && styles.voided]} numberOfLines={1}>
            {item.attendee_name}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {item.attendee_email}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.type} numberOfLines={1}>
              {item.ticket_type_name}
              {item.seat ? ` · ${item.seat.row}/${item.seat.number}` : ''}
            </Text>
            {/* Ticket IDs are UUIDs; the prefix is enough to search by. */}
            <Text style={styles.ticketId}>#{item.id.slice(0, 8)}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.status, { backgroundColor: look.bg }]}>
        <Ionicons name={look.icon} size={16} color={look.fg} />
        <Text style={[styles.statusText, { color: look.fg }]}>{status}</Text>
      </View>

      <View style={styles.actions}>
        {/* Plain Pressable + router.push: Link asChild drops function styles (layout broke). */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('ci.result.details')}: ${item.attendee_name}`}
          onPress={() => router.push(href)}
          style={({ pressed }) => [styles.action, styles.actionSecondary, pressed && styles.actionPressed]}
        >
          <Ionicons name="person-circle-outline" size={18} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]} numberOfLines={1}>
            {t('ci.result.details')}
          </Text>
        </Pressable>
        {item.status === 'valid' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('ci.ticket.checkInShort')}: ${item.attendee_name}`}
            accessibilityState={{ busy }}
            disabled={busy}
            onPress={checkIn}
            style={({ pressed }) => [styles.action, styles.actionPrimary, (pressed || busy) && styles.actionPressed]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.primaryText} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={18} color={colors.primaryText} />
                <Text style={[styles.actionText, { color: colors.primaryText }]} numberOfLines={1}>
                  {t('ci.ticket.checkInShort')}
                </Text>
              </>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.surface,
    paddingTop: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginHorizontal: space.lg,
    paddingHorizontal: space.md,
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: space.sm },
  chips: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: space.md,
    paddingRight: 6,
    minHeight: 34,
    borderRadius: 999,
    backgroundColor: colors.bg,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  chipTextActive: { color: colors.primaryText },
  chipCount: {
    minWidth: 22,
    paddingHorizontal: 6,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  chipCountActive: { backgroundColor: 'rgba(255,255,255,0.22)' },
  chipCountText: { fontSize: 12, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  list: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 },
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  info: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800' },
  main: { flex: 1, gap: 3 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  voided: { textDecorationLine: 'line-through', color: colors.textMuted },
  email: { fontSize: 13, color: colors.textMuted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  type: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: colors.text },
  ticketId: { fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
  },
  statusText: { fontSize: 14, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: space.md },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
  },
  actionSecondary: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.surface },
  actionPrimary: { backgroundColor: colors.success },
  actionPressed: { opacity: 0.7 },
  actionText: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  empty: { alignItems: 'center', gap: space.md, marginTop: space.xxl * 2 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center' },
});
