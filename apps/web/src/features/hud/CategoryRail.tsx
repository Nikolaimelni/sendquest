import { CATEGORIES, type Category } from "@sendquest/shared/pack";
import { BookOpen, type LucideIcon, Navigation } from "lucide-react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { CATEGORY_ICON, CATEGORY_LABEL } from "./categories.ts";

type Props = {
  active: Category | null;
  onSelect: (category: Category | null) => void;
  onLocate: () => void;
  /** Categories with at least one quest; the rest render dimmed. */
  present: ReadonlySet<Category>;
};

type ItemProps = {
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
  isDim?: boolean;
  onClick: () => void;
};

function RailItem({ icon: Icon, label, isActive = false, isDim = false, onClick }: ItemProps) {
  return (
    <li className="relative">
      {isActive && (
        <span aria-hidden className="absolute -left-1.5 top-1 bottom-1 w-[5px] bg-pink-400" />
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

export function CategoryRail({ active, onSelect, onLocate, present }: Props) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("editor.category")} className="bg-ink-950/80 px-1.5 py-3">
      <ul className="flex flex-col gap-2.5">
        <RailItem icon={Navigation} label={t("rail.locate")} onClick={onLocate} />
        <RailItem
          icon={BookOpen}
          label={t("rail.story")}
          isActive={active === null}
          onClick={() => onSelect(null)}
        />
        {CATEGORIES.map((category) => (
          <RailItem
            key={category}
            icon={CATEGORY_ICON[category]}
            label={t(CATEGORY_LABEL[category])}
            isActive={active === category}
            isDim={!present.has(category)}
            onClick={() => onSelect(category)}
          />
        ))}
      </ul>
    </nav>
  );
}
