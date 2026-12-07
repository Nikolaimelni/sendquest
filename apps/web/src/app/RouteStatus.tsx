import { type ErrorComponentProps, Link } from "@tanstack/react-router";
import { useI18n } from "../features/i18n/I18nProvider.tsx";
import { ApiError } from "../features/packs/api.ts";

export function RoutePending() {
  return (
    <div className="grid h-dvh place-items-center bg-ink-950" role="status" aria-label="Loading">
      <span className="size-10 rounded-full border-4 border-pink-400 border-t-transparent motion-safe:animate-spin" />
    </div>
  );
}

export function ErrorScreen({ message }: { message: string }) {
  const { t } = useI18n();
  return (
    <main className="grid h-dvh place-items-center bg-ink-950 p-6 text-center">
      <div className="max-w-md border-t-[3px] border-pink-400 bg-ink-900 p-8">
        <p className="font-display text-3xl font-bold uppercase">{message}</p>
        <Link
          to="/new"
          className="mt-6 inline-block bg-pink-400 px-5 py-2.5 font-display text-lg font-bold uppercase text-ink-950 hover:bg-pink-300"
        >
          {t("cta.action")}
        </Link>
      </div>
    </main>
  );
}

export function RouteError({ error }: ErrorComponentProps) {
  const { t } = useI18n();
  const notFound = error instanceof ApiError && error.status === 404;
  return <ErrorScreen message={notFound ? t("error.notFound") : t("error.generic")} />;
}

export function RouteNotFound() {
  const { t } = useI18n();
  return <ErrorScreen message={t("error.pageNotFound")} />;
}
