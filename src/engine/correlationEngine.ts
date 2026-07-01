import { stabilityConfig } from "../config/stabilityConfig";

const correlationGroups: Record<string, string[]> = {
  majors: ["BTC", "ETH", "SOL", "BNB", "XRP", "ADA"],
  meme: ["DOGE", "SHIB", "PEPE", "BONK", "FLOKI", "WIF"],
  ai: ["FET", "TAO", "RENDER", "RNDR", "ARKM"],
};

export interface CorrelationResult {
  group: string;
  correlationRisk: "low" | "medium" | "high";
  maxGroupExposurePercent: number;
  action: "allow" | "reduce_size" | "select_best_only";
  reason: string;
}

export const evaluateCorrelationRisk = (symbol: string, sameDirectionSignals = 1): CorrelationResult => {
  const base = symbol.replace(/[-_/]?USDT.*/i, "").toUpperCase();
  const group = Object.entries(correlationGroups).find(([, symbols]) => symbols.some((candidate) => base.includes(candidate)))?.[0] ?? "uncorrelated";

  if (sameDirectionSignals >= 3 && group !== "uncorrelated") {
    return {
      group,
      correlationRisk: "high",
      maxGroupExposurePercent: stabilityConfig.exposure.maxCorrelatedDirectionRiskPercent,
      action: "select_best_only",
      reason: "Multiple correlated same-direction signals detected",
    };
  }

  if (sameDirectionSignals === 2 && group !== "uncorrelated") {
    return {
      group,
      correlationRisk: "medium",
      maxGroupExposurePercent: stabilityConfig.exposure.maxCorrelatedDirectionRiskPercent,
      action: "reduce_size",
      reason: "Correlated symbol group should use reduced exposure",
    };
  }

  return {
    group,
    correlationRisk: "low",
    maxGroupExposurePercent: stabilityConfig.exposure.maxSingleSymbolRiskPercent,
    action: "allow",
    reason: "No excessive correlated exposure detected",
  };
};
