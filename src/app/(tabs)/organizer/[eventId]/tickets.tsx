import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { platform, type TicketType, type TicketTypeIn } from '@/api/platform';
import { Badge, Checkbox, DateTimeField, Empty, ErrorBox, Field, H2, Muted, Row, Screen, TextArea } from '@/components/kit';
import { Button, Card } from '@/components/ui';
import { isPositiveInt } from '@/features/organizer/EventForm';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useI18n } from '@/i18n';
import { optionalIsoToZoned, optionalZonedToIso } from '@/lib/datetime';
import { colors, radius, space } from '@/theme';

type FormState = {
  name: string;
  description: string;
  quantity: string;
  max_per_order: string;
  sales_start_at: string;
  sales_end_at: string;
  is_hidden: boolean;
};

function toForm(tt: TicketType | undefined, tz: string): FormState {
  return {
    name: tt?.name ?? '',
    description: tt?.description ?? '',
    quantity: tt?.quantity.toString() ?? '100',
    max_per_order: tt?.max_per_order.toString() ?? '10',
    sales_start_at: optionalIsoToZoned(tt?.sales_start_at, tz),
    sales_end_at: optionalIsoToZoned(tt?.sales_end_at, tz),
    is_hidden: tt?.is_hidden ?? false,
  };
}

// The backend MVP has no payments: every ticket type is free (price 0).
function TicketTypeForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: TicketType;
  onSubmit: (b: TicketTypeIn) => Promise<void>;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const { event } = useManagedEvent();
  const [form, setForm] = useState(() => toForm(initial, event.timezone));
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: Exclude<keyof FormState, 'is_hidden'>) => (v: string) => setForm({ ...form, [k]: v });

  // The web form's `required` and `min={1}` constraints.
  const valid = form.name !== '' && isPositiveInt(form.quantity) && isPositiveInt(form.max_per_order);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        name: form.name,
        description: form.description || null,
        price: 0,
        quantity: Number(form.quantity),
        max_per_order: Number(form.max_per_order),
        sales_start_at: optionalZonedToIso(form.sales_start_at, event.timezone),
        sales_end_at: optionalZonedToIso(form.sales_end_at, event.timezone),
        is_hidden: form.is_hidden,
      });
      if (!initial) setForm(toForm(undefined, event.timezone));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const optional = (key: Parameters<typeof t>[0]) => `${t(key)} (${t('common.optional')})`;

  return (
    <View style={{ gap: space.md }}>
      <Field label={t('org.tt.name')} value={form.name} onChangeText={set('name')} />
      <Row>
        <View style={styles.flex}>
          <Field
            label={t('org.tt.quantity')}
            keyboardType="number-pad"
            value={form.quantity}
            onChangeText={set('quantity')}
          />
        </View>
        <View style={styles.flex}>
          <Field
            label={t('org.tt.maxPerOrder')}
            keyboardType="number-pad"
            value={form.max_per_order}
            onChangeText={set('max_per_order')}
          />
        </View>
      </Row>
      <TextArea label={optional('org.event.description')} value={form.description} onChangeText={set('description')} />
      <DateTimeField
        label={optional('org.tt.salesStart')}
        value={form.sales_start_at}
        onChange={set('sales_start_at')}
        clearable
      />
      <DateTimeField label={optional('org.tt.salesEnd')} value={form.sales_end_at} onChange={set('sales_end_at')} clearable />
      <Checkbox label={t('org.tt.hidden')} checked={form.is_hidden} onChange={(v) => setForm({ ...form, is_hidden: v })} />
      <Text style={styles.hint}>{t('org.tt.freeOnly')}</Text>
      {error !== null && <ErrorBox error={error} />}
      <Row>
        <Button
          title={initial ? t('common.save') : t('org.tt.add')}
          loading={busy}
          disabled={!valid}
          onPress={submit}
          style={styles.flex}
        />
        {onCancel && <Button title={t('common.cancel')} variant="secondary" onPress={onCancel} style={styles.flex} />}
      </Row>
    </View>
  );
}

// Web TicketsTab: ticket type CRUD with sales counters (SRS 4.3).
export default function EventTicketsScreen() {
  const { t } = useI18n();
  const { event, reload } = useManagedEvent();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const editable = event.status !== 'cancelled' && event.phase !== 'completed';

  const remove = (tt: TicketType) =>
    Alert.alert(t('org.tt.deleteConfirm', { name: tt.name }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          setError(null);
          try {
            await platform.deleteTicketType(event.id, tt.id);
            reload();
          } catch (e) {
            setError(e);
          }
        },
      },
    ]);

  return (
    <Screen refreshing={false} onRefresh={reload}>
      {error !== null && <ErrorBox error={error} />}
      {event.ticket_types.length === 0 ? (
        <Empty>{t('org.tt.none')}</Empty>
      ) : (
        event.ticket_types.map((tt) => (
          <Card key={tt.id} style={styles.card}>
            {editing === tt.id ? (
              <TicketTypeForm
                initial={tt}
                onCancel={() => setEditing(null)}
                onSubmit={async (body) => {
                  await platform.updateTicketType(event.id, tt.id, body);
                  setEditing(null);
                  reload();
                }}
              />
            ) : (
              <>
                <View style={{ gap: space.xs }}>
                  <Row style={{ flexWrap: 'wrap' }}>
                    <Text style={styles.name}>{tt.name}</Text>
                    {tt.is_hidden && <Badge>{t('org.tt.hiddenBadge')}</Badge>}
                  </Row>
                  {tt.description && <Muted>{tt.description}</Muted>}
                  <Text style={styles.hint}>{t('event.max', { n: tt.max_per_order })}</Text>
                </View>
                {editable && (
                  <Row>
                    <Button
                      title={t('common.edit')}
                      variant="secondary"
                      style={[styles.flex, styles.smallButton]}
                      onPress={() => setEditing(tt.id)}
                    />
                    <Button
                      title={t('common.delete')}
                      variant="danger"
                      style={[styles.flex, styles.smallButton]}
                      onPress={() => remove(tt)}
                    />
                  </Row>
                )}
                {/* Available, reserved, sold, refunded and checked-in counts (SRS 4.3). */}
                <View style={styles.counters}>
                  {(
                    [
                      ['org.tt.quantity', tt.quantity],
                      ['org.tt.available', tt.available],
                      ['org.tt.reserved', tt.reserved],
                      ['org.tt.sold', tt.sold],
                      ['org.checkedIn', tt.checked_in],
                      ['ticket.cancelled', tt.cancelled],
                      ['ticket.refunded', tt.refunded],
                    ] as const
                  ).map(([label, value]) => (
                    <View key={label} style={styles.counter}>
                      <Text style={styles.counterValue}>{value}</Text>
                      <Text style={styles.hint} numberOfLines={1}>
                        {t(label)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </Card>
        ))
      )}

      {editable && (
        <Card style={styles.card}>
          <H2>{t('org.tt.add')}</H2>
          <TicketTypeForm
            onSubmit={async (body) => {
              await platform.createTicketType(event.id, body);
              reload();
            }}
          />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: space.md },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted },
  smallButton: { minHeight: 44 },
  counters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  counter: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    padding: space.sm,
  },
  counterValue: { fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
});
