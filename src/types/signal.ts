export type SignalDirection = "Long" | "Short";
export type SignalStatus = "等待確認" | "可觀察" | "高品質訊號";
export type RiskLevel = "低" | "中" | "高";

export interface SignalScoreBreakdown {
  ema200: number;
  structure: number;
  liquiditySweep: number;
  zoneRetest: number;
  volume: number;
  atr: number;
}

export interface TradeSignal {
  symbol: string;
  exchange: "BingX";
  direction: SignalDirection;
  score: number;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  rMultiple: number;
  trendStatus: string;
  volumeStatus: string;
  riskLevel: RiskLevel;
  status: SignalStatus;
  timeframe: string;
  setup: string;
  scoreBreakdown: SignalScoreBreakdown;
}
