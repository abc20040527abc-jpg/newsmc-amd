import type { MarketCandle } from "../types/market";

export interface DataValidationResult {
  valid: boolean;
  status: "pass" | "warning" | "blocked";
  issues: string[];
  checkedAt: string;
}

export const validateMarketDataQuality = (timeframes: Record<string, MarketCandle[]>, now = new Date()): DataValidationResult => {
  const issues: string[] = [];

  for (const [timeframe, candles] of Object.entries(timeframes)) {
    if (candles.length < 50) issues.push(`${timeframe}: insufficient candle count`);

    const timestamps = new Set<number>();
    for (let index = 0; index < candles.length; index += 1) {
      const candle = candles[index];
      if (!Number.isFinite(candle.close) || candle.close <= 0) issues.push(`${timeframe}: invalid price at ${index}`);
      if (candle.high < candle.low) issues.push(`${timeframe}: high is below low at ${index}`);
      if (candle.volume < 0 || !Number.isFinite(candle.volume)) issues.push(`${timeframe}: invalid volume at ${index}`);
      if (timestamps.has(candle.time)) issues.push(`${timeframe}: duplicated timestamp ${candle.time}`);
      timestamps.add(candle.time);
      if (index > 0 && candle.time <= candles[index - 1].time) issues.push(`${timeframe}: timestamp order error at ${index}`);
    }

    const latest = candles[candles.length - 1];
    if (latest && now.getTime() - latest.time > 1000 * 60 * 60 * 24 * 3) issues.push(`${timeframe}: latest candle appears stale`);
  }

  return {
    valid: issues.length === 0,
    status: issues.length === 0 ? "pass" : issues.length <= 2 ? "warning" : "blocked",
    issues: issues.length === 0 ? ["Market data validation passed"] : issues,
    checkedAt: now.toISOString(),
  };
};
