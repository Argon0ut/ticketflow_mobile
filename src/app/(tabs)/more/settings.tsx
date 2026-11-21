import { StyleSheet, Text } from 'react-native';

import { api } from '@/api';
import { Screen } from '@/components/kit';
import { Card } from '@/components/ui';
import { useI18n } from '@/i18n';
import { colors, space } from '@/theme';

// App settings. Language, account and sign-out live on the More screen.
export default function SettingsScreen() {
  const { t } = useI18n();

  return (
    <Screen contentStyle={styles.container}>
      <Text style={styles.section}>{t('ci.settings.backend')}</Text>
      <Card style={styles.card}>
        <Text style={[styles.value, api.mode === 'mock' && { color: colors.warning }]}>
          {t(`ci.settings.backend.${api.mode}`)}
        </Text>
        {api.mode === 'live' && <Text style={styles.muted}>{process.env.EXPO_PUBLIC_API_URL}</Text>}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm },
  section: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginTop: space.md,
  },
  card: { gap: space.xs },
  value: { fontSize: 16, color: colors.text, fontWeight: '600' },
  muted: { fontSize: 14, color: colors.textMuted },
});
