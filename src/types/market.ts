import type { RiskLevel, SignalDirection, SignalStatus } from "./signal";
import type { SymbolProfile } from "../engine/adaptiveParameters";
import type { ConfidenceResult } from "../engine/confidenceEngine";
import type { CorrelationResult } from "../engine/correlationEngine";
import type { MarketRegimeResult } from "../engine/marketRegime";
import type { StrategyHealthResult } from "../engine/strategyHealth";
import type { StrategyVersionInfo } from "../engine/strategyVersioning";
import type { RegimePerformanceMetric } from "../backtest/regimePerformance";
import type { AuditLogRecord } from "../journal/auditLog";
import type { DataValidationResult } from "../validation/dataValidation";
import type { KillSwitchResult } from "../risk/killSwitch";
import type { LiquidityFilterResult } from "../risk/liquidityFilter";
import type { NewsEventRiskResult } from "../risk/newsEventRisk";
import type { PaperTradingGateResult } from "../paper/paperTrading";
import type { PositionSizingResult } from "../risk/positionSizing";
import type { SessionFilterResult } from "../risk/sessionFilter";
import type { RiskEngineResult } from "../risk/riskEngine";

export interface MarketCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type Decision = "TRADABLE" | "WATCHLIST" | "WAIT" | "NO_TRADE" | "IGNORE";
export type Quality = "A+" | "A" | "B" | "C" | "Ignore";

export interface ScoreCondition {
  key: string;
  label: string;
  points: number;
  maxPoints: number;
  passed: boolean;
  detail: string;
}

export interface PremiumDiscountResult {
  rangeHigh: number;
  rangeLow: number;
  equilibrium: number;
  zone: "premium" | "discount" | "equilibrium";
  tradableForLong: boolean;
  tradableForShort: boolean;
}

export interface AdaptiveParameterResult {
  profile: SymbolProfile;
  atrMultiplier: number;
  volumeMultiplier: number;
  scoreOffset: number;
  maxRiskPercent: number;
}

export interface AiAnalysisResult {
  marketSummary: string;
  trendAnalysis: string;
  sentimentAnalysis: string;
  positionSuggestion: string;
  riskAnalysis: string;
  whyEnter: string;
  whyNotEnter: string;
  stopLossReason: string;
  takeProfitReason: string;
}

export interface EngineSignal {
  symbol: string;
  timestamp: string;
  price: number;
  bias: Record<"1D" | "4H" | "1H" | "15M", "bullish" | "bearish" | "neutral">;
  ema200: {
    "4H": { value: number; pricePosition: "above" | "below"; slope: "rising" | "falling" | "flat" };
    "1H": { value: number; pricePosition: "above" | "below"; slope: "rising" | "falling" | "flat" };
    "15M": { value: number; pricePosition: "above" | "below"; slope: "rising" | "falling" | "flat" };
  };
  structure: {
    bos: boolean;
    choch: boolean;
    direction: "bullish" | "bearish" | "neutral";
    lastSwingHigh: number;
    lastSwingLow: number;
  };
  liquidity: {
    sweep: boolean;
    type: string;
    sweptLevel: number;
    acceptable: boolean;
  };
  orderBlock: {
    exists: boolean;
    type: string;
    rangeLow: number;
    rangeHigh: number;
    status: string;
    distancePercent: number;
  };
  fvg: {
    exists: boolean;
    type: string;
    rangeLow: number;
    rangeHigh: number;
    status: string;
    gapSize: number;
    distancePercent: number;
  };
  volume: {
    current: number;
    average: number;
    ratio: number;
    status: "strong" | "acceptable" | "weak";
  };
  atr: {
    value: number;
    percent: number;
    status: "low" | "normal" | "high" | "extreme";
  };
  marketRegime: MarketRegimeResult;
  adaptive: AdaptiveParameterResult;
  premiumDiscount: PremiumDiscountResult;
  risk: RiskEngineResult;
  newsEventRisk: NewsEventRiskResult;
  liquidityFilter: LiquidityFilterResult;
  sessionFilter: SessionFilterResult;
  confidence: ConfidenceResult;
  correlation: CorrelationResult;
  positionSizing: PositionSizingResult;
  strategyHealth: StrategyHealthResult;
  dataValidation: DataValidationResult;
  killSwitch: KillSwitchResult;
  version: StrategyVersionInfo;
  paperTrading: PaperTradingGateResult;
  regimePerformance: RegimePerformanceMetric[];
  auditLog: AuditLogRecord;
  ai: AiAnalysisResult;
  amd: {
    phase: "Accumulation" | "Manipulation" | "Distribution" | "Neutral";
    directionBias: "Bullish" | "Bearish" | "Neutral";
    rangeHigh: number;
    rangeLow: number;
    sweepDetected: boolean;
    sweptSide: "buy_side" | "sell_side" | "none";
    confirmation: string;
    status: "valid" | "developing" | "unclear";
    score: number;
    deduction: number;
    reasons: string[];
    htfConflict: boolean;
  };
  trade: {
    direction: "LONG" | "SHORT" | "WAIT";
    entry: number;
    stopLoss: number;
    tp1: number;
    tp2: number;
    rr: number;
  };
  score: {
    base: number;
    bonus: number;
    deduction: number;
    final: number;
    quality: Quality;
    breakdown: ScoreCondition[];
  };
  decision: Decision;
  mandatoryFilters: ScoreCondition[];
  reasons: string[];
  rejectionReasons: string[];
}

export interface LiveAnalysisResult {
  symbol: string;
  exchange: "BingX";
  direction: SignalDirection;
  score: number;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  tp2: number;
  rMultiple: number;
  trendStatus: string;
  volumeStatus: string;
  riskLevel: RiskLevel;
  status: SignalStatus;
  source: "BingX public API" | "Mock fallback";
  updatedAt: string;
  dataTime: string;
  timeframe: string;
  lastPrice: number;
  ema200: number;
  atr: number;
  atrPercent: number;
  previousHigh: number;
  previousLow: number;
  averageVolume: number;
  latestVolume: number;
  riskDistance: number;
  structureStatus: string;
  liquidityStatus: string;
  zoneStatus: string;
  decision: Decision;
  quality: Quality;
  rr: number;
  engine: EngineSignal;
  scoreBreakdown: ScoreCondition[];
  notes: string[];
}
