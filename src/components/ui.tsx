import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import type { ApiError, TicketStatus } from '@/api';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
// Strong ease-out: the press shows at once and settles without a bounce.
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function Button({ title, variant = 'primary', loading, disabled, style, onPressIn, onPressOut, ...rest }: ButtonProps) {
  const isDisabled = disabled || loading;
  // A pressed button shrinks a little (on the native driver), so every tap gets an answer.
  const [scale] = useState(() => new Animated.Value(1));
  const scaleTo = (toValue: number, duration: number) =>
    Animated.timing(scale, { toValue, duration, easing: EASE_OUT, useNativeDriver: true }).start();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPressIn={(e) => {
        scaleTo(0.97, 120);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scaleTo(1, 200);
        onPressOut?.(e);
      }}
      style={[styles.button, styles[variant], isDisabled && { opacity: 0.6 }, { transform: [{ scale }] }, style]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? colors.primary : colors.primaryText} />
      ) : (
        <Text style={[styles.buttonText, variant === 'secondary' && { color: colors.primary }]}>{title}</Text>
      )}
    </AnimatedPressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Centered({ children }: { children: ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

export function Loading() {
  const { t } = useI18n();
  return (
    <Centered>
      <ActivityIndicator size="large" color={colors.primary} accessibilityLabel={t('common.loading')} />
    </Centered>
  );
}

export function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <Centered>
      <Text style={styles.errorText} accessibilityRole="alert">
        {t(`error.${error.code}`)}
      </Text>
      <Button title={t('common.retry')} variant="secondary" onPress={onRetry} />
    </Centered>
  );
}

const STATUS_COLORS: Record<TicketStatus, string> = {
  valid: colors.neutral,
  checked_in: colors.success,
  cancelled: colors.danger,
  refunded: colors.danger,
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { t } = useI18n();
  const color = STATUS_COLORS[status];
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{t(`ticket.status.${status}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.lg,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.lg },
  errorText: { fontSize: 16, color: colors.text, textAlign: 'center' },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
