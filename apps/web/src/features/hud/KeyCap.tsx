import type { ReactNode } from "react";

export function KeyCap({ children }: { children: ReactNode }) {
  return (
    <span className="grid h-7 min-w-7 place-items-center rounded-md border-2 border-white/70 px-1 font-sans text-xs font-bold text-white/90">
      {children}
    </span>
  );
}
