import { AlertTriangle, ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { TradeSignal } from "../types/signal";
import { Badge } from "./Badge";
import { ScoreBar } from "./ScoreBar";

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value > 100 ? 1 : 3,
  }).format(value);

export function SignalCard({ signal }: { signal: TradeSignal }) {
  const isLong = signal.direction === "Long";
  const directionTone = isLong ? "green" : "red";
  const statusTone = signal.status === "高品質訊號" ? "green" : signal.status === "可觀察" ? "blue" : "gray";
  const riskTone = signal.riskLevel === "高" ? "amber" : signal.riskLevel === "中" ? "violet" : "green";

  return (
    <article className="rounded-lg border border-white/10 bg-terminal-panel/88 p-4 shadow-glow backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-mono text-lg font-semibold text-white">{signal.symbol}</h3>
            <Badge tone={directionTone}>
              <span className="mr-1">{isLong ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}</span>
              {signal.direction}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {signal.exchange} · {signal.timeframe}
          </p>
        </div>
        <Badge tone={statusTone}>{signal.status}</Badge>
      </div>

      <div className="mt-5">
        <ScoreBar score={signal.score} />
      </div>

      <p className="mt-4 min-h-10 text-sm leading-6 text-slate-300">{signal.setup}</p>

      <div className="mt-5 grid grid-cols-3 gap-2 text-xs">
        <Metric label="進場" value={formatPrice(signal.entry)} />
        <Metric label="止損" value={formatPrice(signal.stopLoss)} />
        <Metric label="止盈" value={formatPrice(signal.takeProfit)} />
      </div>

      <div className="mt-4 grid gap-2 text-xs text-slate-300">
        <div className="flex justify-between gap-3 border-t border-white/10 pt-3">
          <span className="text-slate-500">R 倍數</span>
          <span className="font-mono text-white">{signal.rMultiple.toFixed(2)}R</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-500">趨勢</span>
          <span className="text-right">{signal.trendStatus}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-500">成交量</span>
          <span>{signal.volumeStatus}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone={riskTone}>風險：{signal.riskLevel}</Badge>
        {signal.riskLevel === "高" ? (
          <Badge tone="amber">
            <AlertTriangle size={13} className="mr-1" />
            需人工確認
          </Badge>
        ) : null}
      </div>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.03] p-3">
      <p className="text-slate-500">{label}</p>
      <p className="mt-1 truncate font-mono text-sm font-semibold text-white">{value}</p>
    </div>
  );
}
