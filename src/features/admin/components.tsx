import type { ReactNode } from 'react';
import { View } from 'react-native';

import { hasRole, useAuth } from '@/auth';
import { Field, Notice, RequireAuth } from '@/components/kit';
import { useI18n } from '@/i18n';
import { space } from '@/theme';

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { t } = useI18n();
  if (!hasRole(user, 'platform_admin'))
    return (
      <View style={{ padding: space.lg }}>
        <Notice tone="warning">{t('error.forbidden')}</Notice>
      </View>
    );
  return <>{children}</>;
}

/** Admin screens need an account with the platform_admin role (web RequireAuth + RequireAdmin). */
export function AdminGate({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <RequireAdmin>{children}</RequireAdmin>
    </RequireAuth>
  );
}

/** Search field for the admin lists; reports every keystroke (callers debounce). */
export function SearchBox({ onChange }: { onChange: (v: string) => void }) {
  const { t } = useI18n();
  return (
    <Field
      label={t('org.search')}
      placeholder={t('org.search')}
      onChangeText={onChange}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      clearButtonMode="while-editing"
      inputMode="search"
    />
  );
}
