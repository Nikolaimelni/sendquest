import { ChevronDown, Globe } from "lucide-react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { isLocale, LOCALE_NAMES, LOCALES } from "../i18n/translate.ts";

export function LanguageSelect() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="relative flex cursor-pointer items-center gap-1.5 rounded px-1 py-1 text-sm text-white/80 focus-within:ring-2 focus-within:ring-pink-400 hover:text-white">
      <Globe aria-hidden size={16} className="hidden md:block" />
      <span className="sr-only">{t("lang.label")}</span>
      <span aria-hidden className="font-display font-medium uppercase tracking-wider">
        {locale.toUpperCase()}
        <span className="hidden md:inline"> · {LOCALE_NAMES[locale]}</span>
      </span>
      <ChevronDown aria-hidden size={14} />
      <select
        value={locale}
        onChange={(e) => {
          if (isLocale(e.target.value)) setLocale(e.target.value);
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {LOCALES.map((code) => (
          <option key={code} value={code} className="bg-ink-900">
            {code.toUpperCase()} · {LOCALE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
