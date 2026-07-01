import { strategyConfig } from "../config/strategyConfig";
import { v2Config } from "../config/v2Config";
import { calculateAtr, atrStatus } from "../indicators/atr";
import { calculateEma, emaSlope } from "../indicators/ema";
import { percentDistance, roundPrice } from "../indicators/math";
import { analyzeVolume } from "../indicators/volume";
import { buildAiAnalysis } from "../ai/aiAnalysis";
import { defaultRegimePerformance } from "../backtest/regimePerformance";
import { buildAuditLogRecord } from "../journal/auditLog";
import { evaluateKillSwitch } from "../risk/killSwitch";
import { evaluateLiquidityFilter } from "../risk/liquidityFilter";
import { evaluateNewsEventRisk } from "../risk/newsEventRisk";
import { evaluatePaperTradingGate } from "../paper/paperTrading";
import { calculatePositionSizing } from "../risk/positionSizing";
import { evaluateRisk } from "../risk/riskEngine";
import { detectSessionFilter } from "../risk/sessionFilter";
import { classifyAmdPhase } from "../smc/amd";
import { detectFvg } from "../smc/fvg";
import { detectLiquiditySweep } from "../smc/liquiditySweep";
import { detectOrderBlock } from "../smc/orderBlock";
import { detectPremiumDiscount } from "../smc/premiumDiscount";
import { detectStructure } from "../smc/structure";
import { detectSwings } from "../smc/swings";
import type { EngineSignal, MarketCandle, Quality, ScoreCondition } from "../types/market";
import { getAdaptiveParameters } from "./adaptiveParameters";
import { detectMarketRegime } from "./marketRegime";
import { evaluateConfidence } from "./confidenceEngine";
import { evaluateCorrelationRisk } from "./correlationEngine";
import { evaluateStrategyHealth } from "./strategyHealth";
import { getStrategyVersionInfo } from "./strategyVersioning";
import { validateCandles } from "./validator";
import { validateMarketDataQuality } from "../validation/dataValidation";

type TimeframeMap = Record<"1D" | "4H" | "1H" | "15M", MarketCandle[]>;

const latestClose = (candles: MarketCandle[]) => candles[candles.length - 1].close;

const timeframeBias = (candles: MarketCandle[]) => {
  const closes = candles.map((candle) => candle.close);
  const period = Math.min(strategyConfig.emaPeriod, closes.length);
  const ema = calculateEma(closes, period);
  const slope = emaSlope(closes, period);
  const price = latestClose(candles);
  if (price > ema && slope !== "falling") return "bullish" as const;
  if (price < ema && slope !== "rising") return "bearish" as const;
  return "neutral" as const;
};

const qualityFromScore = (score: number): Quality => {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  return "Ignore";
};

const scoreItem = (key: string, label: string, maxPoints: number, points: number, detail: string): ScoreCondition => ({
  key,
  label,
  maxPoints,
  points,
  passed: points > 0,
  detail,
});

