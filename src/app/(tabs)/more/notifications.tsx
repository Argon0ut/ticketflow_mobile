import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { platform, type Notification } from '@/api/platform';
import { Checkbox, Empty, ErrorBox, Pager, RequireAuth, Screen } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { appHref } from '@/features/support/links';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';
import { useUnread } from '@/features/support/unread';

const LIMIT = 30;
// Called from the press handler only, never during render.
const nowIso = () => new Date().toISOString();

// In-app notifications (SRS 4.10); the same events also go out by email.
function NotificationsList() {
  const { refresh: refreshUnread } = useUnread();
  const { t, dateTime } = useI18n();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [offset, setOffset] = useState(0);
  const { data, error, reload, setData, isRefreshing } = useLoad(
    () => platform.notifications({ unread_only: unreadOnly, limit: LIMIT, offset }),
    JSON.stringify([unreadOnly, offset]),
  );

  const markRead = async (n: Notification) => {
    if (n.read_at || !data) return;
    await platform.markRead(n.id).catch(() => {});
    refreshUnread();
    const now = nowIso();
    setData({
      ...data,
      unread: Math.max(0, data.unread - 1),
      items: data.items.map((x) => (x.id === n.id ? { ...x, read_at: now } : x)),
    });
  };

  const open = (n: Notification) => {
    markRead(n);
    if (!n.link) return;
    const href = appHref(n.link);
    if (href) router.push(href, { withAnchor: true }); // may open another tab
    else if (/^https?:\/\//i.test(n.link)) Linking.openURL(n.link).catch(() => {});
  };

  const markAll = async () => {
    try {
      await platform.markAllRead();
      reload();
      refreshUnread();
    } catch {
      // Same as the website: a failed "read all" leaves the list as it is.
    }
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <View style={styles.toolbar}>
        <Checkbox
          label={t('notif.unreadOnly')}
          checked={unreadOnly}
          onChange={(v) => {
            setUnreadOnly(v);
            setOffset(0);
          }}
        />
        <Button title={t('notif.markAll')} variant="secondary" disabled={!data?.unread} onPress={markAll} />
      </View>
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>{t('notif.none')}</Empty>
      ) : (
        <>
          <View style={styles.list}>
            {data.items.map((n, i) => (
              <Pressable
                key={n.id}
                accessibilityRole={n.link ? 'link' : 'button'}
                onPress={() => open(n)}
                style={({ pressed }) => [styles.item, i > 0 && styles.divider, pressed && { opacity: 0.7 }]}
              >
                <View style={styles.titleRow}>
                  {!n.read_at && <View style={styles.dot} accessibilityLabel={t('notif.unread')} />}
                  <Text style={[styles.title, !n.read_at && styles.unread]}>{n.title}</Text>
                </View>
                <Text style={styles.body}>{n.body}</Text>
                <Text style={styles.date}>{dateTime(n.created_at, 'Asia/Almaty')}</Text>
              </Pressable>
            ))}
          </View>
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

export default function NotificationsScreen() {
  return (
    <RequireAuth>
      <NotificationsList />
    </RequireAuth>
  );
}

const styles = StyleSheet.create({
  toolbar: { gap: space.md },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  item: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: 2, minHeight: 44 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  title: { flex: 1, fontSize: 16, color: colors.text },
  unread: { fontWeight: '700' },
  body: { fontSize: 14, color: colors.textMuted },
  date: { fontSize: 12, color: colors.textMuted },
});
