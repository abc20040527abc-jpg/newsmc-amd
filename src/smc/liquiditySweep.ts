import type { MarketCandle } from "../types/market";
import type { SwingPoint } from "./swings";
import { lastSwing } from "./swings";

export const detectLiquiditySweep = (candles: MarketCandle[], swings: SwingPoint[]) => {
  const latest = candles[candles.length - 1];
  const swingHigh = lastSwing(swings, "high");
  const swingLow = lastSwing(swings, "low");
  const sellSideSweep = Boolean(swingLow && latest.low < swingLow.price && latest.close > swingLow.price);
  const buySideSweep = Boolean(swingHigh && latest.high > swingHigh.price && latest.close < swingHigh.price);
  return {
    exists: sellSideSweep || buySideSweep,
    type: sellSideSweep ? "sell_side_sweep" : buySideSweep ? "buy_side_sweep" : "none",
    sweptLevel: sellSideSweep ? swingLow?.price ?? 0 : buySideSweep ? swingHigh?.price ?? 0 : 0,
  };
};
