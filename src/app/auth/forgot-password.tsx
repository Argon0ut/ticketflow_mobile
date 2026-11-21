import { router } from 'expo-router';
import { useState } from 'react';

import { platform } from '@/api/platform';
import { ErrorBox, Field, Muted, Notice, Screen } from '@/components/kit';
import { Button } from '@/components/ui';
import { useSubmit } from '@/features/attendee/auth';
import { useI18n } from '@/i18n';

export default function ForgotPasswordScreen() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { error, busy, run } = useSubmit();

  const submit = () =>
    run(async () => {
      await platform.requestPasswordReset(email);
      setSent(true);
    });

  if (sent) {
    return (
      <Screen>
        <Notice tone="success">{t('auth.linkSent')}</Notice>
        {__DEV__ && <Notice>{t('auth.devMailpit')}</Notice>}
        {/* Email links open the website; the code from the link can be entered here. */}
        <Button title={t('auth.resetTitle')} variant="secondary" onPress={() => router.replace('/auth/reset-password')} />
      </Screen>
    );
  }

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      <Muted>{t('auth.forgotBody')}</Muted>
      <Field
        label={t('auth.email')}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
      />
      {error !== null && <ErrorBox error={error} />}
      <Button title={t('auth.sendLink')} loading={busy} disabled={!email} onPress={submit} />
    </Screen>
  );
}
