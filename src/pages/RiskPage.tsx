import type { ReactNode } from "react";
import { Ban, CircleDollarSign, ShieldAlert } from "lucide-react";
import { Section } from "../components/Section";

const riskRules = [
  "每筆交易風險控制在本金 0.5% 到 1%",
  "不使用馬丁格爾",
  "不使用網格硬凹",
  "不連續補倉攤平",
  "避免重大新聞前後亂開單",
  "每日虧損達 3% 停止交易",
];

export function RiskPage() {
  return (
    <Section
      id="risk"
      eyebrow="Risk Control"
      title="風險控管頁"
      description="系統只提供策略分析與訊號展示，風控規則優先於任何分數與方向判斷。即使來源設定為 BingX，也不代表自動下單。"
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Policy icon={<CircleDollarSign size={22} />} title="單筆風險" text="本金 0.5% 到 1%，避免單筆交易造成不可逆傷害。" />
        <Policy icon={<Ban size={22} />} title="禁止硬凹" text="不使用馬丁格爾、網格硬凹或連續補倉攤平。" />
        <Policy icon={<ShieldAlert size={22} />} title="日內停損" text="每日虧損達 3% 停止交易，新聞前後降低出手頻率。" />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {riskRules.map((rule) => (
          <div key={rule} className="rounded-lg border border-white/10 bg-terminal-panel p-4 text-sm text-slate-300">
            {rule}
          </div>
        ))}
      </div>
    </Section>
  );
}

function Policy({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-terminal-panel p-5">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md border border-terminal-cyan/25 bg-terminal-cyan/10 text-terminal-cyan">
        {icon}
      </div>
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
    </div>
  );
}
