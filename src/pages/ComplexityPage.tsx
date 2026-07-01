import type { ReactNode } from "react";
import { Activity, FlaskConical, GitBranch, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { Section } from "../components/Section";

const validationMetrics = [
  "Profit Factor",
  "Maximum Drawdown",
  "Win Rate",
  "Expectancy",
  "Sharpe Ratio",
  "Sortino Ratio",
  "Calmar Ratio",
  "Trade Frequency",
  "Recovery Factor",
];

const coreModules = [
  "Market Regime",
  "Trend Bias",
  "SMC",
  "Volume",
  "Signal Score",
  "Risk Engine",
];

const optimizationTests = [
  "Backtest",
  "Out-of-Sample Test",
  "Walk Forward Testing",
  "Monte Carlo Simulation",
];

export function ComplexityPage() {
  return (
    <Section
      id="complexity"
      eyebrow="Complexity Control"
      title="複雜度控管"
      description="本系統追求高品質、可重複、可驗證的交易，不靠堆疊指標來製造稀少訊號。新增模組必須證明能提升策略品質，否則只保留為觀察功能。"
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Principle
          icon={<GitBranch size={21} />}
          title="方向只做 Bias"
          text="1D 與 4H 只決定優先做多、優先做空或暫停交易，不重複驗證低週期進場訊號。"
        />
        <Principle
          icon={<Activity size={21} />}
          title="低週期只做 Entry"
          text="15M 與 5M 專注 Liquidity Sweep、OB、FVG、Entry Candle、Volume 與 Momentum。"
        />
        <Principle
          icon={<ShieldCheck size={21} />}
          title="風控獨立決策"
          text="Signal Score 回答是否有機會；Risk Engine 回答是否允許交易。Risk Score 不會加入 Signal Score。"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel title="正式納入前必須驗證" icon={<FlaskConical size={19} />}>
          <div className="grid gap-2 sm:grid-cols-2">
            {validationMetrics.map((metric) => (
              <Item key={metric}>{metric}</Item>
            ))}
          </div>
        </Panel>

        <Panel title="簡潔優先核心模組" icon={<SlidersHorizontal size={19} />}>
          <div className="grid gap-2 sm:grid-cols-2">
            {coreModules.map((module) => (
              <Item key={module}>{module}</Item>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            功能相近、高度相關或沒有 A/B 回測改善的模組，不納入正式策略權重。
          </p>
        </Panel>
      </div>

      <div className="mt-5 rounded-lg border border-terminal-cyan/20 bg-gradient-to-br from-terminal-cyan/10 via-terminal-panel to-terminal-violet/10 p-5 shadow-violet">
        <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="text-sm font-semibold text-white">持續優化規則</p>
            <p className="mt-2 text-sm leading-7 text-slate-400">
              權重、SMC 條件、ATR 倍數、EMA 週期、成交量門檻與 Risk Score 門檻都不能永久固定。每次參數調整都必須重新驗證穩定性。
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {optimizationTests.map((test) => (
              <Item key={test}>{test}</Item>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

function Principle({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-terminal-panel p-5">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md border border-terminal-green/25 bg-terminal-green/10 text-terminal-green">
        {icon}
      </div>
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
    </div>
  );
}

function Panel({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-white/10 bg-terminal-panel p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-md border border-terminal-cyan/25 bg-terminal-cyan/10 text-terminal-cyan">
          {icon}
        </span>
        <h3 className="font-semibold text-white">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Item({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-300">
      {children}
    </div>
  );
}
