import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { dictionaries, type Locale, type MessageKey } from './dictionaries';

export { LOCALES, type Locale, type MessageKey } from './dictionaries';

const LOCALE_KEY = 'biletflow.locale';

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

interface I18nValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Translate;
  formatDateTime: (iso: string, timeZone?: string) => string;
  formatTime: (iso: string, timeZone?: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function deviceLocale(): Locale {
  const lang = Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2);
  return lang === 'kk' || lang === 'en' ? lang : 'ru';
}

function isLocale(v: string | null): v is Locale {
  return v !== null && v in dictionaries;
}

// Intl locale tags. kk-KZ formatting is not in every Hermes ICU build, so
// dates for Kazakh fall back to ru-KZ, which uses the same conventions.
const INTL_TAG: Record<Locale, string> = { kk: 'ru-KZ', ru: 'ru-KZ', en: 'en-GB' };

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(deviceLocale);

  useEffect(() => {
    SecureStore.getItemAsync(LOCALE_KEY)
      .then((saved) => isLocale(saved) && setLocaleState(saved))
      .catch(() => {});
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    SecureStore.setItemAsync(LOCALE_KEY, l).catch(() => {});
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = dictionaries[locale];
    const fmt = (iso: string, opts: Intl.DateTimeFormatOptions, timeZone?: string) => {
      try {
        return new Intl.DateTimeFormat(INTL_TAG[locale], { ...opts, timeZone }).format(new Date(iso));
      } catch {
        return new Date(iso).toLocaleString();
      }
    };
    return {
      locale,
      setLocale,
      t: (key, params) =>
        dict[key].replace(/\{(\w+)\}/g, (m, name: string) => (params && name in params ? String(params[name]) : m)),
      formatDateTime: (iso, tz) =>
        fmt(iso, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }, tz),
      formatTime: (iso, tz) => fmt(iso, { hour: '2-digit', minute: '2-digit' }, tz),
    };
  }, [locale, setLocale]);

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const ctx = use(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
