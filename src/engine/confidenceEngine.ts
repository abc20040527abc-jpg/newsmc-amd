import { stabilityConfig } from "../config/stabilityConfig";
import type { MarketRegimeResult } from "./marketRegime";

export interface ConfidenceInput {
  sampleSize: number;
  winRate: number;
  profitFactor: number;
  expectancy: number;
  recentPerformanceScore: number;
  marketRegime: MarketRegimeResult;
}

export interface ConfidenceResult {
  score: number;
  level: "low" | "medium" | "high";
  allowTrade: boolean;
  recommendedAction: "block" | "reduce_size" | "normal_size";
  reasons: string[];
}

export const evaluateConfidence = (input: ConfidenceInput): ConfidenceResult => {
  const reasons: string[] = [];
  let score = 50;

  if (input.sampleSize >= stabilityConfig.confidence.minimumSampleSize) score += 15;
  else {
    score -= 20;
    reasons.push("Historical sample size is insufficient");
  }

  if (input.winRate >= stabilityConfig.confidence.minimumWinRate) score += 10;
  else reasons.push("Win rate is below confidence threshold");

  if (input.profitFactor >= stabilityConfig.confidence.minimumProfitFactor) score += 15;
  else {
    score -= 15;
    reasons.push("Profit factor is below confidence threshold");
  }

  if (input.expectancy > stabilityConfig.confidence.minimumExpectancy) score += 10;
  else {
    score -= 15;
    reasons.push("Expectancy is not positive");
  }

  score += Math.round((input.recentPerformanceScore - 50) * 0.3);
  if (input.marketRegime.regime === "Sideway" || input.marketRegime.regime === "High Volatility") {
    score -= 8;
    reasons.push(`${input.marketRegime.regime} requires lower confidence`);
  }

  score = Math.max(0, Math.min(100, score));
  if (reasons.length === 0) reasons.push("Confidence inputs are acceptable");

  return {
    score,
    level: score >= 75 ? "high" : score >= stabilityConfig.confidence.blockBelow ? "medium" : "low",
    allowTrade: score >= stabilityConfig.confidence.blockBelow,
    recommendedAction: score < stabilityConfig.confidence.blockBelow ? "block" : score < 70 ? "reduce_size" : "normal_size",
    reasons,
  };
};
