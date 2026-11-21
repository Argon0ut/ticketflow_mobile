import type { ScanOutcome } from '@/api';

export const colors = {
  bg: '#F5F6FA',
  surface: '#FFFFFF',
  border: '#E3E6EE',
  text: '#141826',
  textMuted: '#5D6478',
  primary: '#3B3FD8',
  primaryText: '#FFFFFF',
  danger: '#C62828',
  success: '#1B7F3B',
  warning: '#B45309',
  info: '#1E5AA8',
  neutral: '#4B5263',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 20 };

// Every result pairs a color with an icon and a text label (SRS 4.3.1/NFR:
// never rely on color alone). Icons are plain glyphs to avoid an icon font.
export const outcomeStyle: Record<ScanOutcome, { bg: string; icon: string }> = {
  admitted: { bg: colors.success, icon: '✓' },
  already_used: { bg: colors.warning, icon: '⟲' },
  cancelled: { bg: colors.danger, icon: '✕' },
  refunded: { bg: colors.danger, icon: '₸' },
  invalid: { bg: colors.danger, icon: '!' },
  wrong_event: { bg: colors.info, icon: '⇄' },
  campaign_qr: { bg: colors.neutral, icon: '%' },
};

// Shared header look for every stack.
export const stackScreenOptions = {
  headerTintColor: colors.primary,
  headerTitleStyle: { color: colors.text },
  contentStyle: { backgroundColor: colors.bg },
  headerBackButtonDisplayMode: 'minimal' as const,
};
