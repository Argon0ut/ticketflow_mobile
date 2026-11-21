import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { useAuth } from '@/auth';
import { Button, Card } from '@/components/ui';
import { LOCALES, useI18n } from '@/i18n';
import { colors, space } from '@/theme';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { t, locale, setLocale } = useI18n();

  return (
    <ScrollView contentContainerStyle={styles.container} contentInsetAdjustmentBehavior="automatic">
      <Text style={styles.section}>{t('settings.language')}</Text>
      <Card style={styles.card}>
        {LOCALES.map((l) => {
          const selected = l.code === locale;
          return (
            <Pressable
              key={l.code}
              onPress={() => setLocale(l.code)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={styles.option}
            >
              <Text style={[styles.optionText, selected && styles.selected]}>{l.label}</Text>
              {selected && <Text style={styles.selected}>✓</Text>}
            </Pressable>
          );
        })}
      </Card>

      <Text style={styles.section}>{t('settings.account')}</Text>
      <Card style={styles.card}>
        <Text style={styles.value}>{user?.full_name}</Text>
        <Text style={styles.muted}>{user?.email}</Text>
      </Card>

      <Text style={styles.section}>{t('settings.backend')}</Text>
      <Card>
        <View style={styles.option}>
          <Text style={[styles.value, api.mode === 'mock' && { color: colors.warning }]}>
            {t(`settings.backend.${api.mode}`)}
          </Text>
        </View>
        {api.mode === 'live' && <Text style={styles.muted}>{process.env.EXPO_PUBLIC_API_URL}</Text>}
      </Card>

      <Button title={t('settings.signOut')} variant="danger" onPress={signOut} style={styles.signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.sm },
  section: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginTop: space.md,
  },
  card: { gap: space.xs },
  option: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.sm },
  optionText: { fontSize: 16, color: colors.text },
  selected: { color: colors.primary, fontWeight: '700', fontSize: 16 },
  value: { fontSize: 16, color: colors.text, fontWeight: '600' },
  muted: { fontSize: 14, color: colors.textMuted },
  signOut: { marginTop: space.xl },
});
