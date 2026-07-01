import type { MarketCandle } from "../types/market";
import { average } from "./math";

export const calculateAtr = (candles: MarketCandle[], length = 14) => {
  const slice = candles.slice(-length - 1);
  const ranges = slice.slice(1).map((candle, index) => {
    const previousClose = slice[index].close;
    return Math.max(candle.high - candle.low, Math.abs(candle.high - previousClose), Math.abs(candle.low - previousClose));
  });
  return average(ranges);
};

export const atrStatus = (atrPercent: number, maxAtrPercent: number, extremeAtrPercent: number) => {
  if (atrPercent >= extremeAtrPercent) return "extreme" as const;
  if (atrPercent >= maxAtrPercent) return "high" as const;
  if (atrPercent < 0.15) return "low" as const;
  return "normal" as const;
};
