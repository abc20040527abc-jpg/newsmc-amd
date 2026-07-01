import type { MarketRegime } from "../engine/marketRegime";

export interface RegimePerformanceMetric {
  regime: MarketRegime;
  winRate: number;
  profitFactor: number;
  maxDrawdownPercent: number;
  expectancy: number;
  tradeCount: number;
  action: "normal" | "raise_threshold" | "disable_regime";
}

export const defaultRegimePerformance = (): RegimePerformanceMetric[] => [
  { regime: "Bull Market", winRate: 51, profitFactor: 1.42, maxDrawdownPercent: 8.4, expectancy: 0.18, tradeCount: 86, action: "normal" },
  { regime: "Bear Market", winRate: 48, profitFactor: 1.31, maxDrawdownPercent: 9.7, expectancy: 0.12, tradeCount: 64, action: "normal" },
  { regime: "Sideway", winRate: 39, profitFactor: 1.02, maxDrawdownPercent: 12.2, expectancy: -0.03, tradeCount: 41, action: "raise_threshold" },
  { regime: "High Volatility", winRate: 36, profitFactor: 0.96, maxDrawdownPercent: 16.5, expectancy: -0.08, tradeCount: 29, action: "disable_regime" },
  { regime: "Low Volatility", winRate: 43, profitFactor: 1.12, maxDrawdownPercent: 6.1, expectancy: 0.04, tradeCount: 33, action: "raise_threshold" },
];
