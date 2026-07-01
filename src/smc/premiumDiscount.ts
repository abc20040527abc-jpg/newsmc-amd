import type { MarketCandle } from "../types/market";

type PremiumDiscountZone = "premium" | "discount" | "equilibrium";

export const detectPremiumDiscount = (candles: MarketCandle[]) => {
  const recent = candles.slice(-80);
  const rangeHigh = Math.max(...recent.map((candle) => candle.high));
  const rangeLow = Math.min(...recent.map((candle) => candle.low));
  const equilibrium = (rangeHigh + rangeLow) / 2;
  const price = candles[candles.length - 1].close;
  const zone: PremiumDiscountZone = price > equilibrium ? "premium" : price < equilibrium ? "discount" : "equilibrium";
  return {
    rangeHigh,
    rangeLow,
    equilibrium,
    zone,
    tradableForLong: zone === "discount",
    tradableForShort: zone === "premium",
  };
};