export const analyzeMarket = (symbol: string, timeframes: TimeframeMap): EngineSignal => {
  const now = new Date().toISOString();
  const validationErrors = Object.entries(timeframes).flatMap(([timeframe, candles]) => {
    const result = validateCandles(candles, Math.min(strategyConfig.minCandlesPreferred, 50));
    return result.valid ? [] : result.errors.map((error) => `${timeframe}: ${error}`);
  });

  const candles15m = timeframes["15M"];
  const latest = candles15m[candles15m.length - 1];
  const price = latest.close;

  if (validationErrors.length > 0) {
    return emptySignal(symbol, price, now, validationErrors);
  }

  const bias = {
    "1D": timeframeBias(timeframes["1D"]),
    "4H": timeframeBias(timeframes["4H"]),
    "1H": timeframeBias(timeframes["1H"]),
    "15M": timeframeBias(timeframes["15M"]),
  };

  const ema4h = buildEmaState(timeframes["4H"]);
  const ema1h = buildEmaState(timeframes["1H"]);
  const ema15m = buildEmaState(timeframes["15M"]);
  const swings = detectSwings(candles15m, strategyConfig.swingLookback);
  const structure = detectStructure(candles15m, swings);
  const liquidity = detectLiquiditySweep(candles15m, swings);
  const amd4h = classifyAmdPhase(timeframes["4H"]);
  const amd1h = classifyAmdPhase(timeframes["1H"]);
  const amd15m = classifyAmdPhase(timeframes["15M"]);
  const amdConflict = amd4h.phase !== "Neutral" && amd1h.phase !== "Neutral" && amd4h.directionBias !== "Neutral" && amd1h.directionBias !== "Neutral" && amd4h.directionBias !== amd1h.directionBias;
  const amd = {
    ...amd4h,
    score: Math.max(amd4h.score, amd1h.score, amd15m.score),
    deduction: amd4h.deduction + (amdConflict ? 10 : 0),
    htfConflict: amdConflict,
    confirmation: amd15m.confirmation !== "unclear AMD structure" ? amd15m.confirmation : amd1h.confirmation,
    reasons: [`4H ${amd4h.phase}`, `1H ${amd1h.phase}`, `15M ${amd15m.phase}`, ...amd15m.reasons],
  };

  const htfBullish = bias["4H"] === "bullish" && bias["1D"] !== "bearish";
  const htfBearish = bias["4H"] === "bearish" && bias["1D"] !== "bullish";
  const direction = htfBullish ? "LONG" : htfBearish ? "SHORT" : "WAIT";
  const ob = detectOrderBlock(candles15m, direction === "LONG" ? "bullish" : direction === "SHORT" ? "bearish" : "neutral", price, strategyConfig.obMaxDistancePercent);
  const fvg = detectFvg(candles15m, price, strategyConfig.fvgMinSizePercent);
  const volume = analyzeVolume(candles15m, strategyConfig.volumeAvgPeriod);
  const atrValue = calculateAtr(candles15m, strategyConfig.atrPeriod);
  const atrPercent = (atrValue / price) * 100;
  const atrState = atrStatus(atrPercent, strategyConfig.maxAtrPercent, strategyConfig.extremeAtrPercent);
  const marketRegime = detectMarketRegime(timeframes["4H"], atrPercent);
  const adaptive = getAdaptiveParameters(symbol);
  const premiumDiscount = detectPremiumDiscount(candles15m);
  const dataValidation = validateMarketDataQuality(timeframes, new Date(now));
  const newsEventRisk = evaluateNewsEventRisk([], new Date(now));
  const liquidityFilter = evaluateLiquidityFilter({
    volumeRatio: volume.ratio,
    spreadPercent: v2Config.transactionCost.defaultSpread * 100,
    slippagePercent: v2Config.transactionCost.defaultSlippage * 100,
  });
  const sessionFilter = detectSessionFilter(new Date(now));
  const riskEngine = evaluateRisk({
    atrPercent,
    volumeRatio: volume.ratio,
    spreadPercent: v2Config.transactionCost.defaultSpread * 100,
    slippagePercent: v2Config.transactionCost.defaultSlippage * 100,
    exchangeHealthy: dataValidation.status !== "blocked" && liquidityFilter.status !== "blocked",
    highImpactNews: newsEventRisk.blocked,
    economicEventRisk: newsEventRisk.blocked,
    marketRegime,
  });
  const swingHigh = structure.lastSwingHigh;
  const swingLow = structure.lastSwingLow;
  const stopLoss = direction === "LONG" ? swingLow - atrValue * 0.5 : direction === "SHORT" ? swingHigh + atrValue * 0.5 : price;
  const risk = Math.abs(price - stopLoss);
  const tp1 = direction === "LONG" ? price + risk * 1.5 : direction === "SHORT" ? price - risk * 1.5 : price;
  const tp2 = direction === "LONG" ? price + risk * 2 : direction === "SHORT" ? price - risk * 2 : price;
  const rr = risk > 0 ? Math.abs(tp1 - price) / risk : 0;
  const liquidityAcceptable = liquidity.exists || ob.exists || fvg.exists || amd.phase === "Manipulation";
  const mandatoryFilters = [
    scoreItem("direction_bias", "高週期 Bias 未暫停", 1, direction !== "WAIT" ? 1 : 0, `1D ${bias["1D"]} / 4H ${bias["4H"]}`),
    scoreItem("rr", "RR >= 1.5", 1, rr >= strategyConfig.minRiskReward ? 1 : 0, `RR ${rr.toFixed(2)}`),
  ];
  const mandatoryPass = mandatoryFilters.every((item) => item.passed);
  const htfAligned = bias["4H"] === bias["1H"] && bias["1H"] === bias["15M"] && bias["4H"] !== "neutral";
  const emaAligned = direction === "LONG" ? price > ema15m.value : direction === "SHORT" ? price < ema15m.value : false;
  const priceDistanceFromEma = percentDistance(price, ema15m.value);
  const breakdown = [
    scoreItem("trend", "趨勢 / EMA200", strategyConfig.scoreWeights.trend, emaAligned ? strategyConfig.scoreWeights.trend : 0, `15M 距離 EMA ${priceDistanceFromEma.toFixed(2)}%`),
    scoreItem("structure", "BOS / CHOCH 結構", strategyConfig.scoreWeights.structure, structure.bos || structure.choch ? strategyConfig.scoreWeights.structure : 0, `BOS ${structure.bos} / CHOCH ${structure.choch}`),
    scoreItem("sweep", "流動性掃單", strategyConfig.scoreWeights.liquiditySweep, liquidity.exists ? strategyConfig.scoreWeights.liquiditySweep : 0, liquidity.type),
    scoreItem("ob", "Order Block", strategyConfig.scoreWeights.orderBlock, ob.exists ? strategyConfig.scoreWeights.orderBlock : 0, `${ob.type} ${ob.status}`),
    scoreItem("fvg", "Fair Value Gap", strategyConfig.scoreWeights.fairValueGap, fvg.exists ? strategyConfig.scoreWeights.fairValueGap : 0, `${fvg.type} ${fvg.status}`),
    scoreItem("volume", "成交量確認", strategyConfig.scoreWeights.volume, volume.status === "strong" ? strategyConfig.scoreWeights.volume : volume.status === "acceptable" ? 6 : 0, `量比 ${volume.ratio.toFixed(2)}`),
    scoreItem("atr_quality", "ATR 波動品質", strategyConfig.scoreWeights.atr, atrState === "normal" ? strategyConfig.scoreWeights.atr : atrState === "low" ? 2 : 0, atrState),
    scoreItem("amd", "AMD 階段確認", strategyConfig.scoreWeights.amd, amd.score, `${amd.phase} / ${amd.confirmation}`),
    scoreItem("premium_discount", "Premium / Discount", 5, direction === "LONG" && premiumDiscount.tradableForLong ? 5 : direction === "SHORT" && premiumDiscount.tradableForShort ? 5 : 0, premiumDiscount.zone),
  ];
  const base = breakdown.reduce((sum, item) => sum + item.points, 0);
  const amdBonus =
    (amd.phase === "Manipulation" && liquidity.exists && structure.choch ? 10 : 0) +
    (amd.phase === "Manipulation" && structure.bos && ob.exists ? 10 : 0) +
    (amd.phase === "Manipulation" && fvg.exists && volume.status === "strong" ? 10 : 0);
  const bonus = Math.min(
    35,
      (emaAligned && (structure.bos || structure.choch) && liquidity.exists ? 10 : 0) +
      (emaAligned && structure.bos && ob.exists && volume.status !== "weak" ? 15 : 0) +
      (liquidity.exists && structure.choch && fvg.exists ? 10 : 0) +
      amdBonus,
  );
  const amdDeduction = amd.deduction + (amd.phase === "Distribution" && priceDistanceFromEma > strategyConfig.maxPriceDistanceFromEmaPercent ? 10 : 0);
  const deduction = Math.min(
    60,
    (priceDistanceFromEma > strategyConfig.maxPriceDistanceFromEmaPercent ? 5 : 0) +
      (atrState === "high" ? 10 : 0) +
      (volume.status === "weak" ? 8 : 0) +
      (!liquidityAcceptable ? 10 : 0) +
      amdDeduction,
  );
  const finalScore = Math.max(0, Math.min(100, base + bonus - deduction));
  const quality = qualityFromScore(finalScore);
  const confidence = evaluateConfidence({
    sampleSize: adaptive.profile === "BTC" || adaptive.profile === "ETH" ? 180 : 72,
    winRate: adaptive.profile === "MEME" ? 39 : 48,
    profitFactor: marketRegime.regime === "High Volatility" ? 1.05 : 1.32,
    expectancy: marketRegime.regime === "High Volatility" ? -0.02 : 0.12,
    recentPerformanceScore: finalScore,
    marketRegime,
  });
  const correlation = evaluateCorrelationRisk(symbol, 1);
  const positionSizing = calculatePositionSizing("standard", finalScore, riskEngine, confidence, marketRegime, correlation, adaptive.maxRiskPercent);
  const strategyHealth = evaluateStrategyHealth({
    profitFactor30d: 1.28,
    winRateLast100: 47,
    expectancyLast100: 0.08,
    drawdownPercent: 6.4,
    consecutiveLosses: 1,
  });
  const killSwitch = evaluateKillSwitch({
    risk: riskEngine,
    dataValidation,
    newsEventRisk,
    strategyTradingAllowed: strategyHealth.tradingAllowed,
    apiErrorRatePercent: dataValidation.status === "blocked" ? 100 : 0,
    exchangeLatencyMs: 240,
    drawdownPercent: strategyHealth.metrics.drawdownPercent,
  });
  const version = getStrategyVersionInfo("live_analysis");
  const paperTrading = evaluatePaperTradingGate({
    daysRunning: 0,
    profitFactor: 0,
    maxDrawdownPercent: 0,
    expectancy: 0,
    tradeCount: 0,
    executionErrors: 0,
    riskBlocksVerified: false,
  });
  const regimePerformance = defaultRegimePerformance();
  const rejectionReasons = [
    ...mandatoryFilters.filter((item) => !item.passed).map((item) => item.detail),
    ...(!riskEngine.allowTrade ? riskEngine.reasons : []),
    ...(!confidence.allowTrade ? confidence.reasons : []),
    ...(liquidityFilter.status === "blocked" ? liquidityFilter.reasons : []),
    ...(newsEventRisk.blocked ? newsEventRisk.reasons : []),
    ...(killSwitch.active ? killSwitch.triggers : []),
  ];
  const stableGatesPass = riskEngine.allowTrade && confidence.allowTrade && liquidityFilter.status !== "blocked" && !newsEventRisk.blocked && !killSwitch.active;
  const decision = !mandatoryPass || !stableGatesPass ? "NO_TRADE" : finalScore >= strategyConfig.minTradableScore ? "TRADABLE" : finalScore >= strategyConfig.minWatchlistScore ? "WATCHLIST" : finalScore >= strategyConfig.minObservationScore ? "WAIT" : "IGNORE";
  const reasons = [
    htfAligned ? "4H / 1H / 15M 方向一致" : `多週期方向混合：4H ${bias["4H"]}, 1H ${bias["1H"]}, 15M ${bias["15M"]}`,
    structure.bos ? "BOS 已由收盤價確認" : structure.choch ? "偵測到 CHOCH" : "等待 BOS / CHOCH",
    liquidity.exists ? `流動性掃單：${liquidity.type}` : "等待流動性掃單",
    `AMD: ${amd.phase} / ${amd.confirmation}`,
    ob.exists ? "價格附近有有效 Order Block" : "附近沒有有效 Order Block",
    fvg.exists ? "偵測到有效 FVG" : "沒有有效 FVG",
    `RR ${rr.toFixed(2)}`,
  ];

  const signal: EngineSignal = {
    symbol,
    timestamp: now,
    price,
    bias,
    ema200: { "4H": ema4h, "1H": ema1h, "15M": ema15m },
    structure,
    liquidity: { sweep: liquidity.exists, type: liquidity.type, sweptLevel: liquidity.sweptLevel, acceptable: liquidityAcceptable },
    orderBlock: ob,
    fvg,
    volume,
    atr: { value: atrValue, percent: atrPercent, status: atrState },
    marketRegime,
    adaptive,
    premiumDiscount,
    risk: riskEngine,
    newsEventRisk,
    liquidityFilter,
    sessionFilter,
    confidence,
    correlation,
    positionSizing,
    strategyHealth,
    dataValidation,
    killSwitch,
    version,
    paperTrading,
    regimePerformance,
    auditLog: {
      id: "",
      type: "signal",
      timestamp: now,
      strategyVersion: version.strategyVersion,
      configVersion: version.configVersion,
      symbol,
      timeframe: "1D/4H/1H/15M",
      direction,
      marketRegime: marketRegime.regime,
      signalScore: finalScore,
      riskScore: riskEngine.riskScore,
      confidenceScore: confidence.score,
      scoreBreakdown: [],
      riskReasons: [],
      entryReason: [],
      rejectionReason: [],
      entryPrice: roundPrice(price),
      stopLoss: roundPrice(stopLoss),
      takeProfit: roundPrice(tp1),
      exitPrice: null,
      exitReason: null,
      pnl: null,
      fee: null,
      slippage: liquidityFilter.slippagePercent,
      funding: null,
    },
    ai: {
      marketSummary: "",
      trendAnalysis: "",
      sentimentAnalysis: "",
      positionSuggestion: "",
      riskAnalysis: "",
      whyEnter: "",
      whyNotEnter: "",
      stopLossReason: "",
      takeProfitReason: "",
    },
    amd,
    trade: { direction, entry: roundPrice(price), stopLoss: roundPrice(stopLoss), tp1: roundPrice(tp1), tp2: roundPrice(tp2), rr },
    score: { base, bonus, deduction, final: finalScore, quality, breakdown },
    decision,
    mandatoryFilters,
    reasons,
    rejectionReasons,
  };

  signal.ai = buildAiAnalysis(signal, riskEngine);
  signal.auditLog = buildAuditLogRecord(signal);
  return signal;
};

