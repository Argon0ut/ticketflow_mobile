import type { ScanOutcome } from '@/api';

// Ink on warm paper, as on the website (Tailwind's stone scale). Colour comes only from the
// category orbs (components/art.tsx) and the status tones.
export const colors = {
  bg: '#FAFAF9',
  surface: '#FFFFFF',
  subtle: '#F5F5F4',
  border: '#E7E5E4',
  borderStrong: '#D6D3D1',
  text: '#0C0A09',
  textMuted: '#78716C',
  primary: '#0C0A09',
  primaryText: '#FFFFFF',
  danger: '#BE123C',
  success: '#047857',
  warning: '#B45309',
  info: '#0369A1',
  neutral: '#57534E',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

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
  headerStyle: { backgroundColor: colors.bg },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  headerBackButtonDisplayMode: 'minimal' as const,
};
