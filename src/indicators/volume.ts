import type { MarketCandle } from "../types/market";
import { average } from "./math";

export const analyzeVolume = (candles: MarketCandle[], period = 20) => {
  const latest = candles[candles.length - 1];
  const previous = candles.slice(-period - 1, -1);
  const avg = average(previous.map((candle) => candle.volume));
  const ratio = avg > 0 ? latest.volume / avg : 0;
  const status = ratio >= 1.5 ? ("strong" as const) : ratio >= 1 ? ("acceptable" as const) : ("weak" as const);
  return {
    current: latest.volume,
    average: avg,
    ratio,
    status,
  };
};
