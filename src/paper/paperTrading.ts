import { stabilityConfig } from "../config/stabilityConfig";

export interface PaperTradingMetrics {
  daysRunning: number;
  profitFactor: number;
  maxDrawdownPercent: number;
  expectancy: number;
  tradeCount: number;
  executionErrors: number;
  riskBlocksVerified: boolean;
}

export interface PaperTradingGateResult {
  passed: boolean;
  status: "not_started" | "running" | "passed" | "failed";
  metrics: PaperTradingMetrics;
  requirements: string[];
}

export const evaluatePaperTradingGate = (metrics: PaperTradingMetrics): PaperTradingGateResult => {
  const requirements: string[] = [];
  if (metrics.daysRunning < stabilityConfig.minimumPaperTradingDays) requirements.push("Paper Trading must run at least 30 days");
  if (metrics.profitFactor <= stabilityConfig.paperTradingMinimums.profitFactor) requirements.push("Profit Factor must be > 1.3");
  if (metrics.maxDrawdownPercent >= stabilityConfig.paperTradingMinimums.maxDrawdownPercent) requirements.push("Max Drawdown must be < 10%");
  if (metrics.expectancy <= stabilityConfig.paperTradingMinimums.expectancy) requirements.push("Expectancy must be > 0");
  if (metrics.tradeCount < stabilityConfig.paperTradingMinimums.tradeCount) requirements.push("Trade Count must be >= 50");
  if (metrics.executionErrors > 0) requirements.push("Execution errors must be zero");
  if (!metrics.riskBlocksVerified) requirements.push("Risk Engine must verify high-risk blocks");

  return {
    passed: requirements.length === 0,
    status: requirements.length === 0 ? "passed" : metrics.daysRunning === 0 ? "not_started" : "running",
    metrics,
    requirements: requirements.length === 0 ? ["Paper Trading gate passed"] : requirements,
  };
};
