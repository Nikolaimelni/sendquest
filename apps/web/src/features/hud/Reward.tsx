import type { RewardKind } from "@sendquest/shared/pack";
import type { RewardTotal } from "@sendquest/shared/progress";
import { Banknote, Heart, type LucideIcon, Star } from "lucide-react";
import { useI18n } from "../i18n/I18nProvider.tsx";

export const REWARD_LOOK: Record<RewardKind, { Icon: LucideIcon; tone: string; fill: string }> = {
  hearts: { Icon: Heart, tone: "text-pink-400", fill: "fill-pink-400" },
  respect: { Icon: Star, tone: "text-amber-300", fill: "fill-amber-300" },
  cash: { Icon: Banknote, tone: "text-emerald-400", fill: "" },
};

export function useRewardText() {
  const { tn, intlLocale } = useI18n();
  return (kind: RewardKind, amount: number) =>
    kind === "cash"
      ? new Intl.NumberFormat(intlLocale, {
          style: "currency",
          currency: "EUR",
          maximumFractionDigits: 0,
        }).format(amount)
      : tn(kind === "hearts" ? "reward.count.hearts" : "reward.count.respect", amount);
}

export function useRewardFigure() {
  const { intlLocale } = useI18n();
  const text = useRewardText();
  return (kind: RewardKind, amount: number) =>
    kind === "cash" ? text("cash", amount) : new Intl.NumberFormat(intlLocale).format(amount);
}

type AmountProps = { kind: RewardKind; amount: number; plus?: boolean; iconSize?: number };

export function RewardAmount({ kind, amount, plus = false, iconSize = 16 }: AmountProps) {
  const text = useRewardText();
  const figure = useRewardFigure();
  const { Icon, tone, fill } = REWARD_LOOK[kind];
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${tone}`}>
      <span aria-hidden>
        {plus && "+"}
        {figure(kind, amount)}
      </span>
      {kind !== "cash" && <Icon aria-hidden size={iconSize} className={fill} />}
      <span className="sr-only">
        {plus && "+"}
        {text(kind, amount)}
      </span>
    </span>
  );
}

export type Gain = { id: number; kind: RewardKind; amount: number };

type CounterProps = {
  totals: readonly RewardTotal[];
  label: string;
  gain?: Gain | null;
  onGainShown?: () => void;
};

export function RewardCounter({ totals, label, gain, onGainShown }: CounterProps) {
  const { t } = useI18n();
  const text = useRewardText();
  const figure = useRewardFigure();
  const gainLook = gain && REWARD_LOOK[gain.kind];
  return (
    <div className="relative">
      <output
        aria-label={label}
        aria-live="polite"
        className="flex flex-col items-end gap-1.5 font-display text-2xl font-bold md:gap-2 md:text-[40px] leading-none text-white [text-shadow:0_2px_6px_rgb(16_20_42/0.7)]"
      >
        {totals.map(({ kind, amount }) => {
          const { Icon, tone, fill } = REWARD_LOOK[kind];
          return (
            <span key={kind} className="flex items-center gap-2 md:gap-3">
              <span aria-hidden className={`tabular-nums ${kind === "cash" ? tone : ""}`}>
                {figure(kind, amount)}
              </span>
              <span className="sr-only">{text(kind, amount)}</span>
              <span className="grid size-7 place-items-center rounded-full bg-ink-900/90 shadow-lg ring-1 ring-white/10 md:size-10">
                <Icon aria-hidden className={`size-3.5 md:size-5 ${tone} ${fill}`} />
              </span>
            </span>
          );
        })}
      </output>
      {gain && gainLook && (
        <p
          key={gain.id}
          aria-hidden
          onAnimationEnd={onGainShown}
          className={`absolute top-full right-0 mt-2 flex items-center gap-1.5 whitespace-nowrap font-display text-xl font-bold uppercase md:text-3xl tracking-wide [text-shadow:0_2px_6px_rgb(16_20_42/0.8)] motion-safe:animate-[gain-pop_2.6s_ease-out_forwards] motion-reduce:animate-[gain-fade_2.6s_linear_forwards] ${gainLook.tone}`}
        >
          +{figure(gain.kind, gain.amount)}
          {gain.kind === "respect" && <span>{t("reward.kind.respect")}</span>}
          {gain.kind === "hearts" && (
            <gainLook.Icon aria-hidden className={`size-5 md:size-[26px] ${gainLook.fill}`} />
          )}
        </p>
      )}
    </div>
  );
}
