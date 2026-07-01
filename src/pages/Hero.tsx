import { Activity, DatabaseZap, ShieldCheck, Sparkles } from "lucide-react";
import { ChartPanel } from "../components/ChartPanel";
import { primaryExchange } from "../data/exchange";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden py-10 sm:py-14 lg:py-16">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(49,242,155,0.09),transparent_34%),radial-gradient(circle_at_80%_10%,rgba(139,92,246,0.11),transparent_30%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:42px_42px]" />
      <div className="relative mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:px-8">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-terminal-green/25 bg-terminal-green/10 px-3 py-1.5 text-xs font-medium text-terminal-green">
            <Sparkles size={14} />
            SMC Multi-Timeframe Scanner
          </div>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl">
            AI Crypto SMC Signal Scanner
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
            結合 SMC、EMA200、成交量、ATR 與多時間框架的加密貨幣策略分析系統。主要交易來源設定為 {primaryExchange.name}。
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-md border border-terminal-cyan/25 bg-terminal-cyan/10 px-3 py-2 text-xs text-terminal-cyan">
            <DatabaseZap size={15} />
            Primary Source: {primaryExchange.name} · {primaryExchange.market}
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#strategy"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-terminal-green/40 bg-terminal-green px-5 py-3 text-sm font-semibold text-slate-950 shadow-glow transition hover:bg-emerald-300"
            >
              <Activity size={18} />
              查看策略邏輯
            </a>
            <a
              href="#dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:border-terminal-cyan/50 hover:bg-terminal-cyan/10"
            >
              <ShieldCheck size={18} />
              查看訊號面板
            </a>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3">
            <TerminalStat label="主要來源" value={primaryExchange.name} />
            <TerminalStat label="高品質門檻" value="80+" />
            <TerminalStat label="模式" value="分析展示" />
          </div>
        </div>
        <ChartPanel />
      </div>
    </section>
  );
}

function TerminalStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-terminal-panel/70 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold text-white">{value}</p>
    </div>
  );
}
