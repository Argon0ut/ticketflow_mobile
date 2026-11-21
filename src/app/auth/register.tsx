import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth';
import { ErrorBox, Field, H1, Notice, Screen } from '@/components/kit';
import { Button } from '@/components/ui';
import { useSubmit } from '@/features/attendee/auth';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

export default function RegisterScreen() {
  const { t, locale } = useI18n();
  const { register } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [done, setDone] = useState(false);
  const { error, busy, run } = useSubmit();
  const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: v });

  if (done) {
    return (
      <Screen>
        <H1>{t('auth.checkEmailTitle')}</H1>
        <Text style={styles.text}>{t('auth.checkEmailBody', { email: form.email })}</Text>
        {__DEV__ && <Notice>{t('auth.devMailpit')}</Notice>}
        {/* Web: "Register" back to the event when it started there (?next=), else "Events". */}
        <Button
          title={next ? t('event.register') : t('nav.events')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/events'))}
        />
      </Screen>
    );
  }

  const submit = () =>
    run(async () => {
      await register({ ...form, locale });
      setDone(true);
    });

  const valid = form.full_name !== '' && form.email !== '' && form.password.length >= 8;

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      <Field
        label={t('auth.fullName')}
        autoComplete="name"
        textContentType="name"
        value={form.full_name}
        onChangeText={set('full_name')}
      />
      <Field
        label={t('auth.email')}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={form.email}
        onChangeText={set('email')}
      />
      <Field
        label={`${t('auth.phone')} (${t('common.optional')})`}
        autoComplete="tel"
        textContentType="telephoneNumber"
        keyboardType="phone-pad"
        value={form.phone}
        onChangeText={set('phone')}
      />
      <Field
        label={t('auth.password')}
        hint={t('auth.passwordHint')}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.password}
        onChangeText={set('password')}
      />
      {error !== null && <ErrorBox error={error} />}
      <Button title={t('auth.registerSubmit')} loading={busy} disabled={!valid} onPress={submit} />
      <View style={styles.row}>
        <Text style={styles.text}>{t('auth.haveAccount')}</Text>
        <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.replace('/auth/login')}>
          <Text style={styles.link}>{t('nav.login')}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, flexWrap: 'wrap' },
  text: { fontSize: 15, color: colors.text },
  link: { fontSize: 15, color: colors.primary, fontWeight: '700', paddingVertical: space.sm },
});
