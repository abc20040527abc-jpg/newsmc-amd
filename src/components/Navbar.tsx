import { BarChart3, BrainCircuit } from "lucide-react";
import { primaryExchange } from "../data/exchange";

const navItems = [
  { label: "策略邏輯", href: "#strategy" },
  { label: "評分系統", href: "#score" },
  { label: "訊號面板", href: "#dashboard" },
  { label: "風險控管", href: "#risk" },
  { label: "複雜度控管", href: "#complexity" },
  { label: "關於系統", href: "#about" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-terminal-bg/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <a href="#top" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-terminal-green/30 bg-terminal-green/10 text-terminal-green">
            <BrainCircuit size={20} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-white">Crypto SMC Signal System</span>
            <span className="block text-xs text-slate-500">Primary source: {primaryExchange.name}</span>
          </span>
        </a>
        <div className="flex flex-wrap items-center gap-2">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-md border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-terminal-green/40 hover:bg-terminal-green/10 hover:text-terminal-green"
            >
              {item.label}
            </a>
          ))}
          <a
            href="#dashboard"
            className="inline-flex items-center gap-2 rounded-md bg-terminal-green px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
          >
            <BarChart3 size={15} />
            BingX Panel
          </a>
        </div>
      </nav>
    </header>
  );
}
