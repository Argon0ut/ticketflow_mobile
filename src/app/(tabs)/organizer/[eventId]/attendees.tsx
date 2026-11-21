import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { Badge, Empty, ErrorBox, Field, Pager, Screen, Select, type Tone } from '@/components/kit';
import { Button } from '@/components/ui';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useDebounced } from '@/hooks/useDebounced';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

const LIMIT = 50;
const TICKET_TONE: Record<string, Tone> = { valid: 'success', checked_in: 'info', cancelled: 'danger', refunded: 'danger' };
const STATUSES = ['valid', 'checked_in', 'cancelled', 'refunded'] as const;

// Issued tickets of the event with search, filters and CSV export (web AttendeesTab).
export default function AttendeesScreen() {
  const { t, dateTime } = useI18n();
  const { event } = useManagedEvent();
  const [q, setQ] = useDebounced('');
  const [status, setStatus] = useState('');
  const [typeId, setTypeId] = useState('');
  const [offset, setOffset] = useState(0);
  const [csvError, setCsvError] = useState<unknown>(null);
  const [csvBusy, setCsvBusy] = useState(false);
  const { data, error, isRefreshing, reload } = useLoad(
    () => platform.attendees(event.id, { q, ticket_status: status, ticket_type_id: typeId, limit: LIMIT, offset }),
    JSON.stringify([event.id, q, status, typeId, offset]),
  );

  const exportCsv = async () => {
    setCsvError(null);
    setCsvBusy(true);
    try {
      await platform.shareAttendeesCsv(event.id);
    } catch (e) {
      setCsvError(e);
    } finally {
      setCsvBusy(false);
    }
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={reload}>
      <Field
        label={t('org.search')}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        onChangeText={(v) => {
          setQ(v);
          setOffset(0);
        }}
      />
      <Select
        label={t('org.status')}
        value={status}
        options={[{ value: '', label: t('org.all') }, ...STATUSES.map((s) => ({ value: s, label: t(`ticketStatus.${s}`) }))]}
        onChange={(v) => (setStatus(v), setOffset(0))}
      />
      <Select
        label={t('org.tab.tickets')}
        value={typeId}
        options={[{ value: '', label: t('org.all') }, ...event.ticket_types.map((tt) => ({ value: tt.id, label: tt.name }))]}
        onChange={(v) => (setTypeId(v), setOffset(0))}
      />
      <Button title="⬇ CSV" variant="secondary" loading={csvBusy} onPress={exportCsv} />
      {csvError !== null && <ErrorBox error={csvError} />}

      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : data.items.length === 0 ? (
        <Empty>{t('org.noAttendees')}</Empty>
      ) : (
        <>
          <View style={styles.list}>
            {data.items.map((tk, i) => (
              <View key={tk.id} style={[styles.item, i > 0 && styles.divider]}>
                <View style={styles.itemHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{tk.attendee_name}</Text>
                    <Text style={styles.meta}>{tk.attendee_email}</Text>
                  </View>
                  <Badge tone={TICKET_TONE[tk.status]}>{t(`ticketStatus.${tk.status}`)}</Badge>
                </View>
                <Text style={styles.meta}>
                  {tk.ticket_type_name} · {t('org.issued')}: {dateTime(tk.issued_at, event.timezone)}
                </Text>
              </View>
            ))}
          </View>
          <Pager total={data.total} offset={offset} limit={LIMIT} onChange={setOffset} />
        </>
      )}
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
  item: { padding: space.md, gap: space.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  itemHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
});
