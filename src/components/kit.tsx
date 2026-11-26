// Mobile versions of the website's building blocks (components/ui.tsx and
// components/kit.tsx), so ported screens keep the same structure.
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Link, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api';
import { useAuth } from '@/auth';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';

import { Button } from './ui';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export const toneColors: Record<Tone, { bg: string; fg: string; border: string }> = {
  neutral: { bg: '#F5F5F4', fg: '#44403C', border: '#E7E5E4' },
  success: { bg: '#ECFDF5', fg: '#065F46', border: '#A7F3D0' },
  warning: { bg: '#FFFBEB', fg: '#78350F', border: '#FDE68A' },
  danger: { bg: '#FFF1F2', fg: '#9F1239', border: '#FECDD3' },
  info: { bg: '#F0F9FF', fg: '#075985', border: '#BAE6FD' },
};

/** Scrollable page body with standard padding; pass `onRefresh` for pull-to-refresh. */
export function Screen({
  children,
  refreshing = false,
  onRefresh,
  contentStyle,
  ...rest
}: ScrollViewProps & { refreshing?: boolean; onRefresh?: () => void; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.screen, contentStyle]}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[styles.h1, style]}>
      {children}
    </Text>
  );
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[styles.h2, style]}>
      {children}
    </Text>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Notice({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  const c = toneColors[tone];
  return (
    <View style={[styles.notice, { backgroundColor: c.bg, borderColor: c.border }]}>
      {typeof children === 'string' ? <Text style={{ color: c.fg, fontSize: 15 }}>{children}</Text> : children}
    </View>
  );
}

/** Translated API error with an optional retry, like the website's ErrorBox. */
export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t, tError } = useI18n();
  const code = error instanceof ApiError ? error.code : 'server';
  const c = toneColors.danger;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, styles.row, { backgroundColor: c.bg, borderColor: c.border, flexWrap: 'wrap' }]}
    >
      <Text style={{ color: c.fg, fontSize: 15, flexShrink: 1 }}>{tError(code)}</Text>
      {onRetry && (
        <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={8}>
          <Text style={{ color: c.fg, fontWeight: '700', textDecorationLine: 'underline' }}>{t('common.retry')}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const c = toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text style={[styles.badgeText, { color: c.fg }]}>{children}</Text>
    </View>
  );
}

export function Field({
  label,
  hint,
  style,
  ...input
}: TextInputProps & { label: string; hint?: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, input.multiline && styles.textarea, style]}
        {...input}
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

export function TextArea(props: TextInputProps & { label: string; hint?: string }) {
  return <Field multiline numberOfLines={4} textAlignVertical="top" {...props} />;
}

export interface Option {
  value: string;
  label: string;
}

/** A labelled picker that opens a bottom sheet with the options (the web's <select>). */
export function Select({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? ''}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.input, styles.row, { justifyContent: 'space-between' }, disabled && { opacity: 0.5 }]}
      >
        <Text style={{ fontSize: 16, color: colors.text, flexShrink: 1 }} numberOfLines={1}>
          {current?.label ?? '—'}
        </Text>
        <Text style={{ color: colors.textMuted }}>▾</Text>
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)} closeLabel={t('common.close')}>
        {options.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: o.value === value }}
            onPress={() => {
              onChange(o.value);
              setOpen(false);
            }}
            style={styles.option}
          >
            <Text style={[styles.optionText, o.value === value && { color: colors.primary, fontWeight: '700' }]}>
              {o.value === value ? '✓ ' : ''}
              {o.label}
            </Text>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

/** The web's checkbox as a native switch row. */
export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between' }]}>
      <Text style={{ fontSize: 15, color: colors.text, flexShrink: 1 }}>{label}</Text>
      <Switch accessibilityLabel={label} value={checked} onValueChange={onChange} />
    </View>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {sub ? <Text style={styles.hint}>{sub}</Text> : null}
    </View>
  );
}

