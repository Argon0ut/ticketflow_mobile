import { useState } from 'react';
import { View } from 'react-native';

import type { EventCategory, EventIn, OrganizerEvent, Visibility } from '@/api/platform';
import { DateTimeField, ErrorBox, Field, Select, TextArea } from '@/components/kit';
import { Button } from '@/components/ui';
import { useI18n } from '@/i18n';
import { isoToZoned, optionalIsoToZoned, optionalZonedToIso, zonedToIso } from '@/lib/datetime';
import { CATEGORIES } from '@/lib/labels';
import { space } from '@/theme';

const VISIBILITIES: Visibility[] = ['public', 'unlisted', 'private'];
const TIMEZONES = ['Asia/Almaty', 'Asia/Aqtobe', 'Asia/Aqtau', 'Asia/Atyrau', 'Asia/Oral', 'Asia/Qostanay', 'Asia/Qyzylorda'];

/** The web form's <input type="number" min={1}>: a whole number ≥ 1. */
export const isPositiveInt = (v: string) => /^\d+$/.test(v) && Number(v) >= 1;

// Create and edit form (web EventForm). Times are typed as the event's local wall clock.
export function EventForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: OrganizerEvent;
  submitLabel: string;
  onSubmit: (body: EventIn) => Promise<void>;
}) {
  const { t } = useI18n();
  const tz0 = initial?.timezone ?? 'Asia/Almaty';
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    category: (initial?.category ?? 'meetup') as EventCategory,
    venue_name: initial?.venue_name ?? '',
    venue_address: initial?.venue_address ?? '',
    venue_city: initial?.venue_city ?? '',
    timezone: tz0,
    starts_at: initial ? isoToZoned(initial.starts_at, tz0) : '',
    ends_at: initial ? isoToZoned(initial.ends_at, tz0) : '',
    visibility: (initial?.visibility ?? 'public') as Visibility,
    registration_opens_at: optionalIsoToZoned(initial?.registration_opens_at, tz0),
    registration_closes_at: optionalIsoToZoned(initial?.registration_closes_at, tz0),
    capacity: initial?.capacity?.toString() ?? '',
  });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: v });

  // The web form's `required` and `min={1}` constraints.
  const valid =
    form.title !== '' &&
    form.venue_name !== '' &&
    form.venue_address !== '' &&
    form.venue_city !== '' &&
    form.starts_at !== '' &&
    form.ends_at !== '' &&
    (form.capacity === '' || isPositiveInt(form.capacity));

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        title: form.title,
        description: form.description,
        category: form.category,
        venue_name: form.venue_name,
        venue_address: form.venue_address,
        venue_city: form.venue_city,
        timezone: form.timezone,
        starts_at: zonedToIso(form.starts_at, form.timezone),
        ends_at: zonedToIso(form.ends_at, form.timezone),
        visibility: form.visibility,
        registration_opens_at: optionalZonedToIso(form.registration_opens_at, form.timezone),
        registration_closes_at: optionalZonedToIso(form.registration_closes_at, form.timezone),
        capacity: form.capacity ? Number(form.capacity) : null,
      });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const optional = (key: Parameters<typeof t>[0]) => `${t(key)} (${t('common.optional')})`;

  return (
    <View style={{ gap: space.md }}>
      <Field label={t('org.event.title')} maxLength={200} value={form.title} onChangeText={set('title')} />
      <TextArea label={t('org.event.description')} value={form.description} onChangeText={set('description')} />
      <Select
        label={t('org.event.category')}
        value={form.category}
        options={CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) }))}
        onChange={set('category')}
      />
      <Select
        label={t('org.event.visibility')}
        value={form.visibility}
        options={VISIBILITIES.map((v) => ({ value: v, label: t(`visibility.${v}`) }))}
        onChange={set('visibility')}
      />
      <Field label={t('org.event.venueName')} value={form.venue_name} onChangeText={set('venue_name')} />
      <Field label={t('org.event.venueAddress')} value={form.venue_address} onChangeText={set('venue_address')} />
      <Field label={t('events.city')} value={form.venue_city} onChangeText={set('venue_city')} />
      <DateTimeField label={t('org.event.startsAt')} value={form.starts_at} onChange={set('starts_at')} />
      <DateTimeField label={t('org.event.endsAt')} value={form.ends_at} onChange={set('ends_at')} />
      <Select
        label={t('org.event.timezone')}
        value={form.timezone}
        options={TIMEZONES.map((z) => ({ value: z, label: z }))}
        onChange={set('timezone')}
      />
      <DateTimeField
        label={optional('org.event.regOpens')}
        value={form.registration_opens_at}
        onChange={set('registration_opens_at')}
        clearable
      />
      <DateTimeField
        label={optional('org.event.regCloses')}
        value={form.registration_closes_at}
        onChange={set('registration_closes_at')}
        clearable
      />
      <Field
        label={optional('org.event.capacity')}
        keyboardType="number-pad"
        value={form.capacity}
        onChangeText={set('capacity')}
      />
      {error !== null && <ErrorBox error={error} />}
      <Button title={submitLabel} loading={busy} disabled={!valid} onPress={submit} />
    </View>
  );
}
