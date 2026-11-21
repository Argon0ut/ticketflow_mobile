import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { platform, type EventSummary } from '@/api/platform';
import { Empty, ErrorBox, Field, Select, kitStyles } from '@/components/kit';
import { Button } from '@/components/ui';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { CATEGORIES } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

const PAGE = 12;

export default function EventsScreen() {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [more, setMore] = useState<EventSummary[]>([]);
  const [moreError, setMoreError] = useState<unknown>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Debounce the text search into the query.
  useEffect(() => {
    const id = setTimeout(() => {
      if (search === q) return;
      setQ(search.trim());
      setMore([]);
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const { data, error, isLoading, isRefreshing, reload } = useLoad(
    () => platform.events({ q, city, category, limit: PAGE, offset: 0 }),
    JSON.stringify([q, city, category]),
  );
  const items = [...(data?.items ?? []), ...more];

  const loadMore = async () => {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await platform.events({ q, city, category, limit: PAGE, offset: items.length });
      setMore((m) => [...m, ...page.items]);
    } catch (e) {
      setMoreError(e);
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = () => {
    setMore([]);
    reload();
  };

  const filters = (
    <View style={styles.filters}>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder={t('events.search')}
        accessibilityLabel={t('events.search')}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        clearButtonMode="while-editing"
        autoCorrect={false}
        style={styles.search}
      />
      <View style={styles.row}>
        <View style={styles.cell}>
          <Field
            label={t('events.city')}
            value={city}
            onChangeText={(v) => {
              setCity(v);
              setMore([]);
            }}
          />
        </View>
        <View style={styles.cell}>
          <Select
            label={t('org.event.category')}
            value={category}
            options={[
              { value: '', label: t('events.allCategories') },
              ...CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) })),
            ]}
            onChange={(v) => {
              setCategory(v);
              setMore([]);
            }}
          />
        </View>
      </View>
    </View>
  );

  const showList = !error && !isLoading;

  return (
    <FlatList
      data={showList ? items : []}
      keyExtractor={(e) => e.id}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.list}
      refreshing={isRefreshing}
      onRefresh={refresh}
      ListHeaderComponent={filters}
      ListEmptyComponent={
        error ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} accessibilityLabel={t('common.loading')} />
        ) : (
          <Empty>{t('events.empty')}</Empty>
        )
      }
      ListFooterComponent={
        showList && data && items.length < data.total ? (
          <View style={styles.footer}>
            {moreError !== null && <ErrorBox error={moreError} />}
            <Button title={t('events.loadMore')} variant="secondary" loading={loadingMore} onPress={loadMore} />
          </View>
        ) : undefined
      }
      renderItem={({ item }) => <EventCard event={item} />}
    />
  );
}

function EventCard({ event: e }: { event: EventSummary }) {
  const { t, dateTime } = useI18n();
  return (
    <Link href={{ pathname: '/events/[eventId]', params: { eventId: e.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={e.title}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
      >
        {e.cover_image_url ? (
          <Image source={{ uri: e.cover_image_url }} style={styles.cover} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[styles.cover, styles.coverPlaceholder]} />
        )}
        <View style={styles.cardBody}>
          <Text style={styles.category}>
            {t(`category.${e.category}`)}
            {e.phase === 'active' && <Text style={styles.active}>{`  ● ${t('phase.active')}`}</Text>}
          </Text>
          <Text style={styles.title}>{e.title}</Text>
          <Text style={styles.meta}>{dateTime(e.starts_at, e.timezone)}</Text>
          <Text style={styles.meta}>
            {e.venue_name}, {e.venue_city}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  filters: { gap: space.sm, marginBottom: space.sm },
  search: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.text,
  },
  row: { flexDirection: 'row', gap: space.sm },
  cell: { flex: 1 },
  footer: { gap: space.sm, marginTop: space.sm },
  card: { ...kitStyles.card, padding: 0, overflow: 'hidden', gap: 0 },
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.border },
  coverPlaceholder: { backgroundColor: '#6366F1' },
  cardBody: { padding: space.lg, gap: space.xs },
  category: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase', color: colors.primary },
  active: { color: colors.success },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontSize: 14, color: colors.textMuted },
});
