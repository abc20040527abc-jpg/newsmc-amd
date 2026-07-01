import type { MarketCandle } from "../types/market";
import { percentDistance } from "../indicators/math";

export const detectFvg = (candles: MarketCandle[], currentPrice: number, minSizePercent: number) => {
  for (let i = candles.length - 3; i >= Math.max(2, candles.length - 60); i -= 1) {
    const c1 = candles[i - 2];
    const c3 = candles[i];
    if (c1.high < c3.low) {
      const gapSize = c3.low - c1.high;
      if ((gapSize / currentPrice) * 100 >= minSizePercent) {
        const fullyMitigated = candles.slice(i + 1).some((candle) => candle.low <= c1.high);
        return {
          exists: !fullyMitigated,
          type: "bullish" as const,
          rangeLow: c1.high,
          rangeHigh: c3.low,
          gapSize,
          distancePercent: percentDistance(currentPrice, c3.low),
          status: fullyMitigated ? "fully_mitigated" : "unfilled",
        };
      }
    }
    if (c1.low > c3.high) {
      const gapSize = c1.low - c3.high;
      if ((gapSize / currentPrice) * 100 >= minSizePercent) {
        const fullyMitigated = candles.slice(i + 1).some((candle) => candle.high >= c1.low);
        return {
          exists: !fullyMitigated,
          type: "bearish" as const,
          rangeLow: c3.high,
          rangeHigh: c1.low,
          gapSize,
          distancePercent: percentDistance(currentPrice, c3.high),
          status: fullyMitigated ? "fully_mitigated" : "unfilled",
        };
      }
    }
  }
  return { exists: false, type: "none" as const, rangeLow: 0, rangeHigh: 0, gapSize: 0, distancePercent: 0, status: "none" };
};
