import { Link, router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { hasRole, useAuth } from '@/auth';
import { H2, Screen, Segments } from '@/components/kit';
import { Button, Card } from '@/components/ui';
import { useUnread } from '@/features/support/unread';
import { LOCALES, useI18n, type Locale } from '@/i18n';
import { colors, space } from '@/theme';

function MenuRow({ href, label, trailing, first }: { href: Href; label: string; trailing?: string; first?: boolean }) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={trailing ? `${label}: ${trailing}` : label}
        style={({ pressed }) => [styles.row, !first && styles.divider, pressed && { opacity: 0.6 }]}
      >
        <Text style={styles.rowLabel}>{label}</Text>
        {trailing ? (
          <View style={styles.count}>
            <Text style={styles.countText}>{trailing}</Text>
          </View>
        ) : null}
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </Link>
  );
}

// Unread counter (the website's NotificationBell), shared with the tab badge.
function NotificationsRow() {
  const { t } = useI18n();
  const { unread, refresh } = useUnread();
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  return (
    <MenuRow
      first
      href="/more/notifications"
      label={t('notif.title')}
      trailing={unread > 0 ? (unread > 99 ? '99+' : String(unread)) : undefined}
    />
  );
}

// The website's header navigation, as a phone menu.
export default function MoreScreen() {
  const { t, locale, setLocale } = useI18n();
  const { user, logout } = useAuth();

  return (
    <Screen>
      <H2>{t('more.account')}</H2>
      <Card style={styles.account}>
        {user ? (
          <>
            <Text style={styles.name}>{user.full_name}</Text>
            <Text style={styles.muted}>{user.email}</Text>
          </>
        ) : (
          <>
            <Link href="/auth/login" asChild>
              <Button title={t('nav.login')} />
            </Link>
            <Link href="/auth/register" asChild>
              <Button title={t('nav.register')} variant="secondary" />
            </Link>
          </>
        )}
      </Card>

      <Card style={styles.menu}>
        {user && <NotificationsRow />}
        {user && <MenuRow href="/more/support" label={t('support.title')} />}
        {hasRole(user, 'platform_admin') && <MenuRow href="/more/admin" label={t('admin.title')} />}
        <MenuRow first={!user} href="/more/settings" label={t('ci.settings.title')} />
      </Card>

      <H2>{t('more.language')}</H2>
      <Segments<Locale>
        items={LOCALES.map((l) => ({ key: l.code, label: l.label }))}
        value={locale}
        onChange={setLocale}
      />

      {user && (
        <Button
          title={t('nav.logout')}
          variant="danger"
          style={styles.logout}
          onPress={async () => {
            await logout();
            router.navigate('/events');
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { gap: space.sm },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  menu: { paddingVertical: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowLabel: { flex: 1, fontSize: 16, color: colors.text },
  count: { minWidth: 24, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: colors.danger },
  countText: { color: colors.primaryText, fontSize: 12, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  chevron: { fontSize: 22, color: colors.textMuted },
  logout: { marginTop: space.md },
});