const buildEmaState = (candles: MarketCandle[]) => {
  const closes = candles.map((candle) => candle.close);
  const period = Math.min(strategyConfig.emaPeriod, closes.length);
  const value = calculateEma(closes, period);
  const price = latestClose(candles);
  return {
    value,
    pricePosition: price >= value ? ("above" as const) : ("below" as const),
    slope: emaSlope(closes, period),
  };
};

const emptySignal = (symbol: string, price: number, timestamp: string, errors: string[]): EngineSignal => ({
  symbol,
  timestamp,
  price,
  bias: { "1D": "neutral", "4H": "neutral", "1H": "neutral", "15M": "neutral" },
  ema200: {
    "4H": { value: 0, pricePosition: "below", slope: "flat" },
    "1H": { value: 0, pricePosition: "below", slope: "flat" },
    "15M": { value: 0, pricePosition: "below", slope: "flat" },
  },
  structure: { bos: false, choch: false, direction: "neutral", lastSwingHigh: 0, lastSwingLow: 0 },
  liquidity: { sweep: false, type: "none", sweptLevel: 0, acceptable: false },
  orderBlock: { exists: false, type: "none", rangeLow: 0, rangeHigh: 0, status: "none", distancePercent: 0 },
  fvg: { exists: false, type: "none", rangeLow: 0, rangeHigh: 0, status: "none", gapSize: 0, distancePercent: 0 },
  volume: { current: 0, average: 0, ratio: 0, status: "weak" },
  atr: { value: 0, percent: 0, status: "extreme" },
  marketRegime: {
    regime: "High Volatility",
    trendDirection: "neutral",
    atrPercent: 0,
    rangePercent: 0,
    scoreAdjustment: -10,
    riskAdjustment: 20,
    reason: "Invalid or insufficient market data",
  },
  adaptive: { profile: "ALT", atrMultiplier: 1.35, volumeMultiplier: 1.2, scoreOffset: 5, maxRiskPercent: 0.6 },
  premiumDiscount: { rangeHigh: 0, rangeLow: 0, equilibrium: 0, zone: "equilibrium", tradableForLong: false, tradableForShort: false },
  risk: { riskScore: 100, allowTrade: false, level: "Blocked", reasons: ["Invalid or insufficient market data"] },
  newsEventRisk: { blocked: false, status: "clear", activeEvent: null, minutesToEvent: null, cooldownMinutesRemaining: 0, reasons: ["No high-impact event block detected"] },
  liquidityFilter: { status: "blocked", orderBookDepthUsd: 0, spreadPercent: 0, slippagePercent: 0, reasons: ["Liquidity cannot be verified"] },
  sessionFilter: { session: "Off Hours", riskAdjustment: 10, scoreThresholdAdjustment: 10, tradingAllowed: true, reason: "Fallback session state" },
  confidence: { score: 0, level: "low", allowTrade: false, recommendedAction: "block", reasons: ["Confidence cannot be verified"] },
  correlation: { group: "unknown", correlationRisk: "low", maxGroupExposurePercent: 0, action: "allow", reason: "Correlation cannot be verified" },
  positionSizing: { mode: "standard", baseRiskPercent: 0.5, adjustedRiskPercent: 0, maxAllowedRiskPercent: 0, action: "block", reasons: ["Position size blocked"] },
  strategyHealth: {
    status: "stopped",
    tradingAllowed: false,
    metrics: { profitFactor30d: 0, winRateLast100: 0, expectancyLast100: 0, drawdownPercent: 0, consecutiveLosses: 0 },
    reasons: ["Strategy health cannot be verified"],
  },
  dataValidation: { valid: false, status: "blocked", issues: errors, checkedAt: timestamp },
  killSwitch: { active: true, requiresManualReset: true, triggers: ["Invalid or insufficient market data"] },
  version: { strategyVersion: "stable-v1.0.0", configVersion: "risk-v1.0.0", engineMode: "live_analysis", autoTradingEnabled: false },
  paperTrading: {
    passed: false,
    status: "not_started",
    metrics: { daysRunning: 0, profitFactor: 0, maxDrawdownPercent: 0, expectancy: 0, tradeCount: 0, executionErrors: 0, riskBlocksVerified: false },
    requirements: ["Paper Trading must run at least 30 days"],
  },
  regimePerformance: [],
  auditLog: {
    id: `${symbol}-${timestamp}`,
    type: "data_issue",
    timestamp,
    strategyVersion: "stable-v1.0.0",
    configVersion: "risk-v1.0.0",
    symbol,
    timeframe: "1D/4H/1H/15M",
    direction: "WAIT",
    marketRegime: "Unknown",
    signalScore: 0,
    riskScore: 100,
    confidenceScore: 0,
    scoreBreakdown: [],
    riskReasons: ["Invalid or insufficient market data"],
    entryReason: [],
    rejectionReason: errors,
    entryPrice: price,
    stopLoss: price,
    takeProfit: price,
    exitPrice: null,
    exitReason: null,
    pnl: null,
    fee: null,
    slippage: null,
    funding: null,
  },
  ai: {
    marketSummary: "資料不足，無法產生有效市場摘要。",
    trendAnalysis: "資料不足，等待更多 K 線。",
    sentimentAnalysis: "本地版本尚未串接新聞與情緒資料。",
    positionSuggestion: "不建議進場。",
    riskAnalysis: "風控引擎封鎖此訊號。",
    whyEnter: "目前沒有足夠條件進場。",
    whyNotEnter: "資料不足或結構未確認。",
    stopLossReason: "無有效止損結構。",
    takeProfitReason: "無有效止盈結構。",
  },
  amd: {
    phase: "Neutral",
    directionBias: "Neutral",
    rangeHigh: 0,
    rangeLow: 0,
    sweepDetected: false,
    sweptSide: "none",
    confirmation: "invalid data",
    status: "unclear",
    score: 0,
    deduction: 5,
    reasons: [],
    htfConflict: false,
  },
  trade: { direction: "WAIT", entry: price, stopLoss: price, tp1: price, tp2: price, rr: 0 },
  score: { base: 0, bonus: 0, deduction: 0, final: 0, quality: "Ignore", breakdown: [] },
  decision: "IGNORE",
  mandatoryFilters: [],
  reasons: [],
  rejectionReasons: errors,
});
