import type { QuestView } from "@sendquest/shared/pack";
import { type QuestStatus, rewardAmount } from "@sendquest/shared/progress";
import { MapPin, Navigation2 } from "lucide-react";
import { CATEGORY_ICON } from "../hud/categories.ts";
import { RewardAmount } from "../hud/Reward.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";

type Props = {
  quest: QuestView;
  status: QuestStatus;
  fromName: string;
  step: { n: number; total: number } | null;
  distanceMeters: number | null;
};

const TAG = {
  active: { key: "quest.tag.new", className: "bg-pink-400 text-ink-950" },
  done: { key: "quest.tag.done", className: "bg-emerald-400 text-ink-950" },
  locked: { key: "quest.tag.locked", className: "bg-ink-500 text-white" },
} as const;

export function QuestCard({ quest, status, fromName, step, distanceMeters }: Props) {
  const { t, distance } = useI18n();
  const tag = TAG[status];
  const Icon = CATEGORY_ICON[quest.category];
  const directions = `https://www.openstreetmap.org/directions?route=%3B${quest.lat}%2C${quest.lng}`;

  return (
    <article
      aria-labelledby={`quest-${quest.id}`}
      className="w-full border-t-[3px] border-pink-400 bg-ink-900/95 text-white shadow-[0_18px_40px_rgb(10_12_28/0.45)] backdrop-blur-md md:w-[420px] motion-safe:animate-[card-in_220ms_ease-out]"
    >
      <header className="flex items-start gap-3 px-5 pt-4">
        <span className="grid size-11 shrink-0 place-items-center bg-pink-300 text-ink-950">
          <Icon aria-hidden size={24} strokeWidth={2.2} />
        </span>
        <h2
          id={`quest-${quest.id}`}
          className="min-w-0 flex-1 pt-1 font-display text-[27px] font-bold uppercase leading-tight tracking-wide"
        >
          {quest.title}
        </h2>
        <span
          className={`-mt-4 shrink-0 px-2 py-0.5 font-display text-[13px] font-bold uppercase tracking-wider ${tag.className}`}
        >
          {t(tag.key)}
        </span>
      </header>

      <div className="space-y-2 px-5 pt-3 pb-4">
        <p className="flex items-center gap-2 text-[17px] text-white/90">
          <span className="font-display text-xl font-bold">
            <RewardAmount
              kind={quest.rewardKind}
              amount={rewardAmount(quest.rewardKind, quest.reward)}
              plus
            />
          </span>
          {t("quest.reward", { from: fromName })}
        </p>
        {quest.note && (
          <p className="whitespace-pre-line text-[17px] leading-snug text-white">{quest.note}</p>
        )}
        {status === "locked" && <p className="text-sm text-pink-200">{t("quest.lockedHint")}</p>}
      </div>

      <footer className="mx-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 py-3 text-sm text-ink-300">
        <span className="flex min-w-0 items-center gap-1.5">
          <MapPin aria-hidden size={15} />
          <span className="truncate">{quest.placeName || t("quest.pinned")}</span>
        </span>
        {distanceMeters !== null && (
          <span>{t("quest.away", { distance: distance(distanceMeters) })}</span>
        )}
        {step && <span>{t("quest.step", step)}</span>}
        <a
          href={directions}
          target="_blank"
          rel="noreferrer"
          className="ml-auto flex items-center gap-1 text-pink-300 hover:text-pink-200"
        >
          <Navigation2 aria-hidden size={14} />
          {t("quest.directions")}
        </a>
      </footer>
    </article>
  );
}
