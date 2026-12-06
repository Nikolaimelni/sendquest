import type { Category } from "@sendquest/shared/pack";
import type { QuestStatus } from "@sendquest/shared/progress";
import { Check, Lock } from "lucide-react";
import { CATEGORY_ICON } from "../hud/categories.ts";

type Props = {
  category: Category;
  status: QuestStatus;
  label: string;
  isSelected: boolean;
  isDestination: boolean;
  onSelect: () => void;
};

const BADGE = {
  active: null,
  done: { Icon: Check, className: "bg-emerald-400 text-ink-900" },
  locked: { Icon: Lock, className: "bg-ink-500 text-white" },
} as const;

export function QuestMarker({
  category,
  status,
  label,
  isSelected,
  isDestination,
  onSelect,
}: Props) {
  const Icon = CATEGORY_ICON[category];
  const badge = BADGE[status];
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`relative block cursor-pointer outline-none transition-transform focus-visible:scale-110 ${
        isSelected ? "scale-110" : "hover:scale-105"
      } ${status === "locked" ? "opacity-60" : ""}`}
    >
      {(isSelected || isDestination) && (
        <svg
          aria-hidden
          viewBox="0 0 80 80"
          className={`absolute -left-[19px] -top-[17px] size-20 ${isDestination ? "text-pink-400" : "text-white"} motion-safe:animate-[spin_9s_linear_infinite]`}
        >
          <circle
            cx="40"
            cy="40"
            r="35"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeDasharray="150 70"
            strokeLinecap="round"
          />
        </svg>
      )}
      <svg
        aria-hidden
        viewBox="0 0 42 52"
        className="h-[52px] w-[42px] drop-shadow-[0_3px_4px_rgb(16_20_42/0.45)]"
      >
        <path
          d="M21 1.5C10.2 1.5 1.5 10 1.5 20.6c0 13.4 16.3 27.3 18.4 29a1.7 1.7 0 0 0 2.2 0c2.1-1.7 18.4-15.6 18.4-29C40.5 10 31.8 1.5 21 1.5Z"
          className={status === "done" ? "fill-ink-700" : "fill-ink-900"}
          stroke="white"
          strokeOpacity="0.85"
          strokeWidth="2"
        />
      </svg>
      <Icon
        aria-hidden
        size={20}
        strokeWidth={2.2}
        className="absolute left-[11px] top-[11px] text-pink-300"
      />
      {badge && (
        <span
          aria-hidden
          className={`absolute -right-2 -top-1.5 grid size-[18px] place-items-center rounded-full ring-2 ring-ink-900 ${badge.className}`}
        >
          <badge.Icon size={10} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

export function PlayerDot() {
  return (
    <span aria-hidden className="relative block size-5">
      <span className="absolute inset-0 rounded-full bg-sky-400/50 motion-safe:animate-ping" />
      <span className="absolute inset-0.5 rounded-full border-[3px] border-white bg-sky-500 shadow" />
    </span>
  );
}
