import type { RewardKind } from "@sendquest/shared/pack";
import { useEffect, useRef } from "react";
import { useRewardFigure } from "../hud/Reward.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";

type Props = {
  title: string;
  kind: RewardKind;
  amount: number;
  finale: string | null;
  onDone: () => void;
};

export function CompleteFlash({ title, kind, amount, finale, onDone }: Props) {
  const { t } = useI18n();
  const figure = useRewardFigure();
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const id = setTimeout(() => done.current(), finale ? 4200 : 2800);
    return () => clearTimeout(id);
  }, [finale]);

  const payout =
    kind === "cash"
      ? `+${figure(kind, amount)}`
      : `${t(`reward.kind.${kind}`)} +${figure(kind, amount)}`;

  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-ink-950/50 px-4 text-center motion-safe:animate-[flash-in_300ms_ease-out]"
    >
      <div className="motion-safe:animate-[passed-in_550ms_cubic-bezier(0.2,1.3,0.4,1)]">
        <p className="text-outline text-balance font-display text-6xl font-bold uppercase leading-none text-pink-400 md:text-8xl">
          {t("flash.title")}
        </p>
        <p
          className={`text-outline mt-3 font-display text-4xl font-bold uppercase leading-none md:text-6xl ${kind === "cash" ? "text-emerald-400" : "text-white"}`}
        >
          {payout}
        </p>
        <p className="mt-5 font-display text-xl uppercase tracking-wider text-white/85 [text-shadow:0_2px_6px_rgb(16_20_42/0.9)] md:text-2xl">
          {finale ?? title}
        </p>
      </div>
    </div>
  );
}
