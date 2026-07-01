import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
}

export function Section({ id, eyebrow, title, description, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-white/10 py-14 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-3xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-terminal-green">
            {eyebrow}
          </p>
          <h2 className="text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
          {description ? (
            <p className="mt-3 text-sm leading-7 text-slate-400 sm:text-base">{description}</p>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}
