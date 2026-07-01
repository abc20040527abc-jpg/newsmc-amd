import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Section } from "../components/Section";

const longRules = [
  "高週期趨勢偏多",
  "價格站上 EMA200",
  "價格掃過前低流動性",
  "出現 CHOCH 或 BOS 向上",
  "回踩 Bullish Order Block 或 FVG",
  "成交量放大",
  "ATR 波動合理",
  "止損放在掃流動性低點下方",
  "止盈使用 1R 到 1.5R",
];

const shortRules = [
  "高週期趨勢偏空",
  "價格跌破 EMA200",
  "價格掃過前高流動性",
  "出現 CHOCH 或 BOS 向下",
  "回踩 Bearish Order Block 或 FVG",
  "成交量放大",
  "ATR 波動合理",
  "止損放在掃流動性高點上方",
  "止盈使用 1R 到 1.5R",
];

export function StrategyPage() {
  return (
    <Section
      id="strategy"
      eyebrow="Strategy Logic"
      title="策略邏輯頁"
      description="系統用條件組合過濾訊號，不把單一指標當成進場理由。所有條件都需要結合市場結構與風險位置檢查。"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <RulePanel title="多單邏輯" tone="green" icon={<ArrowUpRight size={20} />} rules={longRules} />
        <RulePanel title="空單邏輯" tone="red" icon={<ArrowDownRight size={20} />} rules={shortRules} />
      </div>
    </Section>
  );
}

function RulePanel({
  title,
  tone,
  icon,
  rules,
}: {
  title: string;
  tone: "green" | "red";
  icon: ReactNode;
  rules: string[];
}) {
  const color =
    tone === "green"
      ? "text-terminal-green border-terminal-green/25 bg-terminal-green/10"
      : "text-terminal-red border-terminal-red/25 bg-terminal-red/10";

  return (
    <div className="rounded-lg border border-white/10 bg-terminal-panel p-5">
      <div className="mb-5 flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-md border ${color}`}>{icon}</span>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
      </div>
      <div className="grid gap-3">
        {rules.map((rule, index) => (
          <div key={rule} className="flex items-center gap-3 rounded-md border border-white/10 bg-white/[0.03] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-white/10 font-mono text-xs text-slate-300">
              {index + 1}
            </span>
            <span className="text-sm text-slate-300">{rule}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
