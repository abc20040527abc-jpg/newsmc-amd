import type { ReactNode } from "react";

type Tone = "green" | "red" | "amber" | "blue" | "gray" | "violet";

const toneClasses: Record<Tone, string> = {
  green: "border-terminal-green/30 bg-terminal-green/10 text-terminal-green",
  red: "border-terminal-red/30 bg-terminal-red/10 text-terminal-red",
  amber: "border-amber-300/30 bg-amber-300/10 text-amber-200",
  blue: "border-terminal-cyan/30 bg-terminal-cyan/10 text-terminal-cyan",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  violet: "border-terminal-violet/30 bg-terminal-violet/10 text-violet-200",
};

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${toneClasses[tone]}`}>
      {children}
    </span>
  );
}
