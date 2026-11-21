import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { platform } from '@/api/platform';
import { useAuth } from '@/auth';
import { ErrorBox, Field, H1, Muted, Notice, Screen } from '@/components/kit';
import { Button } from '@/components/ui';
import { useI18n } from '@/i18n';
import { colors } from '@/theme';

type State = 'idle' | 'pending' | 'ok' | { error: unknown };

// Target of the confirmation link in the verification email.
export default function VerifyEmailScreen() {
  const { t } = useI18n();
  const { user, reloadUser } = useAuth();
  const params = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState('');
  const [state, setState] = useState<State>(params.token ? 'pending' : 'idle');
  const started = useRef(false);

  const verify = useCallback(
    (value: string) => {
      setState('pending');
      platform.verifyEmail(value).then(
        () => {
          setState('ok');
          if (user) reloadUser().catch(() => {});
        },
        (e: unknown) => setState({ error: e }),
      );
    },
    [user, reloadUser],
  );

  useEffect(() => {
    // The token is single-use: it must not be sent twice.
    if (!params.token || started.current) return;
    started.current = true;
    verify(params.token);
  }, [params.token, verify]);

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      <H1>{t('auth.checkEmailTitle')}</H1>
      {state === 'pending' ? (
        <>
          <ActivityIndicator size="large" color={colors.primary} />
          <Muted>{t('auth.verifying')}</Muted>
        </>
      ) : state === 'ok' ? (
        <Notice tone="success">{t('auth.verified')}</Notice>
      ) : (
        <>
          {state !== 'idle' && <ErrorBox error={state.error} />}
          {!params.token && (
            <>
              <Field
                label={t('auth.token')}
                hint={t('auth.tokenHint')}
                autoCapitalize="none"
                autoCorrect={false}
                value={token}
                onChangeText={setToken}
              />
              <Button title={t('common.confirm')} disabled={!token.trim()} onPress={() => verify(token.trim())} />
            </>
          )}
        </>
      )}
      <Button title={t('nav.events')} variant="secondary" onPress={() => router.dismissTo('/events')} />
    </Screen>
  );
}
