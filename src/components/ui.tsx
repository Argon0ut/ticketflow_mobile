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

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Press feedback: the pressed element shrinks to 97% so a tap always gets an answer
 * (100 ms in, 160 ms back, strong ease-out, on the native thread).
 */
export function usePressScale(to = 0.97) {
  const [scale] = useState(() => new Animated.Value(1));
  const animate = (value: number, duration: number) =>
    Animated.timing(scale, { toValue: value, duration, easing: EASE_OUT, useNativeDriver: true }).start();
  return {
    scaleStyle: { transform: [{ scale }] },
    onPressIn: () => animate(to, 100),
    onPressOut: () => animate(1, 160),
  };
}

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Pill buttons, as on the website: black primary, white secondary with a hairline border.
export function Button({ title, variant = 'primary', loading, disabled, style, onPressIn, onPressOut, ...rest }: ButtonProps) {
  const isDisabled = disabled || loading;
  const press = usePressScale();
  const textColor = variant === 'primary' ? colors.primaryText : variant === 'danger' ? colors.danger : colors.text;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={[styles.button, styles[variant], isDisabled && styles[`${variant}Disabled`], press.scaleStyle, style]}
      onPressIn={(e) => {
        press.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        press.onPressOut();
        onPressOut?.(e);
      }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }, isDisabled && variant !== 'primary' && { opacity: 0.45 }]}>
          {title}
        </Text>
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
      <ActivityIndicator color={colors.text} accessibilityLabel={t('common.loading')} />
    </Centered>
  );
}

export function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const { t, tError } = useI18n();
  return (
    <Centered>
      <Text style={styles.errorText} accessibilityRole="alert">
        {tError(error.code)}
      </Text>
      <Button title={t('common.retry')} variant="secondary" onPress={onRetry} />
    </Centered>
  );
}

const STATUS_COLORS: Record<TicketStatus, { fg: string; bg: string }> = {
  valid: { fg: colors.neutral, bg: '#F5F5F4' },
  checked_in: { fg: colors.success, bg: '#ECFDF5' },
  cancelled: { fg: colors.danger, bg: '#FFF1F2' },
  refunded: { fg: colors.danger, bg: '#FFF1F2' },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { t } = useI18n();
  const { fg, bg } = STATUS_COLORS[status];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <Text style={[styles.badgeText, { color: fg }]}>{t(`ci.ticket.status.${status}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  primaryDisabled: { backgroundColor: colors.border },
  secondary: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: colors.borderStrong },
  secondaryDisabled: {},
  danger: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: '#FECDD3' },
  dangerDisabled: {},
  buttonText: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg - 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.lg,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.lg },
  errorText: { fontSize: 16, color: colors.text, textAlign: 'center' },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
