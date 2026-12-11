import { Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { Credits } from "./Credits.tsx";

// Height share of the mobile side sheet; keep in step with h-[58%] below.
export const PHONE_SHEET = 0.58;

type Props = {
  topBar: ReactNode;
  map: ReactNode;
  side?: ReactNode;
  sideWidth?: number;
  sideOnMobile?: boolean;
  mobileStrip?: ReactNode;
  bottomBar?: ReactNode;
  children?: ReactNode;
};

export function HudShell({
  topBar,
  map,
  side,
  sideWidth = 0,
  sideOnMobile = false,
  mobileStrip,
  bottomBar,
  children,
}: Props) {
  const { t } = useI18n();
  // styles.css reads this to keep the map attribution clear of the panel.
  const hudLeft = { "--hud-left": `${sideWidth}px` } as CSSProperties;
  return (
    <div className="flex h-dvh flex-col overflow-clip bg-ink-950" style={hudLeft}>
      {topBar}
      {/* clip, not hidden: a hidden box can still be scrolled by focus(), which slides the map
          up and bares the background whenever a control near the bottom of a panel is clicked. */}
      <div className="relative flex-1 overflow-clip">
        <div className="absolute inset-0">{map}</div>
        {side && (
          <aside
            className={`pointer-events-none absolute z-10 md:inset-y-0 md:left-0 md:flex md:h-auto md:w-(--hud-left) md:bg-linear-to-r md:from-ink-900/95 md:via-ink-900/88 md:to-ink-900/70 md:backdrop-blur-[2px] ${
              sideOnMobile
                ? "inset-x-0 bottom-0 flex h-[58%] bg-ink-900 md:right-auto md:bg-ink-900/95"
                : "hidden"
            }`}
          >
            <div className="pointer-events-auto flex h-full w-full gap-4 p-4 md:p-5 md:pr-4">
              {side}
            </div>
          </aside>
        )}
        {mobileStrip && (
          <div className="absolute inset-x-0 top-0 z-20 md:hidden">{mobileStrip}</div>
        )}
        {children}
      </div>
      {bottomBar && (
        <div className="z-20 shrink-0 border-t border-white/10 bg-ink-900 px-2 py-1.5 md:hidden">
          {bottomBar}
        </div>
      )}
      <footer className="z-20 flex h-7 shrink-0 items-center justify-center gap-4 border-t border-white/5 bg-ink-950 px-4 text-[11px] text-white/45 md:h-11 md:text-xs md:text-white/55">
        <span className="hidden items-center gap-4 md:flex">
          <Link
            to="/"
            className="font-display text-sm font-bold uppercase tracking-[0.2em] text-white/80 hover:text-pink-300"
          >
            Sendquest
          </Link>
          <span aria-hidden>·</span>
          <span>{t("footer.privacy")}</span>
          <span aria-hidden>·</span>
        </span>
        <Credits />
      </footer>
    </div>
  );
}
