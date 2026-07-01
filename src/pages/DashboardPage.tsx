import { primaryExchange } from "../data/exchange";
import { signals } from "../data/signals";
import { Section } from "../components/Section";
import { SignalCard } from "../components/SignalCard";
import { ScoreBar } from "../components/ScoreBar";
import { Badge } from "../components/Badge";
import { AnalysisRunner } from "../components/AnalysisRunner";

export function DashboardPage() {
  return (
    <Section
      id="dashboard"
      eyebrow="Dashboard"
      title="訊號面板頁 Dashboard"
      description={`主要交易來源設定為 ${primaryExchange.name}。以下仍為 mock data 展示，不串接交易所 API、不使用真實 API key，也不進行自動下單。`}
    >
      <AnalysisRunner />
      <div className="mb-5 grid gap-4 md:grid-cols-4">
        <Summary label="主要來源" value={primaryExchange.name} />
        <Summary label="掃描幣種" value={String(signals.length)} />
        <Summary label="高品質訊號" value={String(signals.filter((signal) => signal.score >= 80).length)} />
        <Summary label="高風險待確認" value={String(signals.filter((signal) => signal.riskLevel === "高").length)} />
      </div>
      <div className="grid gap-4 xl:grid-cols-5">
        {signals.map((signal) => (
          <SignalCard key={signal.symbol} signal={signal} />
        ))}
      </div>
      <div className="mt-6 overflow-hidden rounded-lg border border-white/10 bg-terminal-panel">
        <div className="border-b border-white/10 px-4 py-3">
          <p className="text-sm font-semibold text-white">BingX Signal Matrix</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">交易所</th>
                <th className="px-4 py-3">幣種</th>
                <th className="px-4 py-3">方向</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">進場 / 止損 / 止盈</th>
                <th className="px-4 py-3">R</th>
                <th className="px-4 py-3">風險</th>
                <th className="px-4 py-3">狀態</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {signals.map((signal) => (
                <tr key={signal.symbol} className="text-slate-300">
                  <td className="px-4 py-4 text-terminal-cyan">{signal.exchange}</td>
                  <td className="px-4 py-4 font-mono font-semibold text-white">{signal.symbol}</td>
                  <td className="px-4 py-4">
                    <Badge tone={signal.direction === "Long" ? "green" : "red"}>{signal.direction}</Badge>
                  </td>
                  <td className="px-4 py-4">
                    <div className="w-40">
                      <ScoreBar score={signal.score} compact />
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono">
                    {signal.entry} / {signal.stopLoss} / {signal.takeProfit}
                  </td>
                  <td className="px-4 py-4 font-mono">{signal.rMultiple.toFixed(2)}R</td>
                  <td className="px-4 py-4">
                    <Badge tone={signal.riskLevel === "高" ? "amber" : signal.riskLevel === "中" ? "violet" : "green"}>
                      {signal.riskLevel}
                    </Badge>
                  </td>
                  <td className="px-4 py-4">{signal.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Section>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-terminal-panel p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
