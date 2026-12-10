import type { LucideIcon } from "lucide-react";

export type Prompt = {
  id: string;
  label: string;
  keyLabel: string;
  icon: LucideIcon;
  hint?: string;
  onPress: () => void;
  disabled?: boolean;
};

type Props = { prompts: readonly Prompt[]; touch?: boolean };

export function ControlPrompts({ prompts, touch = false }: Props) {
  return (
    <ul className="grid grid-cols-4 gap-1 md:flex md:flex-col md:items-end md:gap-2.5">
      {prompts.map((prompt) => (
        <li key={prompt.id}>
          <button
            type="button"
            onClick={prompt.onPress}
            disabled={prompt.disabled}
            aria-keyshortcuts={prompt.keyLabel}
            className="group flex w-full flex-col-reverse items-center gap-1 py-1 font-display text-xs font-bold uppercase leading-tight text-white outline-none transition-opacity disabled:opacity-35 md:w-auto md:flex-row md:gap-3 md:py-0 md:text-[22px] md:[text-shadow:0_1px_2px_rgb(16_20_42/0.9),0_0_10px_rgb(16_20_42/0.55)]"
          >
            <span className="text-center group-hover:text-pink-200 group-focus-visible:text-pink-300 md:text-right">
              {prompt.label}
            </span>
            <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-white bg-ink-900/85 font-sans text-[10px] font-bold [text-shadow:none] group-focus-visible:border-pink-400 md:size-[30px] md:text-[11px]">
              {touch ? <prompt.icon aria-hidden size={14} strokeWidth={2.6} /> : prompt.keyLabel}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
