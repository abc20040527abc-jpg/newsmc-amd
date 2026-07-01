import type { MarketCandle } from "../types/market";

export interface SwingPoint {
  index: number;
  price: number;
  time: number;
  type: "high" | "low";
}

export const detectSwings = (candles: MarketCandle[], lookback = 3) => {
  const swings: SwingPoint[] = [];
  for (let i = lookback; i < candles.length - lookback; i += 1) {
    const window = candles.slice(i - lookback, i + lookback + 1);
    const candle = candles[i];
    if (candle.high === Math.max(...window.map((item) => item.high))) {
      swings.push({ index: i, price: candle.high, time: candle.time, type: "high" });
    }
    if (candle.low === Math.min(...window.map((item) => item.low))) {
      swings.push({ index: i, price: candle.low, time: candle.time, type: "low" });
    }
  }
  return swings;
};

export const lastSwing = (swings: SwingPoint[], type: "high" | "low") => [...swings].reverse().find((swing) => swing.type === type);
