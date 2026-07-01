import type { MarketCandle } from "../types/market";

export const validateCandles = (candles: MarketCandle[], minCandles: number) => {
  const errors: string[] = [];
  if (candles.length === 0) errors.push("empty candles");
  if (candles.length < minCandles) errors.push(`not enough candles: ${candles.length}/${minCandles}`);
  for (let i = 0; i < candles.length; i += 1) {
    const candle = candles[i];
    if (i > 0 && candle.time < candles[i - 1].time) errors.push("timestamps not sorted");
    if (candle.high < candle.low) errors.push("high lower than low");
    if (candle.close > candle.high || candle.close < candle.low) errors.push("close outside high/low range");
    if (candle.volume < 0) errors.push("negative volume");
    if ([candle.open, candle.high, candle.low, candle.close].some((value) => !Number.isFinite(value) || value <= 0)) errors.push("invalid OHLC value");
    if (errors.length > 0) break;
  }
  return {
    valid: errors.length === 0,
    errors,
  };
};
