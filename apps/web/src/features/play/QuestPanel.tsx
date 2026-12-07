import type { QuestId, QuestView } from "@sendquest/shared/pack";
import type { QuestStatus } from "@sendquest/shared/progress";
import { Link } from "@tanstack/react-router";
import { Check, Lock } from "lucide-react";
import { CATEGORY_ICON } from "../hud/categories.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";

type Props = {
  heading: string;
  quests: readonly QuestView[];
  statuses: ReadonlyMap<QuestView, QuestStatus>;
  selectedId: QuestId | null;
  onSelect: (id: QuestId) => void;
};

export function QuestPanel({ heading, quests, statuses, selectedId, onSelect }: Props) {
  const { t } = useI18n();
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <h1 className="font-display text-[34px] font-bold uppercase leading-none tracking-wide">
        {heading}
      </h1>
      <ul className="mt-5 flex flex-col gap-1.5 overflow-y-auto pr-1">
        {quests.length === 0 && <li className="text-white/50">{t("list.empty")}</li>}
        {quests.map((quest) => {
          const Icon = CATEGORY_ICON[quest.category];
          const status = statuses.get(quest);
          const isSelected = quest.id === selectedId;
          return (
            <li key={quest.id}>
              <button
                type="button"
                aria-current={isSelected ? "true" : undefined}
                onClick={() => onSelect(quest.id)}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-pink-400 ${
                  isSelected
                    ? "bg-linear-to-r from-white to-white/85 text-ink-900"
                    : "bg-white/6 text-white hover:bg-white/12"
                }`}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-pink-300 text-ink-900">
                  <Icon aria-hidden size={17} strokeWidth={2.2} />
                </span>
                <span
                  className={`min-w-0 flex-1 truncate ${status === "done" ? "line-through decoration-2 opacity-60" : ""}`}
                >
                  {quest.title}
                </span>
                {status === "done" && <Check aria-label={t("quest.tag.done")} size={18} />}
                {status === "locked" && <Lock aria-label={t("quest.tag.locked")} size={16} />}
              </button>
            </li>
          );
        })}
      </ul>
      <Link
        to="/new"
        className="mt-auto block border border-white/20 border-l-[3px] border-l-pink-400 bg-ink-900/60 px-4 py-3 outline-none transition-colors hover:bg-ink-800 focus-visible:ring-2 focus-visible:ring-pink-400"
      >
        <span className="block text-sm text-white/70">{t("cta.question")}</span>
        <span className="mt-0.5 block font-display text-xl font-bold uppercase tracking-wide">
          {t("cta.action")}
        </span>
      </Link>
    </section>
  );
}