/** Two stats per row on a phone. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <View style={styles.statGrid}>{children}</View>;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={[styles.muted, { textAlign: 'center' }]}>{children}</Text>
    </View>
  );
}

export function Pager({
  total,
  offset,
  limit,
  onChange,
}: {
  total: number;
  offset: number;
  limit: number;
  onChange: (o: number) => void;
}) {
  if (total <= limit) return null;
  return (
    <View style={[styles.row, { justifyContent: 'flex-end' }]}>
      <Text style={styles.muted}>
        {offset + 1}–{Math.min(offset + limit, total)} / {total}
      </Text>
      <Button
        title="←"
        variant="secondary"
        style={styles.pagerButton}
        disabled={offset === 0}
        onPress={() => onChange(Math.max(0, offset - limit))}
      />
      <Button
        title="→"
        variant="secondary"
        style={styles.pagerButton}
        disabled={offset + limit >= total}
        onPress={() => onChange(offset + limit)}
      />
    </View>
  );
}

/** Horizontal section switcher (the web's tab bar under a page title). */
export function Segments<K extends string>({
  items,
  value,
  onChange,
}: {
  items: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segments}>
      {items.map((i) => {
        const active = i.key === value;
        return (
          <Pressable
            key={i.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(i.key)}
            style={[styles.segment, active ? styles.segmentActive : styles.segmentIdle]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{i.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/**
 * A Pressable that can sit inside `<Link asChild>`. Link's Slot merges the
 * child's `style` as a plain object, so a `({ pressed }) => …` style written
 * on a Pressable there is silently dropped (no layout, no card). Pass a plain
 * style here; the pressed feedback is applied inside.
 */
export function Tappable({
  style,
  pressedStyle,
  ...rest
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; pressedStyle?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [style, pressed && (pressedStyle ?? styles.pressedDefault)]}
    />
  );
}

/** Flattens styles for a child of `<Link asChild>` (its Slot rejects style arrays). */
export const linkStyle = (...s: StyleProp<ViewStyle>[]) => StyleSheet.flatten(s);

/** A tappable list row that navigates (the web's card links). */
export function LinkRow({ href, children, style }: { href: Href; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Link href={href} asChild>
      <Tappable style={linkStyle(styles.card, style)}>
        {children}
      </Tappable>
    </Link>
  );
}

/** Bottom sheet modal used by Select and ConfirmAction. */
export function Sheet({
  visible,
  title,
  onClose,
  closeLabel,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeLabel?: string;
  children: ReactNode;
}) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={closeLabel} />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: space.sm }]}>
          <Text style={styles.h2}>{title}</Text>
          {closeLabel && (
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
              <Text style={{ color: colors.primary, fontSize: 16 }}>{closeLabel}</Text>
            </Pressable>
          )}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: height * 0.75 }}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/**
 * A button that asks for a reason (or plain confirmation) before running the
 * action, e.g. cancelling an event or suspending a user (web ConfirmAction).
 */
export function ConfirmAction({
  label,
  title,
  description,
  reasonLabel,
  reasonRequired = false,
  variant = 'danger',
  onConfirm,
  style,
}: {
  label: string;
  title: string;
  description?: string;
  reasonLabel?: string;
  reasonRequired?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  onConfirm: (reason: string) => Promise<void>;
  style?: StyleProp<ViewStyle>;
}) {
  const { t, tError } = useI18n();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reason.trim());
      setOpen(false);
      setReason('');
    } catch (e) {
      setError(tError(e instanceof ApiError ? e.code : 'server'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button title={label} variant={variant} style={style} onPress={() => setOpen(true)} />
      <Sheet visible={open} title={title} onClose={() => setOpen(false)}>
        <View style={{ gap: space.md }}>
          {description && <Text style={styles.muted}>{description}</Text>}
          {reasonLabel && <TextArea label={reasonLabel} value={reason} onChangeText={setReason} />}
          {error && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {error}
            </Text>
          )}
          <View style={[styles.row, { justifyContent: 'flex-end' }]}>
            <Button title={t('common.cancel')} variant="secondary" onPress={() => setOpen(false)} />
            <Button
              title={t('common.confirm')}
              variant={variant === 'danger' ? 'danger' : 'primary'}
              loading={busy}
              disabled={reasonRequired && reason.trim().length < 3}
              onPress={confirm}
            />
          </View>
        </View>
      </Sheet>
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
// Wall-clock "YYYY-MM-DDTHH:mm" ↔ a Date that carries the same wall clock in
// the device zone. The event's own zone is applied by lib/datetime.
function wallToDate(v: string) {
  const [d, tm = '00:00'] = v.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [h, min] = tm.split(':').map(Number);
  return new Date(y, m - 1, day, h, min);
}
function dateToWall(d: Date, dateOnly: boolean) {
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return dateOnly ? date : `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * The web's <input type="datetime-local"> (or type="date" with `dateOnly`).
 * `value` is a wall-clock string: "YYYY-MM-DDTHH:mm" or "YYYY-MM-DD"; "" = empty.
 */
export function DateTimeField({
  label,
  value,
  onChange,
  dateOnly = false,
  clearable = false,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  dateOnly?: boolean;
  clearable?: boolean;
  hint?: string;
}) {
  const { t, locale } = useI18n();
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(new Date());
  const current = value ? wallToDate(value) : null;

  const open = () => {
    const start = current ?? new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: start,
        mode: 'date',
        onValueChange: (_, d) => {
          if (dateOnly) return onChange(dateToWall(d, true));
          DateTimePickerAndroid.open({
            value: d,
            mode: 'time',
            is24Hour: true,
            onValueChange: (_e, d2) => onChange(dateToWall(d2, false)),
          });
        },
      });
    } else {
      setDraft(start);
      setIosOpen(true);
    }
  };

  const shown = value ? (dateOnly ? value : value.replace('T', ' ')) : '—';
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${shown}`}
          onPress={open}
          style={[styles.input, { flex: 1 }]}
        >
          <Text style={{ fontSize: 16, color: value ? colors.text : colors.textMuted }}>{shown}</Text>
        </Pressable>
        {clearable && value !== '' && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.delete')} onPress={() => onChange('')} hitSlop={8}>
            <Text style={{ fontSize: 18, color: colors.textMuted }}>✕</Text>
          </Pressable>
        )}
      </View>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      {Platform.OS === 'ios' && (
        <Sheet visible={iosOpen} title={label} onClose={() => setIosOpen(false)}>
          <View style={styles.pickerBody}>
            <DateTimePicker
              value={draft}
              mode={dateOnly ? 'date' : 'datetime'}
              display="inline"
              themeVariant="light"
              textColor={colors.text}
              accentColor={colors.primary}
              locale={locale === 'en' ? 'en-GB' : `${locale}-KZ`}
              onValueChange={(_, d) => setDraft(d)}
            />
            {/* Keep the picker's time row well clear of the confirm button. */}
            <View style={styles.divider} />
            <Button
              title={t('common.confirm')}
              onPress={() => {
                onChange(dateToWall(draft, dateOnly));
                setIosOpen(false);
              }}
            />
          </View>
        </Sheet>
      )}
    </View>
  );
}

