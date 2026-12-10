import { CATEGORIES, type Category } from "@sendquest/shared/pack";
import { List, type LucideIcon, Navigation } from "lucide-react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { CATEGORY_ICON, CATEGORY_LABEL } from "./categories.ts";

type Props = {
  active: Category | null;
  onSelect: (category: Category | null) => void;
  onLocate?: () => void;
  present: ReadonlySet<Category>;
  layout?: "column" | "grid";
};

type ItemProps = {
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
  isDim?: boolean;
  grid: boolean;
  onClick: () => void;
};

function RailItem({
  icon: Icon,
  label,
  isActive = false,
  isDim = false,
  grid,
  onClick,
}: ItemProps) {
  return (
    <li className="relative shrink-0">
      {isActive && !grid && (
        <span aria-hidden className="absolute -left-1.5 top-1 bottom-1 w-[5px] bg-pink-400" />
      )}
      <button
        type="button"
        title={grid ? undefined : label}
        aria-label={grid ? undefined : label}
        aria-pressed={isActive}
        onClick={onClick}
        className={`flex items-center gap-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
          grid ? "w-full px-3 py-2.5 text-left" : "size-[42px] justify-center"
        } ${isActive ? "bg-white text-ink-900" : "text-white hover:bg-white/10"} ${
          isDim && !isActive ? "opacity-35" : ""
        }`}
      >
        <Icon aria-hidden size={22} strokeWidth={2.1} className="shrink-0" />
        {grid && <span className="truncate">{label}</span>}
      </button>
    </li>
  );
}

export function CategoryRail({ active, onSelect, onLocate, present, layout = "column" }: Props) {
  const { t } = useI18n();
  const grid = layout === "grid";
  return (
    <nav
      aria-label={t("editor.category")}
      className={grid ? "px-3 pb-3" : "bg-ink-950/80 px-1.5 py-3"}
    >
      <ul className={grid ? "grid grid-cols-2 gap-1" : "flex flex-col gap-2.5"}>
        {onLocate && (
          <RailItem icon={Navigation} label={t("rail.locate")} grid={grid} onClick={onLocate} />
        )}
        <RailItem
          icon={List}
          label={t("rail.story")}
          isActive={active === null}
          grid={grid}
          onClick={() => onSelect(null)}
        />
        {CATEGORIES.map((category) => (
          <RailItem
            key={category}
            icon={CATEGORY_ICON[category]}
            label={t(CATEGORY_LABEL[category])}
            isActive={active === category}
            isDim={!present.has(category)}
            grid={grid}
            onClick={() => onSelect(category)}
          />
        ))}
      </ul>
    </nav>
  );
}
