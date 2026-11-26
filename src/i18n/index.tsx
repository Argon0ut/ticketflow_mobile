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
  /** Message for an API error code; unknown codes fall back to a generic one (as on the web). */
  tError: (code: string) => string;
  money: (amount: number, currency?: string) => string;
  /** Website format: weekday, day, month, time — in the event's own time zone. */
  dateTime: (iso: string, timeZone: string) => string;
  time: (iso: string, timeZone?: string) => string;
  /** Day of month and short month name, for date badges. */
  dayMonth: (iso: string, timeZone: string) => { day: string; month: string };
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

// Intl locale tags, as on the website. An engine without Kazakh data falls
// back to its default locale instead of throwing.
const INTL_TAG: Record<Locale, string> = { kk: 'kk-KZ', ru: 'ru-KZ', en: 'en-GB' };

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
    const tag = INTL_TAG[locale];
    const has = (key: string): key is MessageKey => key in dict;
    return {
      locale,
      setLocale,
      t: (key, params) =>
        dict[key].replace(/\{(\w+)\}/g, (m, name: string) => (params && name in params ? String(params[name]) : m)),
      tError: (code) => {
        const key = `error.${code}`;
        return has(key) ? dict[key] : dict['error.server'];
      },
      money: (amount, currency = 'KZT') => {
        try {
          return new Intl.NumberFormat(tag, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
        } catch {
          return `${amount} ${currency}`;
        }
      },
      dateTime: (iso, tz) =>
        fmt(iso, { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }, tz),
      time: (iso, tz) => fmt(iso, { hour: '2-digit', minute: '2-digit' }, tz),
      dayMonth: (iso, tz) => ({
        day: fmt(iso, { day: 'numeric' }, tz),
        month: fmt(iso, { month: 'short' }, tz).replace('.', ''),
      }),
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
