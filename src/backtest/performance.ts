export interface BacktestTrade {
  entryTime: number;
  exitTime: number;
  pnlPercent: number;
  feePercent: number;
}

export const calculateBacktestMetrics = (trades: BacktestTrade[]) => {
  const netReturns = trades.map((trade) => trade.pnlPercent - trade.feePercent);
  const wins = netReturns.filter((value) => value > 0);
  const losses = netReturns.filter((value) => value < 0);
  const totalReturn = netReturns.reduce((sum, value) => sum + value, 0);
  const grossWin = wins.reduce((sum, value) => sum + value, 0);
  const grossLoss = Math.abs(losses.reduce((sum, value) => sum + value, 0));
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;
  const winRate = trades.length > 0 ? (wins.length / trades.length) * 100 : 0;
  const averageWin = wins.length ? grossWin / wins.length : 0;
  const averageLoss = losses.length ? grossLoss / losses.length : 0;
  const expectancy = trades.length ? totalReturn / trades.length : 0;

  return {
    totalReturn,
    profitFactor,
    winRate,
    averageWin,
    averageLoss,
    expectancy,
    totalTrades: trades.length,
  };
};
