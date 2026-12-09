import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { startViewQuery } from "../editor/defaults.ts";
import { Credits } from "../hud/Credits.tsx";
import { HudShell } from "../hud/HudShell.tsx";
import { TopBar } from "../hud/TopBar.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { GameMap } from "../map/GameMap.tsx";

const STEPS = ["home.step1", "home.step2", "home.step3"] as const;

export function HomeScreen() {
  const { t } = useI18n();
  const { data: view } = useSuspenseQuery(startViewQuery);
  return (
    <HudShell
      topBar={<TopBar tabs={[{ id: "home", label: "Sendquest" }]} active="home" />}
      map={<GameMap initialView={view} />}
    >
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink-950 from-30% via-ink-950/70 via-55% to-transparent to-80% md:bg-linear-to-r md:from-ink-950/95 md:from-20% md:via-ink-950/65 md:via-40% md:to-transparent md:to-65%" />
      <section className="absolute inset-x-0 bottom-0 z-10 p-6 pb-14 md:inset-y-0 md:right-auto md:flex md:w-[600px] md:flex-col md:justify-center md:p-14">
        <h1 className="font-display text-6xl font-bold uppercase leading-none tracking-wide md:text-8xl">
          Send<span className="text-pink-400">quest</span>
        </h1>
        <p className="mt-4 max-w-md text-lg leading-snug text-white/90 md:mt-5 md:text-xl">
          {t("home.tagline")}
        </p>
        <ol className="mt-6 hidden space-y-3 md:block">
          {STEPS.map((key, i) => (
            <li key={key} className="flex items-start gap-3 text-white/85">
              <span className="grid size-7 shrink-0 place-items-center bg-pink-300 font-display font-bold text-ink-900">
                {i + 1}
              </span>
              <span className="pt-0.5">{t(key)}</span>
            </li>
          ))}
        </ol>
        <Link
          to="/new"
          className="mt-7 inline-block self-start bg-pink-400 px-6 py-3 font-display text-xl font-bold uppercase tracking-wide text-ink-950 outline-none transition-colors hover:bg-pink-300 focus-visible:ring-4 focus-visible:ring-pink-200 md:mt-9 md:text-2xl"
        >
          {t("home.start")}
        </Link>
        <p className="mt-4 text-sm text-white/55 md:hidden">{t("footer.privacy")}</p>
        <p className="mt-1 text-sm text-white/55 md:hidden">
          <Credits />
        </p>
      </section>
    </HudShell>
  );
}
