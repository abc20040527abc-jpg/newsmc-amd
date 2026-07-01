import { v2Config } from "../config/v2Config";
import type { MarketRegimeResult } from "../engine/marketRegime";

export interface RiskInput {
  atrPercent: number;
  volumeRatio: number;
  spreadPercent?: number;
  slippagePercent?: number;
  fundingPercent?: number;
  oiChangePercent?: number;
  exchangeHealthy?: boolean;
  highImpactNews?: boolean;
  economicEventRisk?: boolean;
  dailyLossPercent?: number;
  weeklyLossPercent?: number;
  consecutiveLosses?: number;
  strategyDrawdownPercent?: number;
  marketRegime: MarketRegimeResult;
}

export interface RiskEngineResult {
  riskScore: number;
  allowTrade: boolean;
  level: "Low" | "Medium" | "High" | "Blocked";
  reasons: string[];
}

export const evaluateRisk = (input: RiskInput): RiskEngineResult => {
  const reasons: string[] = [];
  let riskScore = 0;

  riskScore += Math.max(0, input.marketRegime.riskAdjustment);
  if (input.atrPercent >= 4.5) {
    riskScore += 35;
    reasons.push("ATR is extreme");
  }
  if ((input.spreadPercent ?? 0) > v2Config.risk.maxSpreadPercent) {
    riskScore += 25;
    reasons.push("Spread exceeds allowed threshold");
  }
  if ((input.slippagePercent ?? 0) > v2Config.risk.maxSlippagePercent) {
    riskScore += 25;
    reasons.push("Estimated slippage is too high");
  }
  if (Math.abs(input.fundingPercent ?? 0) > v2Config.risk.highFundingPercent) {
    riskScore += 15;
    reasons.push("Funding rate is elevated");
  }
  if ((input.oiChangePercent ?? 0) > v2Config.risk.highOiChangePercent) {
    riskScore += 15;
    reasons.push("Open interest increased too quickly");
  }
  if (input.exchangeHealthy === false) {
    riskScore += 40;
    reasons.push("Exchange health check failed");
  }
  if (input.highImpactNews) {
    riskScore += 35;
    reasons.push("High-impact news risk is active");
  }
  if (input.economicEventRisk) {
    riskScore += 30;
    reasons.push("Economic event risk is active");
  }
  if ((input.dailyLossPercent ?? 0) >= v2Config.risk.maxDailyLossPercent) {
    riskScore += 100;
    reasons.push("Daily circuit breaker triggered");
  }
  if ((input.weeklyLossPercent ?? 0) >= v2Config.risk.maxWeeklyLossPercent) {
    riskScore += 100;
    reasons.push("Weekly circuit breaker triggered");
  }
  if ((input.consecutiveLosses ?? 0) >= v2Config.risk.maxConsecutiveLosses) {
    riskScore += 80;
    reasons.push("Consecutive-loss circuit breaker triggered");
  }
  if ((input.strategyDrawdownPercent ?? 0) >= v2Config.risk.maxStrategyDrawdownPercent) {
    riskScore += 100;
    reasons.push("Strategy drawdown circuit breaker triggered");
  }

  riskScore = Math.min(100, riskScore);
  const allowTrade = riskScore < v2Config.risk.riskBlockThreshold;
  const level = !allowTrade ? "Blocked" : riskScore >= 45 ? "High" : riskScore >= 20 ? "Medium" : "Low";
  if (reasons.length === 0) reasons.push("No blocking risk condition detected");

  return { riskScore, allowTrade, level, reasons };
};
