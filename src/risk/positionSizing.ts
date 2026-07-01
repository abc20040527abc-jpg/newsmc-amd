import { stabilityConfig } from "../config/stabilityConfig";
import type { CorrelationResult } from "../engine/correlationEngine";
import type { ConfidenceResult } from "../engine/confidenceEngine";
import type { MarketRegimeResult } from "../engine/marketRegime";
import type { RiskEngineResult } from "./riskEngine";

export type PositionMode = "conservative" | "standard" | "advanced";

export interface PositionSizingResult {
  mode: PositionMode;
  baseRiskPercent: number;
  adjustedRiskPercent: number;
  maxAllowedRiskPercent: number;
  action: "block" | "reduce" | "allow";
  reasons: string[];
}

export const calculatePositionSizing = (
  mode: PositionMode,
  signalScore: number,
  risk: RiskEngineResult,
  confidence: ConfidenceResult,
  marketRegime: MarketRegimeResult,
  correlation: CorrelationResult,
  adaptiveMaxRiskPercent: number,
): PositionSizingResult => {
  const reasons: string[] = [];
  let adjusted = stabilityConfig.positionRiskPercent[mode];

  if (!risk.allowTrade || !confidence.allowTrade) {
    reasons.push("Risk or confidence gate blocks new positions");
    return { mode, baseRiskPercent: stabilityConfig.positionRiskPercent[mode], adjustedRiskPercent: 0, maxAllowedRiskPercent: adaptiveMaxRiskPercent, action: "block", reasons };
  }

  if (signalScore < 90) {
    adjusted *= 0.7;
    reasons.push("Signal score below tradable threshold, reduce size");
  }
  if (risk.level === "High" || risk.level === "Medium") {
    adjusted *= risk.level === "High" ? 0.4 : 0.7;
    reasons.push(`${risk.level} risk level reduces size`);
  }
  if (confidence.recommendedAction === "reduce_size") {
    adjusted *= 0.6;
    reasons.push("Confidence engine recommends reduced size");
  }
  if (marketRegime.regime === "High Volatility" || marketRegime.regime === "Sideway") {
    adjusted *= 0.6;
    reasons.push(`${marketRegime.regime} regime reduces size`);
  }
  if (correlation.action === "select_best_only") {
    adjusted = 0;
    reasons.push("Correlation engine allows only the best correlated signal");
  } else if (correlation.action === "reduce_size") {
    adjusted *= 0.5;
    reasons.push("Correlation exposure reduces size");
  }

  adjusted = Math.min(adjusted, adaptiveMaxRiskPercent, stabilityConfig.exposure.maxSingleSymbolRiskPercent);
  adjusted = Math.max(0, Number(adjusted.toFixed(3)));
  if (reasons.length === 0) reasons.push("Standard position size allowed");

  return {
    mode,
    baseRiskPercent: stabilityConfig.positionRiskPercent[mode],
    adjustedRiskPercent: adjusted,
    maxAllowedRiskPercent: adaptiveMaxRiskPercent,
    action: adjusted === 0 ? "block" : adjusted < stabilityConfig.positionRiskPercent[mode] ? "reduce" : "allow",
    reasons,
  };
};
