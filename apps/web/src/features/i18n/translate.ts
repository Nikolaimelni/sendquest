import { de } from "./messages/de.ts";
import { en } from "./messages/en.ts";
import { es } from "./messages/es.ts";
import { fr } from "./messages/fr.ts";
import { it } from "./messages/it.ts";
import { pl } from "./messages/pl.ts";
import { pt } from "./messages/pt.ts";
import { ru } from "./messages/ru.ts";
import type { Messages, PluralKey, TextKey, Vars } from "./types.ts";

export const LOCALES = ["en", "de", "fr", "es", "it", "pt", "pl", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  pt: "Português",
  pl: "Polski",
  ru: "Русский",
};

export const dictionaries: Record<Locale, Messages> = { en, de, fr, es, it, pt, pl, ru };

// Bare "pt" is Brazilian to Intl, while the pt dictionary is written for Portugal.
export const intlLocale = (locale: Locale) => (locale === "pt" ? "pt-PT" : locale);

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function detectLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return "en";
}

export function fill(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function translate(locale: Locale, key: TextKey, vars?: Vars): string {
  return fill(dictionaries[locale][key], vars);
}

const pluralRules = new Map<Locale, Intl.PluralRules>();
const numbers = new Map<Locale, Intl.NumberFormat>();

function cached<T>(cache: Map<Locale, T>, locale: Locale, make: () => T): T {
  const hit = cache.get(locale);
  if (hit) return hit;
  const made = make();
  cache.set(locale, made);
  return made;
}

export function translatePlural(
  locale: Locale,
  key: PluralKey,
  count: number,
  vars: Vars = {},
): string {
  const forms = dictionaries[locale][key];
  const rule = cached(pluralRules, locale, () => new Intl.PluralRules(intlLocale(locale))).select(
    count,
  );
  const formatted = cached(numbers, locale, () => new Intl.NumberFormat(intlLocale(locale))).format(
    count,
  );
  return fill(forms[rule] ?? forms.other, { ...vars, count: formatted });
}

export function formatDistance(locale: Locale, meters: number): string {
  const km = meters >= 1000;
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "unit",
    unit: km ? "kilometer" : "meter",
    unitDisplay: "short",
    maximumFractionDigits: km ? 1 : 0,
  }).format(km ? meters / 1000 : Math.round(meters / 10) * 10);
}
