import { useI18n } from '@/i18n';

// Mobile-only strings for the organizer event sections (everything else uses the
// website's keys). The web copies links to the clipboard; the app opens the
// share sheet instead, so the button needs its own label.
const strings = {
  ru: { share: 'Поделиться' },
  kk: { share: 'Бөлісу' },
  en: { share: 'Share' },
} as const;

export function useSectionStrings() {
  const { locale } = useI18n();
  return strings[locale];
}
