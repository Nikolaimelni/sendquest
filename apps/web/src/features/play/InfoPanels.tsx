import type { PackView } from "@sendquest/shared/pack";
import { questStatuses, rewardAmount, rewardTotals } from "@sendquest/shared/progress";
import { Check, Lock, type LucideIcon, X } from "lucide-react";
import type { ReactNode } from "react";
import { CATEGORY_ICON } from "../hud/categories.ts";
import { RewardAmount, useRewardText } from "../hud/Reward.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { MakeYourOwnLink } from "./MakeYourOwnLink.tsx";

type SheetProps = { title: string; onClose: () => void; children: ReactNode };

function Sheet({ title, onClose, children }: SheetProps) {
  const { t } = useI18n();
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: a tap on the dimmed backdrop is a shortcut; Esc and the close button cover the keyboard
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="absolute inset-0 z-20 flex flex-col overflow-y-auto bg-ink-950/70 p-4 backdrop-blur-sm md:p-10"
    >
      <section className="relative mx-auto w-full max-w-2xl shrink-0 border-t-[3px] border-pink-400 bg-ink-900/95 p-6 shadow-2xl md:p-9">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute top-3 right-3 grid size-10 place-items-center text-white/70 hover:text-white"
        >
          <X aria-hidden size={22} />
        </button>
        <h1 className="pr-8 font-display text-4xl font-bold uppercase tracking-wide">{title}</h1>
        <div className="mt-5 space-y-4 text-lg leading-relaxed text-white/90">{children}</div>
      </section>
      <div className="mx-auto mt-auto w-full max-w-2xl shrink-0 pt-4 md:hidden">
        <MakeYourOwnLink className="bg-ink-900/95" />
      </div>
    </div>
  );
}

type PanelProps = { pack: PackView; onClose: () => void };

export function LetterPanel({ pack, onClose }: PanelProps) {
  const { t } = useI18n();
  return (
    <Sheet title={t("brief.from", { from: pack.fromName })} onClose={onClose}>
      <p className="whitespace-pre-line">
        {pack.brief || t("brief.empty", { from: pack.fromName })}
      </p>
    </Sheet>
  );
}

type Control = { key: string; icon: LucideIcon | null; label: string; hint?: string | undefined };

type HowToProps = { controls: readonly Control[]; touch: boolean; onClose: () => void };

export function HowToPanel({ controls, touch, onClose }: HowToProps) {
  const { t } = useI18n();
  return (
    <Sheet title={t("howto.title")} onClose={onClose}>
      <p>{t("howto.body")}</p>
      <h2 className="pt-2 font-display text-2xl font-bold uppercase">{t("howto.controls")}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        {controls
          .filter((c) => !touch || c.icon)
          .map((c) => (
            <div key={c.key} className="contents">
              <dt>
                {touch && c.icon ? (
                  <span className="grid size-7 place-items-center rounded-full border-2 border-white">
                    <c.icon aria-hidden size={14} strokeWidth={2.6} />
                  </span>
                ) : (
                  <kbd className="rounded border border-white/30 bg-ink-800 px-2 py-0.5 font-sans text-sm">
                    {c.key}
                  </kbd>
                )}
              </dt>
              <dd>
                {c.label}
                {c.hint && <span className="block text-base text-white/60">{c.hint}</span>}
              </dd>
            </div>
          ))}
      </dl>
    </Sheet>
  );
}

export function ProgressPanel({ pack, onClose }: PanelProps) {
  const { t, intlLocale } = useI18n();
  const rewardText = useRewardText();
  const done = pack.quests.filter((q) => q.completedAt).length;
  const total = pack.quests.length;
  const earned = new Intl.ListFormat(intlLocale).format(
    rewardTotals(pack.quests).map(({ kind, amount }) => rewardText(kind, amount)),
  );
  const statuses = questStatuses(pack.quests, pack.sequential);
  return (
    <Sheet title={t("tab.progress")} onClose={onClose}>
      <div className="flex items-end justify-between gap-4">
        <span>{t("progress.quests")}</span>
        <span className="font-display text-5xl font-bold tabular-nums">
          {done}
          <span className="text-white/40">/{total}</span>
        </span>
      </div>
      <div
        className="h-2.5 bg-white/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={t("progress.quests")}
      >
        <div
          className="h-full bg-pink-400 transition-[width]"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <p className="font-display text-2xl uppercase text-pink-300">
        {t("progress.earned", { amount: earned })}
      </p>
      <ol className="space-y-1.5 text-base">
        {pack.quests.map((quest) => {
          const status = statuses.get(quest);
          const Icon = CATEGORY_ICON[quest.category];
          return (
            <li
              key={quest.id}
              className={`flex items-center gap-3 px-3 py-2 ${status === "done" ? "bg-white/10" : "bg-white/4"}`}
            >
              <span className="grid size-7 shrink-0 place-items-center bg-pink-300 text-ink-900">
                <Icon aria-hidden size={16} strokeWidth={2.2} />
              </span>
              <span
                className={`min-w-0 flex-1 truncate ${status === "locked" ? "text-white/50" : ""}`}
              >
                {quest.title}
              </span>
              <RewardAmount
                kind={quest.rewardKind}
                amount={rewardAmount(quest.rewardKind, quest.reward)}
                iconSize={14}
              />
              {status === "done" && (
                <Check aria-label={t("quest.tag.done")} size={18} className="text-emerald-400" />
              )}
              {status === "locked" && (
                <Lock aria-label={t("quest.tag.locked")} size={16} className="text-white/50" />
              )}
            </li>
          );
        })}
      </ol>
      <p>
        {done === 0
          ? t("progress.none")
          : done === total
            ? t("progress.allDone", { from: pack.fromName })
            : null}
      </p>
    </Sheet>
  );
}
