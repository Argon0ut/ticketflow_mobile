import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { platform, type AdminUser, type AssignableRole } from '@/api/platform';
import { Badge, Checkbox, ConfirmAction, Empty, ErrorBox, Pager, Screen, kitStyles } from '@/components/kit';
import { Button, Loading } from '@/components/ui';
import { AdminGate, SearchBox } from '@/features/admin/components';
import { useDebounced } from '@/hooks/useDebounced';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

const LIMIT = 25;
const ROLES: AssignableRole[] = ['attendee', 'organizer', 'platform_admin'];

function AdminUsers() {
  const { t } = useI18n();
  const [q, setQ] = useDebounced('');
  const [suspended, setSuspended] = useState(false);
  const [offset, setOffset] = useState(0);
  const { data, error, reload, setData, isRefreshing } = useLoad(
    () => platform.adminUsers({ q: q || undefined, suspended: suspended || undefined, limit: LIMIT, offset }),
    JSON.stringify([q, suspended, offset]),
  );
  const [actionError, setActionError] = useState<unknown>(null);
  const replace = (u: AdminUser) => {
    if (data) setData({ ...data, items: data.items.map((x) => (x.id === u.id ? u : x)) });
  };

  const toggleRole = async (u: AdminUser, role: AssignableRole, on: boolean) => {
    setActionError(null);
    const current = u.roles.filter((r): r is AssignableRole => (ROLES as string[]).includes(r));
    try {
      replace(await platform.setRoles(u.id, on ? [...current, role] : current.filter((r) => r !== role)));
    } catch (e) {
      setActionError(e);
    }
  };

  const unsuspend = async (u: AdminUser) => {
    setActionError(null);
    try {
      replace(await platform.unsuspendUser(u.id));
    } catch (e) {
      setActionError(e);
    }
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <SearchBox
        onChange={(v) => {
          setQ(v);
          setOffset(0);
        }}
      />
      <Checkbox
        label={t('admin.onlySuspended')}
        checked={suspended}
        onChange={(v) => {
          setSuspended(v);
          setOffset(0);
        }}
      />
      {actionError !== null && <ErrorBox error={actionError} />}
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>{t('admin.noResults')}</Empty>
      ) : (
        <>
          {data.items.map((u) => (
            <View key={u.id} style={[kitStyles.card, styles.card]}>
              <Text style={styles.name}>{u.full_name}</Text>
              {(u.is_suspended || !u.email_verified) && (
                <View style={styles.badges}>
                  {u.is_suspended && <Badge tone="danger">{t('admin.suspended')}</Badge>}
                  {!u.email_verified && <Badge>{t('admin.unverified')}</Badge>}
                </View>
              )}
              <Text style={styles.muted}>{u.email}</Text>
              {u.suspended_reason && <Text style={styles.reason}>{u.suspended_reason}</Text>}
              <View style={styles.roles}>
                {ROLES.map((r) => (
                  <Checkbox
                    key={r}
                    label={t(`role.${r}`)}
                    checked={u.roles.includes(r)}
                    onChange={(v) => toggleRole(u, r, v)}
                  />
                ))}
              </View>
              {u.is_suspended ? (
                <Button title={t('admin.unsuspend')} variant="secondary" onPress={() => unsuspend(u)} />
              ) : (
                <ConfirmAction
                  label={t('admin.suspend')}
                  title={t('admin.suspendUser', { name: u.full_name })}
                  reasonLabel={t('org.reason')}
                  reasonRequired
                  onConfirm={async (reason) => replace(await platform.suspendUser(u.id, reason))}
                />
              )}
            </View>
          ))}
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
    </Screen>
  );
}

export default function AdminUsersScreen() {
  return (
    <AdminGate>
      <AdminUsers />
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  muted: { fontSize: 14, color: colors.textMuted },
  reason: { fontSize: 12, color: colors.danger },
  roles: { gap: space.xs },
});
