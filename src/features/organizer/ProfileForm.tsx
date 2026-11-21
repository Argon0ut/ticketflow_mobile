import { useState } from 'react';
import { View } from 'react-native';

import { platform, type OrganizerProfile, type OrganizerProfileIn } from '@/api/platform';
import { useAuth } from '@/auth';
import { ErrorBox, Field, H1, Muted, Notice, Screen, TextArea } from '@/components/kit';
import { Button, Card } from '@/components/ui';
import { useI18n } from '@/i18n';
import { space } from '@/theme';

// The website's <input type="email"> / <input type="url"> checks.
const EMAIL = /^[^\s@]+@[^\s@]+$/;
const URL_RE = /^[a-z][a-z\d+.-]*:\S+$/i;

/** Organizer profile form (web ProfilePage ProfileForm): saving it grants the organizer role. */
export function ProfileForm({ initial, onSaved }: { initial: Partial<OrganizerProfile>; onSaved: () => Promise<void> }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [form, setForm] = useState<OrganizerProfileIn>({
    display_name: initial.display_name ?? user?.full_name ?? '',
    contact_email: initial.contact_email ?? user?.email ?? '',
    contact_phone: initial.contact_phone ?? '',
    website: initial.website ?? '',
    description: initial.description ?? '',
  });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (k: keyof OrganizerProfileIn) => (v: string) => setForm({ ...form, [k]: v });

  // Same as the web form's `required` / type="email" / type="url" validation.
  const valid =
    form.display_name !== '' && EMAIL.test(form.contact_email) && (!form.website || URL_RE.test(form.website));

  const submit = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await platform.saveOrganizerProfile({
        ...form,
        contact_phone: form.contact_phone || null,
        website: form.website || null,
        description: form.description || null,
      });
      await onSaved();
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const optional = (key: Parameters<typeof t>[0]) => `${t(key)} (${t('common.optional')})`;

  return (
    <View style={{ gap: space.md }}>
      <Field label={t('org.profile.displayName')} value={form.display_name} onChangeText={set('display_name')} />
      <Field
        label={t('org.profile.contactEmail')}
        value={form.contact_email}
        onChangeText={set('contact_email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Field
        label={optional('auth.phone')}
        value={form.contact_phone ?? ''}
        onChangeText={set('contact_phone')}
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <Field
        label={optional('org.profile.website')}
        value={form.website ?? ''}
        onChangeText={set('website')}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextArea
        label={optional('org.profile.description')}
        value={form.description ?? ''}
        onChangeText={set('description')}
      />
      {error !== null && <ErrorBox error={error} />}
      {saved && <Notice tone="success">{t('common.saved')}</Notice>}
      <Button title={t('common.save')} loading={busy} disabled={!valid} onPress={submit} />
    </View>
  );
}

/** Shown to signed-in users without the organizer role (web BecomeOrganizerPage). */
export function BecomeOrganizerPage() {
  const { t } = useI18n();
  const { reloadUser } = useAuth();
  return (
    <Screen>
      <Card style={{ gap: space.md }}>
        <H1>{t('org.become.title')}</H1>
        <Muted>{t('org.become.body')}</Muted>
        <ProfileForm initial={{}} onSaved={reloadUser} />
      </Card>
    </Screen>
  );
}
