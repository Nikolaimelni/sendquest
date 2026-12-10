import { createContext, type ReactNode, use, useEffect, useState } from "react";
import {
  detectLocale,
  formatDistance,
  intlLocale,
  isLocale,
  type Locale,
  translate,
  translatePlural,
} from "./translate.ts";
import type { PluralKey, TextKey, Vars } from "./types.ts";

const STORAGE_KEY = "sendquest.locale";

function readStoredLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {}
}

function initialLocale(): Locale {
  const stored = readStoredLocale();
  return isLocale(stored) ? stored : detectLocale(navigator.languages);
}

function makeI18n(locale: Locale, setLocale: (next: Locale) => void) {
  return {
    locale,
    intlLocale: intlLocale(locale),
    setLocale,
    t: (key: TextKey, vars?: Vars) => translate(locale, key, vars),
    tn: (key: PluralKey, count: number, vars?: Vars) => translatePlural(locale, key, count, vars),
    distance: (meters: number) => formatDistance(locale, meters),
  };
}

type I18n = ReturnType<typeof makeI18n>;

const I18nContext = createContext<I18n | null>(null);

type Props = { children: ReactNode };

export function I18nProvider({ children }: Props) {
  const [locale, setLocaleState] = useState(initialLocale);

  useEffect(() => {
    document.documentElement.lang = intlLocale(locale);
  }, [locale]);

  const setLocale = (next: Locale) => {
    storeLocale(next);
    setLocaleState(next);
  };

  return <I18nContext value={makeI18n(locale, setLocale)}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const i18n = use(I18nContext);
  if (!i18n) throw new Error("useI18n needs an <I18nProvider> above it");
  return i18n;
}
