import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth';
import { ErrorBox, Field, Screen } from '@/components/kit';
import { Button } from '@/components/ui';
import { useCloseModal, useSubmit } from '@/features/attendee/auth';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

export default function LoginScreen() {
  const { t } = useI18n();
  const { login } = useAuth();
  // `next=event`: opened from an event page (the website's ?next=), passed on to registration.
  const { next } = useLocalSearchParams<{ next?: string }>();
  const close = useCloseModal();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, run } = useSubmit();

  const submit = () =>
    run(async () => {
      await login(email, password);
      close();
    });

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      <Field
        label={t('auth.email')}
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        returnKeyType="next"
      />
      <Field
        label={t('auth.password')}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        value={password}
        onChangeText={setPassword}
        returnKeyType="go"
        onSubmitEditing={() => email && password && !busy && submit()}
      />
      {error !== null && <ErrorBox error={error} />}
      <Button title={t('auth.loginSubmit')} loading={busy} disabled={!email || !password} onPress={submit} />
      <View style={styles.links}>
        <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.replace('/auth/forgot-password')}>
          <Text style={styles.link}>{t('auth.forgot')}</Text>
        </Pressable>
        <View style={styles.row}>
          <Text style={styles.text}>{t('auth.noAccount')}</Text>
          <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.replace({ pathname: '/auth/register', params: next ? { next } : {} })}>
            <Text style={[styles.link, styles.bold]}>{t('nav.register')}</Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: { gap: space.md, alignItems: 'center', marginTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
  text: { fontSize: 15, color: colors.text },
  link: { fontSize: 15, color: colors.primary, paddingVertical: space.sm },
  bold: { fontWeight: '700' },
});
