export const v2Config = {
  autoTrade: false,
  scoreThresholds: {
    tradable: 90,
    watchlist: 80,
    observe: 70,
  },
  regimes: {
    highVolatilityAtrPercent: 2.5,
    lowVolatilityAtrPercent: 0.25,
    sidewayRangePercent: 3.2,
  },
  adaptiveProfiles: {
    BTC: { atrMultiplier: 1, volumeMultiplier: 1, scoreOffset: 0, maxRiskPercent: 1 },
    ETH: { atrMultiplier: 1.05, volumeMultiplier: 1, scoreOffset: 0, maxRiskPercent: 1 },
    SOL: { atrMultiplier: 1.15, volumeMultiplier: 1.05, scoreOffset: 2, maxRiskPercent: 0.8 },
    ALT: { atrMultiplier: 1.35, volumeMultiplier: 1.2, scoreOffset: 5, maxRiskPercent: 0.6 },
    MEME: { atrMultiplier: 1.8, volumeMultiplier: 1.5, scoreOffset: 8, maxRiskPercent: 0.4 },
  },
  risk: {
    maxDailyLossPercent: 3,
    maxWeeklyLossPercent: 8,
    maxConsecutiveLosses: 3,
    maxStrategyDrawdownPercent: 15,
    maxSpreadPercent: 0.12,
    maxSlippagePercent: 0.2,
    highFundingPercent: 0.08,
    highOiChangePercent: 12,
    riskBlockThreshold: 70,
  },
  transactionCost: {
    makerFee: 0.0002,
    takerFee: 0.0005,
    defaultSlippage: 0.0003,
    defaultSpread: 0.0002,
  },
};