/** Signed-out visitors see a sign-in prompt instead of the section (web RequireAuth). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { t } = useI18n();
  if (user) return <>{children}</>;
  return (
    <View style={styles.centered}>
      <H1 style={{ textAlign: 'center' }}>{t('auth.requiredTitle')}</H1>
      <Muted style={{ textAlign: 'center' }}>{t('auth.requiredBody')}</Muted>
      <Link href="/auth/login" asChild>
        <Button title={t('nav.login')} style={{ alignSelf: 'stretch' }} />
      </Link>
      <Link href="/auth/register" asChild>
        <Button title={t('nav.register')} variant="secondary" style={{ alignSelf: 'stretch' }} />
      </Link>
    </View>
  );
}

export const kitStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg - 4,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.xs,
  },
});

const styles = StyleSheet.create({
  screen: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 },
  h1: { fontSize: 28, lineHeight: 32, fontWeight: '700', letterSpacing: -0.8, color: colors.text },
  h2: { fontSize: 18, fontWeight: '600', letterSpacing: -0.3, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  notice: { borderWidth: StyleSheet.hairlineWidth * 2, borderRadius: radius.md, padding: space.md, gap: space.sm },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  field: { gap: space.xs },
  label: { fontSize: 14, fontWeight: '500', color: colors.neutral },
  hint: { fontSize: 12, color: colors.textMuted },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md + 2,
    paddingVertical: space.sm,
    fontSize: 16,
    color: colors.text,
    justifyContent: 'center',
  },
  textarea: { minHeight: 96 },
  option: { paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  optionText: { fontSize: 16, color: colors.text },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.md,
    gap: 2,
  },
  statValue: { fontSize: 26, fontWeight: '600', letterSpacing: -0.6, color: colors.text, fontVariant: ['tabular-nums'] },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  empty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.xl,
  },
  pagerButton: { minHeight: 40, paddingHorizontal: space.md },
  segments: { gap: space.xs, paddingVertical: space.xs },
  segment: { paddingHorizontal: space.md + 2, paddingVertical: space.sm, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth * 2 },
  segmentIdle: { backgroundColor: colors.surface, borderColor: colors.border },
  segmentActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  segmentText: { fontSize: 14, fontWeight: '500', color: colors.neutral },
  segmentTextActive: { color: colors.primaryText },
  card: kitStyles.card,
  backdrop: { flex: 1, backgroundColor: 'rgba(12,10,9,0.4)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.lg },
  pressedDefault: { opacity: 0.7 },
  pickerBody: { gap: space.lg, paddingTop: space.sm, paddingBottom: space.md },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
