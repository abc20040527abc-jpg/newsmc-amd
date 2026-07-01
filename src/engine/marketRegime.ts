import { v2Config } from "../config/v2Config";
import { calculateEma, emaSlope } from "../indicators/ema";
import { percentDistance } from "../indicators/math";
import type { MarketCandle } from "../types/market";

export type MarketRegime = "Bull Market" | "Bear Market" | "Sideway" | "High Volatility" | "Low Volatility";

export interface MarketRegimeResult {
  regime: MarketRegime;
  trendDirection: "bullish" | "bearish" | "neutral";
  atrPercent: number;
  rangePercent: number;
  scoreAdjustment: number;
  riskAdjustment: number;
  reason: string;
}

export const detectMarketRegime = (candles: MarketCandle[], atrPercent: number): MarketRegimeResult => {
  const latest = candles[candles.length - 1];
  const closes = candles.map((candle) => candle.close);
  const ema = calculateEma(closes, Math.min(200, closes.length));
  const slope = emaSlope(closes, Math.min(200, closes.length));
  const recent = candles.slice(-48);
  const rangeHigh = Math.max(...recent.map((candle) => candle.high));
  const rangeLow = Math.min(...recent.map((candle) => candle.low));
  const rangePercent = percentDistance(rangeHigh, rangeLow);

  if (atrPercent >= v2Config.regimes.highVolatilityAtrPercent) {
    return {
      regime: "High Volatility",
      trendDirection: latest.close >= ema ? "bullish" : "bearish",
      atrPercent,
      rangePercent,
      scoreAdjustment: -10,
      riskAdjustment: 20,
      reason: `ATR ${atrPercent.toFixed(2)}% is above high-volatility threshold`,
    };
  }

  if (atrPercent <= v2Config.regimes.lowVolatilityAtrPercent) {
    return {
      regime: "Low Volatility",
      trendDirection: "neutral",
      atrPercent,
      rangePercent,
      scoreAdjustment: -5,
      riskAdjustment: 5,
      reason: `ATR ${atrPercent.toFixed(2)}% is compressed`,
    };
  }

  if (rangePercent <= v2Config.regimes.sidewayRangePercent || slope === "flat") {
    return {
      regime: "Sideway",
      trendDirection: "neutral",
      atrPercent,
      rangePercent,
      scoreAdjustment: -8,
      riskAdjustment: 8,
      reason: `Range ${rangePercent.toFixed(2)}% or EMA slope is flat`,
    };
  }

  if (latest.close > ema && slope === "rising") {
    return {
      regime: "Bull Market",
      trendDirection: "bullish",
      atrPercent,
      rangePercent,
      scoreAdjustment: 3,
      riskAdjustment: -3,
      reason: "Price is above rising EMA200",
    };
  }

  return {
    regime: "Bear Market",
    trendDirection: "bearish",
    atrPercent,
    rangePercent,
    scoreAdjustment: 3,
    riskAdjustment: -3,
    reason: "Price is below falling or non-rising EMA200",
  };
};
