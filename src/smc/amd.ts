import type { MarketCandle } from "../types/market";
import { average } from "../indicators/math";
import { analyzeVolume } from "../indicators/volume";
import { detectStructure } from "./structure";
import { detectLiquiditySweep } from "./liquiditySweep";
import { detectSwings } from "./swings";

export type AmdPhase = "Accumulation" | "Manipulation" | "Distribution" | "Neutral";
export type AmdBias = "Bullish" | "Bearish" | "Neutral";

export interface AmdResult {
  phase: AmdPhase;
  directionBias: AmdBias;
  rangeHigh: number;
  rangeLow: number;
  sweepDetected: boolean;
  sweptSide: "buy_side" | "sell_side" | "none";
  confirmation: string;
  status: "valid" | "developing" | "unclear";
  score: number;
  deduction: number;
  reasons: string[];
}

const rangeStats = (candles: MarketCandle[], lookback = 40) => {
  const range = candles.slice(-lookback);
  const highs = range.map((candle) => candle.high);
  const lows = range.map((candle) => candle.low);
  const closes = range.map((candle) => candle.close);
  const rangeHigh = Math.max(...highs);
  const rangeLow = Math.min(...lows);
  const mid = average(closes);
  const widthPercent = mid > 0 ? ((rangeHigh - rangeLow) / mid) * 100 : 0;
  return { range, rangeHigh, rangeLow, mid, widthPercent };
};

export const detectAccumulation = (candles: MarketCandle[]) => {
  const { range, rangeHigh, rangeLow, widthPercent } = rangeStats(candles);
  const bodySizes = range.map((candle) => Math.abs(candle.close - candle.open));
  const avgBody = average(bodySizes);
  const avgRange = average(range.map((candle) => candle.high - candle.low));
  const volume = analyzeVolume(candles, 20);
  const compressed = widthPercent <= 3.2 && avgBody <= avgRange * 0.55;
  const stableVolume = volume.ratio >= 0.75 && volume.ratio <= 1.45;
  const latest = candles[candles.length - 1];
  const insideRange = latest.close < rangeHigh && latest.close > rangeLow;
  return {
    detected: compressed && stableVolume && insideRange,
    rangeHigh,
    rangeLow,
    reasons: [
      `range width ${widthPercent.toFixed(2)}%`,
      stableVolume ? "stable volume" : "unstable volume",
      insideRange ? "price inside range" : "price outside range",
    ],
  };
};

export const detectManipulation = (candles: MarketCandle[]) => {
  const { rangeHigh, rangeLow } = rangeStats(candles.slice(0, -1));
  const latest = candles[candles.length - 1];
  const volume = analyzeVolume(candles, 20);
  const sellSide = latest.low < rangeLow && latest.close > rangeLow;
  const buySide = latest.high > rangeHigh && latest.close < rangeHigh;
  const wickRejection = sellSide || buySide;
  const volumeSpike = volume.ratio >= 1.25;
  return {
    detected: wickRejection,
    rangeHigh,
    rangeLow,
    sweptSide: sellSide ? ("sell_side" as const) : buySide ? ("buy_side" as const) : ("none" as const),
    volumeSpike,
    reasons: [
      sellSide ? "sell-side sweep" : buySide ? "buy-side sweep" : "no sweep",
      volumeSpike ? `volume spike ${volume.ratio.toFixed(2)}x` : `volume ${volume.ratio.toFixed(2)}x`,
    ],
  };
};

export const detectDistribution = (candles: MarketCandle[]) => {
  const swings = detectSwings(candles, 3);
  const structure = detectStructure(candles, swings);
  const volume = analyzeVolume(candles, 20);
  const latest = candles[candles.length - 1];
  const previous = candles[candles.length - 2];
  const displacement = Math.abs(latest.close - latest.open) > Math.abs(previous.close - previous.open) * 1.4;
  const confirmed = (structure.bos || structure.choch) && displacement && volume.status !== "weak";
  return {
    detected: confirmed,
    direction: structure.direction,
    confirmation: structure.bos ? "BOS" : structure.choch ? "CHOCH" : "none",
    reasons: [
      structure.bos ? "BOS confirmed" : structure.choch ? "CHOCH confirmed" : "no structure confirmation",
      displacement ? "displacement candle" : "no displacement",
      `volume ${volume.ratio.toFixed(2)}x`,
    ],
  };
};

export const classifyAmdPhase = (candles: MarketCandle[]): AmdResult => {
  const accumulation = detectAccumulation(candles);
  const manipulation = detectManipulation(candles);
  const distribution = detectDistribution(candles);
  const swings = detectSwings(candles, 3);
  const structure = detectStructure(candles, swings);
  const sweep = detectLiquiditySweep(candles, swings);

  if (distribution.detected) {
    return {
      phase: "Distribution",
      directionBias: distribution.direction === "bullish" ? "Bullish" : distribution.direction === "bearish" ? "Bearish" : "Neutral",
      rangeHigh: accumulation.rangeHigh,
      rangeLow: accumulation.rangeLow,
      sweepDetected: sweep.exists,
      sweptSide: sweep.type === "sell_side_sweep" ? "sell_side" : sweep.type === "buy_side_sweep" ? "buy_side" : "none",
      confirmation: distribution.confirmation,
      status: "valid",
      score: 15,
      deduction: 0,
      reasons: distribution.reasons,
    };
  }

  if (manipulation.detected) {
    const hasConfirmation = structure.bos || structure.choch;
    return {
      phase: "Manipulation",
      directionBias: manipulation.sweptSide === "sell_side" ? "Bullish" : manipulation.sweptSide === "buy_side" ? "Bearish" : "Neutral",
      rangeHigh: manipulation.rangeHigh,
      rangeLow: manipulation.rangeLow,
      sweepDetected: true,
      sweptSide: manipulation.sweptSide,
      confirmation: hasConfirmation ? (structure.choch ? "CHOCH" : "BOS") : "waiting for BOS/CHOCH",
      status: hasConfirmation ? "valid" : "developing",
      score: hasConfirmation ? 15 : 10,
      deduction: manipulation.volumeSpike ? 0 : 5,
      reasons: manipulation.reasons,
    };
  }

  if (accumulation.detected) {
    return {
      phase: "Accumulation",
      directionBias: "Neutral",
      rangeHigh: accumulation.rangeHigh,
      rangeLow: accumulation.rangeLow,
      sweepDetected: false,
      sweptSide: "none",
      confirmation: "waiting for manipulation",
      status: "developing",
      score: 5,
      deduction: 0,
      reasons: accumulation.reasons,
    };
  }

  return {
    phase: "Neutral",
    directionBias: "Neutral",
    rangeHigh: accumulation.rangeHigh,
    rangeLow: accumulation.rangeLow,
    sweepDetected: false,
    sweptSide: "none",
    confirmation: "unclear AMD structure",
    status: "unclear",
    score: 0,
    deduction: 5,
    reasons: ["no clear accumulation range"],
  };
};

export const scoreAmdPhase = (amd: AmdResult) => ({ points: amd.score, deduction: amd.deduction });
