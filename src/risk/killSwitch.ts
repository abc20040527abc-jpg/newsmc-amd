import { stabilityConfig } from "../config/stabilityConfig";
import type { DataValidationResult } from "../validation/dataValidation";
import type { NewsEventRiskResult } from "./newsEventRisk";
import type { RiskEngineResult } from "./riskEngine";

export interface KillSwitchInput {
  risk: RiskEngineResult;
  dataValidation: DataValidationResult;
  newsEventRisk: NewsEventRiskResult;
  strategyTradingAllowed: boolean;
  apiErrorRatePercent?: number;
  exchangeLatencyMs?: number;
  manualHalt?: boolean;
  dailyLossPercent?: number;
  weeklyLossPercent?: number;
  drawdownPercent?: number;
}

export interface KillSwitchResult {
  active: boolean;
  requiresManualReset: boolean;
  triggers: string[];
}

export const evaluateKillSwitch = (input: KillSwitchInput): KillSwitchResult => {
  const triggers: string[] = [];

  if (input.manualHalt) triggers.push("Manual halt is active");
  if (!input.risk.allowTrade) triggers.push("Risk engine blocks trading");
  if (input.dataValidation.status === "blocked") triggers.push("Market data validation is blocked");
  if (input.newsEventRisk.blocked) triggers.push("High-impact event block is active");
  if (!input.strategyTradingAllowed) triggers.push("Strategy health monitor stopped trading");
  if ((input.apiErrorRatePercent ?? 0) >= stabilityConfig.killSwitch.maxApiErrorRatePercent) triggers.push("API error rate is too high");
  if ((input.exchangeLatencyMs ?? 0) >= stabilityConfig.killSwitch.maxExchangeLatencyMs) triggers.push("Exchange latency is too high");
  if ((input.dailyLossPercent ?? 0) >= stabilityConfig.killSwitch.maxDailyLossPercent) triggers.push("Daily loss limit reached");
  if ((input.weeklyLossPercent ?? 0) >= stabilityConfig.killSwitch.maxWeeklyLossPercent) triggers.push("Weekly loss limit reached");
  if ((input.drawdownPercent ?? 0) >= stabilityConfig.killSwitch.maxDrawdownPercent) triggers.push("Maximum drawdown limit reached");

  return {
    active: triggers.length > 0,
    requiresManualReset: triggers.length > 0,
    triggers: triggers.length > 0 ? triggers : ["Kill Switch is clear"],
  };
};
