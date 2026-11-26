import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { platform, type EventSummary } from '@/api/platform';
import { Cover, Orb, Scrim, TearLine } from '@/components/art';
import { Empty, ErrorBox, Tappable } from '@/components/kit';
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

  const filtered = Boolean(q || city || category);
  const featured = !filtered && data ? (data.items.find((e) => e.cover_image_url) ?? data.items[0]) : undefined;

  const header = (
    <View style={styles.header}>
      <View style={styles.hero}>
        <View style={styles.orbs}>
          <Orb category="concert" size={56} />
          <Orb category="meetup" size={40} style={styles.orbOverlap} />
          <Orb category="festival" size={28} style={styles.orbOverlap} />
        </View>
        <Text accessibilityRole="header" style={styles.heroTitle}>
          {t('home.title')}
        </Text>
        <Text style={styles.lead}>{t('home.lead')}</Text>
      </View>

      {/* One search bar, as on ticket sites: title and city stacked in a single field group. */}
      <View style={styles.searchGroup}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('events.search')}
            accessibilityLabel={t('events.search')}
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
            style={styles.searchInput}
          />
        </View>
        <View style={styles.searchDivider} />
        <View style={styles.searchRow}>
          <Ionicons name="location-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={city}
            onChangeText={(v) => {
              setCity(v);
              setMore([]);
            }}
            placeholder={t('events.city')}
            accessibilityLabel={t('events.city')}
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            style={styles.searchInput}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroller}
        accessibilityLabel={t('events.categories')}
      >
        {['' as const, ...CATEGORIES].map((c) => {
          const active = category === c;
          return (
            <Pressable
              key={c || 'all'}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setCategory(c);
                setMore([]);
              }}
              style={({ pressed }) => [
                styles.chip,
                active ? styles.chipActive : styles.chipIdle,
                pressed && { transform: [{ scale: 0.97 }] },
              ]}
            >
              <Orb category={c || 'all'} size={22} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {c ? t(`category.${c}`) : t('events.all')}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {featured && <FeaturedBanner event={featured} />}

      <View style={styles.sectionHead}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {t('events.title')}
        </Text>
        {data && <Text style={styles.count}>{data.total}</Text>}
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
      ListHeaderComponent={header}
      ListEmptyComponent={
        error ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : isLoading ? (
          <ActivityIndicator color={colors.text} accessibilityLabel={t('common.loading')} />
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

// The next event, as a big banner (ticket sites lead with one).
function FeaturedBanner({ event: e }: { event: EventSummary }) {
  const { t, dateTime } = useI18n();
  return (
    <Link href={{ pathname: '/events/[eventId]', params: { eventId: e.id } }} asChild>
      <Tappable accessibilityLabel={e.title} style={styles.banner} pressedStyle={styles.pressed}>
        {e.cover_image_url ? (
          <>
            <Cover event={e} orbSize={0} style={StyleSheet.absoluteFill} />
            <Scrim />
          </>
        ) : (
          <Orb category={e.category} size={260} style={styles.bannerOrb} />
        )}
        <View style={styles.bannerBody}>
          <View style={styles.bannerPill}>
            <Text style={styles.bannerPillText}>
              {t('events.featured')} · {t(`category.${e.category}`)}
            </Text>
          </View>
          <Text style={styles.bannerTitle}>{e.title}</Text>
          <Text style={styles.bannerMeta}>
            {dateTime(e.starts_at, e.timezone)} · {e.venue_name}
          </Text>
          <View style={styles.bannerButton}>
            <Text style={styles.bannerButtonText}>{t('event.register')}</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.text} />
          </View>
        </View>
      </Tappable>
    </Link>
  );
}

// A poster card shaped like a ticket: cover on top, a tear line, details below.
function EventCard({ event: e }: { event: EventSummary }) {
  const { t, time, dayMonth } = useI18n();
  const { width } = useWindowDimensions();
  const { day, month } = dayMonth(e.starts_at, e.timezone);
  return (
    <Link href={{ pathname: '/events/[eventId]', params: { eventId: e.id } }} asChild>
      <Tappable accessibilityRole="button" accessibilityLabel={e.title} style={styles.card} pressedStyle={styles.pressed}>
        <View>
          <Cover event={e} orbSize={(width - space.lg * 2) * 0.48} style={styles.cover} />
          <View style={styles.dateBadge}>
            <Text style={styles.dateDay}>{day}</Text>
            <Text style={styles.dateMonth}>{month}</Text>
          </View>
          {e.phase === 'active' && (
            <View style={styles.live}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>{t('phase.active')}</Text>
            </View>
          )}
        </View>
        <TearLine />
        <View style={styles.cardBody}>
          <Text style={styles.category}>{t(`category.${e.category}`)}</Text>
          <Text style={styles.title}>{e.title}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={15} color={colors.textMuted} />
            <Text style={styles.meta} numberOfLines={1}>
              {e.venue_name}, {e.venue_city}
            </Text>
            <Text style={styles.time}>{time(e.starts_at, e.timezone)}</Text>
          </View>
        </View>
      </Tappable>
    </Link>
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.xl, paddingBottom: space.xxl * 2 },
  header: { gap: space.xl, marginBottom: -space.sm },
  hero: { gap: space.md, paddingTop: space.sm },
  orbs: { flexDirection: 'row', alignItems: 'flex-end' },
  orbOverlap: { marginLeft: -10 },
  heroTitle: { fontSize: 34, lineHeight: 38, fontWeight: '700', letterSpacing: -1.2, color: colors.text },
  lead: { fontSize: 16, lineHeight: 23, color: colors.neutral },
  searchGroup: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    shadowColor: '#0C0A09',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 50 },
  searchInput: { flex: 1, minHeight: 50, fontSize: 16, color: colors.text },
  searchDivider: { height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.border },
  chipsScroller: { marginHorizontal: -space.lg },
  chips: { gap: space.sm, paddingHorizontal: space.lg },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: 40,
    paddingLeft: 9,
    paddingRight: space.lg,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  chipIdle: { backgroundColor: colors.surface, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '500', color: colors.neutral },
  chipTextActive: { color: colors.primaryText },
  banner: {
    minHeight: 320,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.primary,
    justifyContent: 'flex-end',
  },
  bannerOrb: { position: 'absolute', right: -70, top: -30 },
  bannerBody: { padding: space.xl, gap: space.md },
  bannerPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 4,
  },
  bannerPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },
  bannerTitle: { color: '#FFFFFF', fontSize: 30, lineHeight: 33, fontWeight: '700', letterSpacing: -1 },
  bannerMeta: { color: 'rgba(255,255,255,0.75)', fontSize: 15 },
  bannerButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: 44,
    paddingHorizontal: space.lg + 4,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
  },
  bannerButtonText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.6, color: colors.text },
  count: { fontSize: 14, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  footer: { gap: space.sm, marginTop: space.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg - 4,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.96 },
  cover: { aspectRatio: 4 / 3 },
  dateBadge: {
    position: 'absolute',
    left: space.md,
    top: space.md,
    width: 50,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: radius.sm + 2,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  dateDay: { fontSize: 19, lineHeight: 21, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  dateMonth: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted },
  live: {
    position: 'absolute',
    right: space.md,
    top: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: '#10B981',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  liveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  cardBody: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.lg, gap: 4 },
  category: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted },
  title: { fontSize: 18, lineHeight: 23, fontWeight: '600', letterSpacing: -0.3, color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.sm },
  meta: { flex: 1, fontSize: 14, color: colors.neutral },
  time: { fontSize: 14, color: colors.textMuted, fontVariant: ['tabular-nums'] },
});
