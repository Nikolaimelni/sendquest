import { CATEGORIES, type Category } from "@sendquest/shared/pack";
import { BookOpen, type LucideIcon, Navigation } from "lucide-react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { CATEGORY_ICON, CATEGORY_LABEL } from "./categories.ts";

type Props = {
  active: Category | null;
  onSelect: (category: Category | null) => void;
  onLocate: () => void;
  present: ReadonlySet<Category>;
  layout?: "column" | "row";
};

type ItemProps = {
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
  isDim?: boolean;
  row: boolean;
  onClick: () => void;
};

function RailItem({ icon: Icon, label, isActive = false, isDim = false, row, onClick }: ItemProps) {
  return (
    <li className="relative shrink-0">
      {isActive && (
        <span
          aria-hidden
          className={`absolute bg-pink-400 ${row ? "inset-x-1 -bottom-1.5 h-1" : "-left-1.5 top-1 bottom-1 w-[5px]"}`}
        />
      )}
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={isActive}
        onClick={onClick}
        className={`grid size-[42px] place-items-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
          isActive ? "bg-white text-ink-900" : "text-white hover:bg-white/10"
        } ${isDim && !isActive ? "opacity-35" : ""}`}
      >
        <Icon aria-hidden size={22} strokeWidth={2.1} />
      </button>
    </li>
  );
}

export function CategoryRail({ active, onSelect, onLocate, present, layout = "column" }: Props) {
  const { t } = useI18n();
  const row = layout === "row";
  return (
    <nav
      aria-label={t("editor.category")}
      className={row ? "overflow-x-auto px-3 py-1.5" : "bg-ink-950/80 px-1.5 py-3"}
    >
      <ul className={row ? "flex gap-1.5" : "flex flex-col gap-2.5"}>
        <RailItem icon={Navigation} label={t("rail.locate")} row={row} onClick={onLocate} />
        <RailItem
          icon={BookOpen}
          label={t("rail.story")}
          isActive={active === null}
          row={row}
          onClick={() => onSelect(null)}
        />
        {CATEGORIES.map((category) => (
          <RailItem
            key={category}
            icon={CATEGORY_ICON[category]}
            label={t(CATEGORY_LABEL[category])}
            isActive={active === category}
            isDim={!present.has(category)}
            row={row}
            onClick={() => onSelect(category)}
          />
        ))}
      </ul>
    </nav>
  );
}
