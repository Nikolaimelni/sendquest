import type { LngLat } from "@sendquest/shared/geo";
import { CATEGORIES, type PackInput, REWARD_KINDS, REWARD_LEVELS } from "@sendquest/shared/pack";
import type { Place } from "@sendquest/shared/place";
import { rewardAmount } from "@sendquest/shared/progress";
import { useId } from "react";
import { type Control, Controller, type UseFormRegister, useWatch } from "react-hook-form";
import { CATEGORY_ICON, CATEGORY_LABEL } from "../hud/categories.ts";
import { REWARD_LOOK, RewardAmount, useRewardText } from "../hud/Reward.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import type { PackForm } from "./EditorScreen.tsx";
import { Field, inputClass } from "./Field.tsx";
import { PlaceSearch } from "./PlaceSearch.tsx";

type Props = {
  index: number;
  near: () => LngLat;
  onPlacePick: (place: Place) => void;
  control: Control<PackForm, unknown, PackInput>;
  register: UseFormRegister<PackForm>;
  errors: { title?: boolean; placeName?: boolean };
};

export function QuestFields({ index, near, onPlacePick, control, register, errors }: Props) {
  const { t } = useI18n();
  const base = `quests.${index}` as const;
  const rewardKind = useWatch({ control, name: `${base}.rewardKind` });
  const reward = REWARD_LOOK[rewardKind];
  const rewardText = useRewardText();
  const groupId = useId();

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm text-white/70">{t("editor.category")}</legend>
        <Controller
          control={control}
          name={`${base}.category`}
          render={({ field }) => (
            <div
              className="grid grid-cols-5 gap-1 md:auto-cols-fr md:grid-flow-col md:grid-cols-none"
              role="radiogroup"
            >
              {CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICON[category];
                const checked = field.value === category;
                return (
                  <label
                    key={category}
                    title={t(CATEGORY_LABEL[category])}
                    className={`grid aspect-square cursor-pointer place-items-center transition-colors has-focus-visible:ring-2 has-focus-visible:ring-pink-400 ${
                      checked ? "bg-white text-ink-900" : "bg-white/8 text-white hover:bg-white/15"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${groupId}-category`}
                      value={category}
                      checked={checked}
                      onChange={() => field.onChange(category)}
                      className="sr-only"
                      aria-label={t(CATEGORY_LABEL[category])}
                    />
                    <Icon aria-hidden size={19} />
                  </label>
                );
              })}
            </div>
          )}
        />
      </fieldset>

      <Field label={t("editor.questTitle")} invalid={errors.title}>
        {(id) => (
          <input
            id={id}
            {...register(`${base}.title`)}
            maxLength={60}
            aria-invalid={errors.title}
            className={inputClass}
          />
        )}
      </Field>

      <Field label={t("editor.questNote")}>
        {(id) => (
          <textarea
            id={id}
            {...register(`${base}.note`)}
            rows={2}
            maxLength={280}
            className={`${inputClass} resize-none`}
          />
        )}
      </Field>

      <Field label={t("editor.place")} hint={t("editor.placeHint")} invalid={errors.placeName}>
        {(id) => (
          <Controller
            control={control}
            name={`${base}.placeName`}
            render={({ field }) => (
              <PlaceSearch
                near={near}
                label={t("editor.place")}
                onPick={onPlacePick}
                field={{
                  id,
                  value: field.value ?? "",
                  onChange: field.onChange,
                  invalid: !!errors.placeName,
                }}
              />
            )}
          />
        )}
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm text-white/70">{t("editor.reward")}</legend>
        <Controller
          control={control}
          name={`${base}.rewardKind`}
          render={({ field }) => (
            <div
              className="mb-2 grid grid-cols-3 gap-1"
              role="radiogroup"
              aria-label={t("editor.rewardKind")}
            >
              {REWARD_KINDS.map((kind) => {
                const { Icon, tone, fill } = REWARD_LOOK[kind];
                return (
                  <label
                    key={kind}
                    className="flex cursor-pointer items-center justify-center gap-2 border border-white/15 bg-ink-950/40 px-2 py-2 text-white/80 has-checked:border-white has-checked:bg-white has-checked:text-ink-950 has-focus-visible:ring-2 has-focus-visible:ring-pink-400"
                  >
                    <input
                      type="radio"
                      name={`${groupId}-reward-kind`}
                      value={kind}
                      checked={field.value === kind}
                      onChange={() => field.onChange(kind)}
                      className="sr-only"
                    />
                    <Icon aria-hidden size={18} className={`${tone} ${fill}`} />
                    {t(`reward.kind.${kind}`)}
                  </label>
                );
              })}
            </div>
          )}
        />
        <Controller
          control={control}
          name={`${base}.reward`}
          render={({ field }) => (
            <div className="flex items-center gap-1" role="radiogroup">
              {REWARD_LEVELS.map((n) => (
                <label
                  key={n}
                  className="cursor-pointer p-1 has-focus-visible:ring-2 has-focus-visible:ring-pink-400"
                >
                  <input
                    type="radio"
                    name={`${groupId}-reward`}
                    value={n}
                    checked={field.value === n}
                    onChange={() => field.onChange(n)}
                    className="sr-only"
                    aria-label={rewardText(rewardKind, rewardAmount(rewardKind, n))}
                  />
                  <reward.Icon
                    aria-hidden
                    size={24}
                    className={n <= field.value ? `${reward.tone} ${reward.fill}` : "text-white/30"}
                  />
                </label>
              ))}
              <span aria-hidden className="ml-auto font-display text-lg font-bold">
                <RewardAmount
                  kind={rewardKind}
                  amount={rewardAmount(rewardKind, field.value)}
                  plus
                />
              </span>
            </div>
          )}
        />
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 text-white/90">
        <input
          type="checkbox"
          {...register(`${base}.checkIn`)}
          className="size-4 accent-pink-400"
        />
        {t("editor.checkIn")}
      </label>
    </div>
  );
}
