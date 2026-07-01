export const stabilityConfig = {
  strategyVersion: "stable-v1.0.0",
  configVersion: "risk-v1.0.0",
  eventBlockMinutesBefore: 30,
  eventBlockMinutesAfter: 60,
  minimumPaperTradingDays: 30,
  paperTradingMinimums: {
    profitFactor: 1.3,
    maxDrawdownPercent: 10,
    expectancy: 0,
    tradeCount: 50,
  },
  confidence: {
    minimumSampleSize: 50,
    minimumProfitFactor: 1.2,
    minimumWinRate: 42,
    minimumExpectancy: 0,
    blockBelow: 45,
  },
  exposure: {
    maxSingleSymbolRiskPercent: 1,
    maxCorrelatedDirectionRiskPercent: 1.5,
    maxTotalPortfolioRiskPercent: 3,
  },
  positionRiskPercent: {
    conservative: 0.25,
    standard: 0.5,
    advanced: 1,
  },
  liquidity: {
    minVolumeRatio: 0.8,
    maxSpreadPercent: 0.12,
    maxSlippagePercent: 0.2,
    minDepthUsd: 250000,
  },
  health: {
    minProfitFactor: 1.1,
    minExpectancy: 0,
    maxDrawdownPercent: 15,
    maxConsecutiveLosses: 4,
  },
  killSwitch: {
    maxApiErrorRatePercent: 8,
    maxExchangeLatencyMs: 1500,
    maxDailyLossPercent: 3,
    maxWeeklyLossPercent: 8,
    maxDrawdownPercent: 15,
  },
};
