import { stabilityConfig } from "../config/stabilityConfig";

export interface StrategyHealthMetrics {
  profitFactor30d: number;
  winRateLast100: number;
  expectancyLast100: number;
  drawdownPercent: number;
  consecutiveLosses: number;
}

export interface StrategyHealthResult {
  status: "healthy" | "degraded" | "stopped";
  tradingAllowed: boolean;
  metrics: StrategyHealthMetrics;
  reasons: string[];
}

export const evaluateStrategyHealth = (metrics: StrategyHealthMetrics): StrategyHealthResult => {
  const reasons: string[] = [];

  if (metrics.profitFactor30d < stabilityConfig.health.minProfitFactor) reasons.push("30D Profit Factor is below threshold");
  if (metrics.expectancyLast100 <= stabilityConfig.health.minExpectancy) reasons.push("Last 100 trades expectancy is not positive");
  if (metrics.drawdownPercent >= stabilityConfig.health.maxDrawdownPercent) reasons.push("Drawdown exceeds strategy health limit");
  if (metrics.consecutiveLosses >= stabilityConfig.health.maxConsecutiveLosses) reasons.push("Consecutive losses exceed strategy health limit");

  if (reasons.length === 0) {
    return { status: "healthy", tradingAllowed: true, metrics, reasons: ["Strategy health is acceptable"] };
  }

  const stopped = metrics.drawdownPercent >= stabilityConfig.health.maxDrawdownPercent || metrics.consecutiveLosses >= stabilityConfig.health.maxConsecutiveLosses;
  return { status: stopped ? "stopped" : "degraded", tradingAllowed: !stopped, metrics, reasons };
};
