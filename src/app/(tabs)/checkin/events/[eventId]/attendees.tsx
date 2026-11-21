import { Link, useLocalSearchParams, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { api } from '@/api';
import { ErrorState, Loading, TicketStatusBadge } from '@/components/ui';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

const DEBOUNCE_MS = 300;

export default function AttendeesScreen() {
  const { eventId, q: initialQuery } = useLocalSearchParams<{ eventId: string; q?: string }>();
  const { t } = useI18n();
  // Also mounted inside the full-screen scanner flow (/scan/...): keep details there.
  const inScanner = useSegments()[0] === 'scan';
  const [input, setInput] = useState(initialQuery ?? '');
  const [query, setQuery] = useState(input);

  useEffect(() => {
    const id = setTimeout(() => setQuery(input), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [input]);

  const { data, error, isLoading, isRefreshing, refresh } = useApiQuery(
    () => api.searchAttendees(eventId, query),
    [eventId, query],
  );

  return (
    <View style={styles.root}>
      <TextInput
        style={styles.search}
        placeholder={t('ci.attendees.search')}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t('ci.attendees.search')}
        value={input}
        onChangeText={setInput}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        returnKeyType="search"
      />
      {isLoading ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refresh} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
          ListEmptyComponent={<Text style={styles.empty}>{t('ci.attendees.empty')}</Text>}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Link
              href={
                inScanner
                  ? { pathname: '/scan/[eventId]/attendee/[ticketId]', params: { eventId, ticketId: item.id } }
                  : { pathname: '/checkin/events/[eventId]/attendee/[ticketId]', params: { eventId, ticketId: item.id } }
              }
              asChild
            >
              <Pressable accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <View style={styles.rowMain}>
                  <Text style={styles.name}>{item.attendee_name}</Text>
                  <Text style={styles.meta}>
                    {item.ticket_type_name}
                    {/* Ticket IDs are UUIDs; the prefix is enough to search by. */}
                    {item.seat ? ` · ${item.seat.row}/${item.seat.number}` : ''} · {item.id.slice(0, 8)}
                  </Text>
                </View>
                <TicketStatusBadge status={item.status} />
              </Pressable>
            </Link>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  search: {
    margin: space.lg,
    marginBottom: space.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    minHeight: 48,
    fontSize: 16,
    color: colors.text,
  },
  list: { paddingBottom: space.xxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.bg },
  rowMain: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: space.xxl },
});
