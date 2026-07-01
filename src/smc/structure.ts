import type { MarketCandle } from "../types/market";
import type { SwingPoint } from "./swings";
import { lastSwing } from "./swings";

export const detectStructure = (candles: MarketCandle[], swings: SwingPoint[]) => {
  const latest = candles[candles.length - 1];
  const previousHigh = lastSwing(swings, "high");
  const previousLow = lastSwing(swings, "low");
  const bullishBos = Boolean(previousHigh && latest.close > previousHigh.price);
  const bearishBos = Boolean(previousLow && latest.close < previousLow.price);
  const lastHighs = swings.filter((swing) => swing.type === "high").slice(-3);
  const lastLows = swings.filter((swing) => swing.type === "low").slice(-3);
  const wasBearish = lastHighs.length >= 2 && lastLows.length >= 2 && lastHighs[1].price < lastHighs[0].price && lastLows[1].price < lastLows[0].price;
  const wasBullish = lastHighs.length >= 2 && lastLows.length >= 2 && lastHighs[1].price > lastHighs[0].price && lastLows[1].price > lastLows[0].price;
  const bullishChoch = Boolean(wasBearish && previousHigh && latest.close > previousHigh.price);
  const bearishChoch = Boolean(wasBullish && previousLow && latest.close < previousLow.price);
  const direction = bullishBos || bullishChoch ? ("bullish" as const) : bearishBos || bearishChoch ? ("bearish" as const) : ("neutral" as const);
  return {
    bos: bullishBos || bearishBos,
    choch: bullishChoch || bearishChoch,
    direction,
    lastSwingHigh: previousHigh?.price ?? latest.high,
    lastSwingLow: previousLow?.price ?? latest.low,
  };
};
