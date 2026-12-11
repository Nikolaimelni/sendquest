import { Link } from "@tanstack/react-router";
import { useI18n } from "../i18n/I18nProvider.tsx";

export function MakeYourOwnLink({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <Link
      to="/new"
      className={`block border border-white/20 border-l-[3px] border-l-pink-400 px-4 py-3 outline-none transition-colors hover:bg-ink-800 focus-visible:ring-2 focus-visible:ring-pink-400 ${className}`}
    >
      <span className="block text-sm text-white/70">{t("cta.question")}</span>
      <span className="mt-0.5 block font-display text-xl font-bold uppercase tracking-wide">
        {t("cta.action")}
      </span>
    </Link>
  );
}
