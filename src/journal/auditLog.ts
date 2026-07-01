import type { EngineSignal } from "../types/market";

export interface AuditLogRecord {
  id: string;
  type: "signal" | "risk_block" | "data_issue" | "event_block" | "kill_switch";
  timestamp: string;
  strategyVersion: string;
  configVersion: string;
  symbol: string;
  timeframe: string;
  direction: string;
  marketRegime: string;
  signalScore: number;
  riskScore: number;
  confidenceScore: number;
  scoreBreakdown: string[];
  riskReasons: string[];
  entryReason: string[];
  rejectionReason: string[];
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number | null;
  exitReason: string | null;
  pnl: number | null;
  fee: number | null;
  slippage: number | null;
  funding: number | null;
}

export const buildAuditLogRecord = (signal: EngineSignal): AuditLogRecord => ({
  id: `${signal.symbol}-${signal.timestamp}`,
  type: signal.killSwitch.active ? "kill_switch" : signal.decision === "NO_TRADE" ? "risk_block" : "signal",
  timestamp: signal.timestamp,
  strategyVersion: signal.version.strategyVersion,
  configVersion: signal.version.configVersion,
  symbol: signal.symbol,
  timeframe: "1D/4H/1H/15M",
  direction: signal.trade.direction,
  marketRegime: signal.marketRegime.regime,
  signalScore: signal.score.final,
  riskScore: signal.risk.riskScore,
  confidenceScore: signal.confidence.score,
  scoreBreakdown: signal.score.breakdown.map((item) => `${item.key}:${item.points}/${item.maxPoints}`),
  riskReasons: signal.risk.reasons,
  entryReason: signal.reasons,
  rejectionReason: signal.rejectionReasons,
  entryPrice: signal.trade.entry,
  stopLoss: signal.trade.stopLoss,
  takeProfit: signal.trade.tp1,
  exitPrice: null,
  exitReason: null,
  pnl: null,
  fee: null,
  slippage: signal.liquidityFilter.slippagePercent,
  funding: null,
});
