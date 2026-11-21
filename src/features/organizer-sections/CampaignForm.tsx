import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { platform, type Campaign, type CampaignIn } from '@/api/platform';
import { Checkbox, DateTimeField, ErrorBox, Field, Select } from '@/components/kit';
import { Button } from '@/components/ui';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useI18n } from '@/i18n';
import { optionalZonedToIso } from '@/lib/datetime';
import { colors, space } from '@/theme';

// The web form's input constraints, checked before submitting (the browser does it there).
const CODE = /^[A-Za-z0-9_-]{3,32}$/;
const isInt = (v: string) => /^\d+$/.test(v.trim());

export function CampaignForm({ onCreated }: { onCreated: (c: Campaign) => void }) {
  const { t } = useI18n();
  const { event } = useManagedEvent();
  const empty = {
    name: '',
    code: '',
    discount_type: 'percent' as CampaignIn['discount_type'],
    discount_value: '10',
    max_redemptions: '',
    valid_from: '',
    valid_until: '',
  };
  const [form, setForm] = useState(empty);
  const [typeIds, setTypeIds] = useState<string[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: v });

  // required name; optional code matching the pattern; value: integer ≥ 1 (≤ 100 for
  // percent); optional limit: integer ≥ 1.
  const value = Number(form.discount_value);
  const valid =
    form.name !== '' &&
    (form.code === '' || CODE.test(form.code)) &&
    isInt(form.discount_value) &&
    value >= 1 &&
    (form.discount_type !== 'percent' || value <= 100) &&
    (form.max_redemptions === '' || (isInt(form.max_redemptions) && Number(form.max_redemptions) >= 1));

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      onCreated(
        await platform.createCampaign(event.id, {
          name: form.name,
          code: form.code.trim() || null,
          discount_type: form.discount_type,
          discount_value: Number(form.discount_value),
          max_redemptions: form.max_redemptions ? Number(form.max_redemptions) : null,
          valid_from: optionalZonedToIso(form.valid_from, event.timezone),
          valid_until: optionalZonedToIso(form.valid_until, event.timezone),
          ticket_type_ids: typeIds,
        }),
      );
      setForm(empty);
      setTypeIds([]);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <Field label={t('org.promo.name')} value={form.name} onChangeText={set('name')} />
      <Field
        label={`${t('event.promo')} (${t('org.promo.codeAuto')})`}
        value={form.code}
        onChangeText={set('code')}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={32}
      />
      <Select
        label={t('org.promo.type')}
        value={form.discount_type}
        options={[
          { value: 'percent', label: t('org.promo.percent') },
          { value: 'fixed', label: t('org.promo.fixed') },
        ]}
        onChange={(v) => setForm({ ...form, discount_type: v as CampaignIn['discount_type'] })}
      />
      <Field
        label={t('org.promo.value')}
        keyboardType="number-pad"
        value={form.discount_value}
        onChangeText={set('discount_value')}
      />
      <Field
        label={`${t('org.promo.limit')} (${t('common.optional')})`}
        keyboardType="number-pad"
        value={form.max_redemptions}
        onChangeText={set('max_redemptions')}
      />
      <DateTimeField
        label={`${t('org.promo.from')} (${t('common.optional')})`}
        clearable
        value={form.valid_from}
        onChange={set('valid_from')}
      />
      <DateTimeField
        label={`${t('org.promo.until')} (${t('common.optional')})`}
        clearable
        value={form.valid_until}
        onChange={set('valid_until')}
      />
      {event.ticket_types.length > 1 && (
        <View style={{ gap: space.sm }}>
          <Text style={styles.legend}>{t('org.promo.appliesTo')}</Text>
          {event.ticket_types.map((tt) => (
            <Checkbox
              key={tt.id}
              label={tt.name}
              checked={typeIds.includes(tt.id)}
              onChange={(v) => setTypeIds(v ? [...typeIds, tt.id] : typeIds.filter((x) => x !== tt.id))}
            />
          ))}
        </View>
      )}
      {error !== null && <ErrorBox error={error} />}
      <Button title={t('org.promo.create')} disabled={!valid} loading={busy} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { fontSize: 14, color: colors.textMuted },
});
