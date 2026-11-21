import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { platform } from '@/api/platform';
import { ErrorBox, Field, Notice, Screen } from '@/components/kit';
import { Button } from '@/components/ui';
import { useSubmit } from '@/features/attendee/auth';
import { useI18n } from '@/i18n';

// Target of the link in the password-reset email.
export default function ResetPasswordScreen() {
  const { t } = useI18n();
  const params = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(params.token ?? '');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const { error, busy, run } = useSubmit();

  if (done) {
    return (
      <Screen>
        <Notice tone="success">{t('auth.resetDone')}</Notice>
        <Button title={t('auth.toLogin')} onPress={() => router.replace('/auth/login')} />
      </Screen>
    );
  }

  const submit = () =>
    run(async () => {
      await platform.confirmPasswordReset(token.trim(), password);
      setDone(true);
    });

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      {!params.token && (
        <Field
          label={t('auth.token')}
          hint={t('auth.tokenHint')}
          autoCapitalize="none"
          autoCorrect={false}
          value={token}
          onChangeText={setToken}
        />
      )}
      <Field
        label={t('auth.newPassword')}
        hint={t('auth.passwordHint')}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={password}
        onChangeText={setPassword}
      />
      {error !== null && <ErrorBox error={error} />}
      <Button
        title={t('auth.resetSubmit')}
        loading={busy}
        disabled={!token.trim() || password.length < 8}
        onPress={submit}
      />
    </Screen>
  );
}
