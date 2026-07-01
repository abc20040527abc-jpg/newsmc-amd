import type { MarketCandle } from "../types/market";
import { percentDistance } from "../indicators/math";

export const detectOrderBlock = (candles: MarketCandle[], direction: "bullish" | "bearish" | "neutral", currentPrice: number, maxDistancePercent: number) => {
  if (direction === "neutral") {
    return { exists: false, type: "none" as const, rangeLow: 0, rangeHigh: 0, distancePercent: 0, status: "none" };
  }
  const search = candles.slice(-50, -1);
  for (let i = search.length - 2; i >= 0; i -= 1) {
    const candle = search[i];
    const next = search[i + 1];
    const bullishCandidate = direction === "bullish" && candle.close < candle.open && next.close > next.open && next.close > candle.high;
    const bearishCandidate = direction === "bearish" && candle.close > candle.open && next.close < next.open && next.close < candle.low;
    if (bullishCandidate || bearishCandidate) {
      const rangeLow = candle.low;
      const rangeHigh = candle.high;
      const distancePercent = percentDistance(currentPrice, direction === "bullish" ? rangeHigh : rangeLow);
      const invalid = direction === "bullish" ? currentPrice < rangeLow : currentPrice > rangeHigh;
      return {
        exists: !invalid && distancePercent <= maxDistancePercent,
        type: direction,
        rangeLow,
        rangeHigh,
        distancePercent,
        status: invalid ? "invalid" : distancePercent <= maxDistancePercent ? "active" : "far",
      };
    }
  }
  return { exists: false, type: "none" as const, rangeLow: 0, rangeHigh: 0, distancePercent: 0, status: "none" };
};
