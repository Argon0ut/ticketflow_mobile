import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { platform, type CaseCategory, type CaseKind } from '@/api/platform';
import { hasRole, useAuth } from '@/auth';
import { ErrorBox, Field, Notice, RequireAuth, Screen, Select, TextArea } from '@/components/kit';
import { Button, Card } from '@/components/ui';
import { useI18n } from '@/i18n';
import { ATTENDEE_CATEGORIES, ORGANIZER_CATEGORIES } from '@/lib/labels';
import { space } from '@/theme';

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || null;

/**
 * New case. Opened with context from an event, order or ticket screen
 * (event_id, order_id, ticket_id, key — the website's query names), or as an
 * organizer's platform request.
 */
function NewCase() {
  const { t } = useI18n();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ event_id?: string; order_id?: string; ticket_id?: string; key?: string }>();
  const eventId = one(params.event_id);
  const orderId = one(params.order_id);
  const ticketId = one(params.ticket_id);
  const hasContext = !!(eventId || orderId || ticketId);
  const canAskPlatform = hasRole(user, 'organizer');
  const [kind, setKind] = useState<CaseKind>(hasContext || !canAskPlatform ? 'attendee' : 'organizer');
  const categories = kind === 'attendee' ? ATTENDEE_CATEGORIES : ORGANIZER_CATEGORIES;
  const [category, setCategory] = useState<CaseCategory>(categories[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const created = await platform.openCase({
        kind,
        category,
        subject,
        message,
        event_id: eventId,
        order_id: orderId,
        ticket_id: ticketId,
        event_key: one(params.key),
      });
      router.replace({ pathname: '/support/[caseId]', params: { caseId: created.id } });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card style={{ gap: space.md }}>
        {hasContext && <Notice>{t('support.contextAttached')}</Notice>}
        {!hasContext && kind === 'attendee' && <Notice>{t('support.needContext')}</Notice>}
        {canAskPlatform && !hasContext && (
          <Select
            label={t('support.to')}
            value={kind}
            options={[
              { value: 'organizer', label: t('support.toPlatform') },
              { value: 'attendee', label: t('support.toOrganizer') },
            ]}
            onChange={(v) => {
              const k = v as CaseKind;
              setKind(k);
              setCategory((k === 'attendee' ? ATTENDEE_CATEGORIES : ORGANIZER_CATEGORIES)[0]);
            }}
          />
        )}
        <Select
          label={t('support.category')}
          value={category}
          options={categories.map((c) => ({ value: c, label: t(`caseCategory.${c}`) }))}
          onChange={(v) => setCategory(v as CaseCategory)}
        />
        <Field label={t('support.subject')} maxLength={200} value={subject} onChangeText={setSubject} />
        <TextArea label={t('support.message')} numberOfLines={5} value={message} onChangeText={setMessage} />
        {error !== null && <ErrorBox error={error} />}
        {/* The website's `required` fields: both must be non-empty. */}
        <Button title={t('support.send')} disabled={busy || !subject || !message} loading={busy} onPress={submit} />
      </Card>
    </Screen>
  );
}

export default function NewCaseScreen() {
  return (
    <RequireAuth>
      <NewCase />
    </RequireAuth>
  );
}
