import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { Button } from '@/components/ui';
import { LOCALES, useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(t(`error.${e instanceof ApiError ? e.code : 'server'}`));
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={styles.langRow}>
          {LOCALES.map((l) => (
            <Text
              key={l.code}
              onPress={() => setLocale(l.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: l.code === locale }}
              style={[styles.lang, l.code === locale && styles.langActive]}
            >
              {l.label}
            </Text>
          ))}
        </View>

        <Text style={styles.brand}>{t('appName')}</Text>
        <Text style={styles.title}>{t('signIn.title')}</Text>
        <Text style={styles.subtitle}>{t('signIn.subtitle')}</Text>

        <TextInput
          style={styles.input}
          placeholder={t('signIn.email')}
          accessibilityLabel={t('signIn.email')}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          value={email}
          onChangeText={setEmail}
          returnKeyType="next"
        />
        <TextInput
          style={styles.input}
          placeholder={t('signIn.password')}
          accessibilityLabel={t('signIn.password')}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
          returnKeyType="go"
        />
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        <Button
          title={t('signIn.submit')}
          onPress={submit}
          loading={submitting}
          disabled={!email || !password}
        />
        {api.mode === 'mock' && <Text style={styles.hint}>{t('signIn.demoHint')}</Text>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, justifyContent: 'center', padding: space.xl, gap: space.md },
  langRow: { position: 'absolute', top: space.lg, right: space.xl, flexDirection: 'row', gap: space.md },
  lang: { color: colors.textMuted, fontSize: 14, paddingVertical: space.xs },
  langActive: { color: colors.primary, fontWeight: '700' },
  brand: { color: colors.primary, fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 15, marginBottom: space.md },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    minHeight: 52,
    fontSize: 16,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 14 },
  hint: { color: colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: space.sm },
});
