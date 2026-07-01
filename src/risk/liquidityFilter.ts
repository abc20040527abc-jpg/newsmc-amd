import { stabilityConfig } from "../config/stabilityConfig";

export interface LiquidityInput {
  volumeRatio: number;
  spreadPercent: number;
  slippagePercent: number;
  estimatedDepthUsd?: number;
}

export interface LiquidityFilterResult {
  status: "pass" | "warning" | "blocked";
  orderBookDepthUsd: number;
  spreadPercent: number;
  slippagePercent: number;
  reasons: string[];
}

export const evaluateLiquidityFilter = (input: LiquidityInput): LiquidityFilterResult => {
  const reasons: string[] = [];
  const orderBookDepthUsd = input.estimatedDepthUsd ?? input.volumeRatio * 400000;
  let riskPoints = 0;

  if (input.volumeRatio < stabilityConfig.liquidity.minVolumeRatio) {
    riskPoints += 25;
    reasons.push("Volume ratio is below liquidity threshold");
  }
  if (input.spreadPercent > stabilityConfig.liquidity.maxSpreadPercent) {
    riskPoints += 35;
    reasons.push("Bid/ask spread is too wide");
  }
  if (input.slippagePercent > stabilityConfig.liquidity.maxSlippagePercent) {
    riskPoints += 35;
    reasons.push("Estimated slippage is too high");
  }
  if (orderBookDepthUsd < stabilityConfig.liquidity.minDepthUsd) {
    riskPoints += 20;
    reasons.push("Estimated executable depth is insufficient");
  }
  if (reasons.length === 0) reasons.push("Liquidity filter passed");

  return {
    status: riskPoints >= 35 ? "blocked" : riskPoints > 0 ? "warning" : "pass",
    orderBookDepthUsd,
    spreadPercent: input.spreadPercent,
    slippagePercent: input.slippagePercent,
    reasons,
  };
};
