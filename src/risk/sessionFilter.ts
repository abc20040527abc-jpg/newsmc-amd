export type TradingSession = "Asia" | "London" | "New York" | "Off Hours";

export interface SessionFilterResult {
  session: TradingSession;
  riskAdjustment: number;
  scoreThresholdAdjustment: number;
  tradingAllowed: boolean;
  reason: string;
}

export const detectSessionFilter = (now = new Date()): SessionFilterResult => {
  const utcHour = now.getUTCHours();

  if (utcHour >= 0 && utcHour < 7) {
    return { session: "Asia", riskAdjustment: 5, scoreThresholdAdjustment: 5, tradingAllowed: true, reason: "Asia session, liquidity can be thinner outside BTC/ETH" };
  }
  if (utcHour >= 7 && utcHour < 13) {
    return { session: "London", riskAdjustment: 0, scoreThresholdAdjustment: 0, tradingAllowed: true, reason: "London session liquidity is usually acceptable" };
  }
  if (utcHour >= 13 && utcHour < 21) {
    return { session: "New York", riskAdjustment: 0, scoreThresholdAdjustment: 0, tradingAllowed: true, reason: "New York session liquidity is usually strongest" };
  }
  return { session: "Off Hours", riskAdjustment: 10, scoreThresholdAdjustment: 10, tradingAllowed: true, reason: "Off-hours session, reduce frequency and require stronger score" };
};
