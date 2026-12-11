import type { ReactNode } from "react";
import { Clock } from "./Clock.tsx";
import { LanguageSelect } from "./LanguageSelect.tsx";

export type Tab<T extends string> = { id: T; label: string };

type Props<T extends string> = {
  tabs: readonly Tab<T>[];
  active: T | null;
  onSelect?: (id: T) => void;
  cycleHints?: { prev: ReactNode; next: ReactNode };
};

const keepInView = (tab: HTMLElement | null) =>
  tab?.scrollIntoView({ inline: "nearest", block: "nearest" });

export function TopBar<T extends string>({ tabs, active, onSelect, cycleHints }: Props<T>) {
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 bg-ink-900/92 px-3 backdrop-blur-md md:h-[72px] md:gap-4 md:px-7">
      <div className="hidden w-40 md:block">
        <Clock />
      </div>
      <nav
        className={`flex min-w-0 flex-1 items-center justify-center-safe gap-6 ${tabs.length === 1 ? "max-md:absolute max-md:inset-x-16" : ""} scroll-px-3.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,transparent,black_14px,black_calc(100%-14px),transparent)]`}
        aria-label="Sections"
      >
        {cycleHints && (
          <span aria-hidden className="hidden shrink-0 md:block">
            {cycleHints.prev}
          </span>
        )}
        <ul className="flex gap-3 px-3.5 md:gap-8 md:px-0">
          {tabs.map((tab) => {
            const isActive = tab.id === active;
            return (
              <li key={tab.id}>
                <button
                  ref={isActive ? keepInView : undefined}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelect?.(tab.id)}
                  className={`relative py-2 font-display text-lg font-bold uppercase transition-colors outline-none focus-visible:text-pink-300 md:text-2xl md:tracking-wide ${
                    isActive ? "text-pink-400" : "text-white hover:text-pink-200"
                  }`}
                >
                  <span className="block whitespace-nowrap md:max-w-80 md:truncate">
                    {tab.label}
                  </span>
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 bottom-0 h-[3px] bg-pink-400 transition-transform ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
        {cycleHints && (
          <span aria-hidden className="hidden shrink-0 md:block">
            {cycleHints.next}
          </span>
        )}
      </nav>
      <div className="ml-auto flex shrink-0 justify-end md:w-40">
        <LanguageSelect />
      </div>
    </header>
  );
}
