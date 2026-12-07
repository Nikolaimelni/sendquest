import { type ReactNode, useId } from "react";

export const inputClass =
  "w-full border border-white/15 bg-ink-950/60 px-3 py-2 text-white outline-none placeholder:text-white/40 focus:border-pink-400 aria-invalid:border-red-400";

type Props = {
  label: string;
  hint?: string;
  invalid?: boolean | undefined;
  children: (id: string) => ReactNode;
};

export function Field({ label, hint, invalid = false, children }: Props) {
  const id = useId();
  return (
    <div>
      <label
        htmlFor={id}
        className={`mb-1 block text-sm ${invalid ? "text-red-300" : "text-white/70"}`}
      >
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-white/45">{hint}</p>}
    </div>
  );
}
