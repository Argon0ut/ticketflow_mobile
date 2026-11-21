import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { platform, type StaffAssignment } from '@/api/platform';
import { Checkbox, Empty, ErrorBox, Field, H2, Muted, Screen } from '@/components/kit';
import { Button, Card, Loading } from '@/components/ui';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

// What <input type="email" required> accepts before the web form submits.
const EMAIL = /^[^\s@]+@[^\s@]+$/;

// Event Admins who check attendees in with the mobile app (SRS 4.8).
export default function StaffScreen() {
  const { t } = useI18n();
  const { event } = useManagedEvent();
  const { data, error, isRefreshing, reload, setData } = useLoad(() => platform.staff(event.id), event.id);
  const [email, setEmail] = useState('');
  const [canUndo, setCanUndo] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(e);
    } finally {
      setBusy(false);
    }
  };

  const add = () =>
    run(async () => {
      const added = await platform.addStaff(event.id, email.trim(), canUndo);
      setData([...(data ?? []), added]);
      setEmail('');
      setCanUndo(false);
    });

  const replace = (a: StaffAssignment) => {
    if (data) setData(data.map((x) => (x.id === a.id ? a : x)));
  };

  const confirmRemove = (a: StaffAssignment, list: StaffAssignment[]) =>
    Alert.alert(t('org.staff.removeConfirm', { name: a.full_name }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () =>
          run(async () => {
            await platform.removeStaff(event.id, a.id);
            setData(list.filter((x) => x.id !== a.id));
          }),
      },
    ]);

  if (error)
    return (
      <Screen>
        <ErrorBox error={error} onRetry={reload} />
      </Screen>
    );
  if (!data) return <Loading />;

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Muted>{t('org.staff.intro')}</Muted>
      {actionError !== null && <ErrorBox error={actionError} />}
      {data.length === 0 ? (
        <Empty>{t('org.staff.none')}</Empty>
      ) : (
        <View style={styles.list}>
          {data.map((a, i) => (
            <View key={a.id} style={[styles.item, i > 0 && styles.divider]}>
              <View style={styles.itemHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{a.full_name}</Text>
                  <Text style={styles.meta}>{a.email}</Text>
                </View>
                <Button
                  title={t('common.delete')}
                  variant="danger"
                  style={styles.remove}
                  disabled={busy}
                  onPress={() => confirmRemove(a, data)}
                />
              </View>
              <Checkbox
                label={t('org.staff.canUndo')}
                checked={a.can_undo_check_in}
                onChange={(v) => run(async () => replace(await platform.updateStaff(event.id, a.id, v)))}
              />
            </View>
          ))}
        </View>
      )}

      <Card style={styles.form}>
        <H2>{t('org.staff.add')}</H2>
        <Field
          label={t('auth.email')}
          value={email}
          onChangeText={setEmail}
          hint={t('org.staff.emailHint')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="done"
        />
        <Checkbox label={t('org.staff.canUndo')} checked={canUndo} onChange={setCanUndo} />
        <Button title={t('org.staff.add')} disabled={busy || !EMAIL.test(email.trim())} onPress={add} />
      </Card>
    </Screen>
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
  item: { padding: space.md, gap: space.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 14, color: colors.textMuted },
  remove: { minHeight: 44, paddingHorizontal: space.md },
  form: { gap: space.md },
});
