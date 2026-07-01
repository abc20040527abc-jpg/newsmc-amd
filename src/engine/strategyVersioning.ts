import { stabilityConfig } from "../config/stabilityConfig";

export interface StrategyVersionInfo {
  strategyVersion: string;
  configVersion: string;
  engineMode: "live_analysis" | "paper_trading" | "backtest";
  autoTradingEnabled: false;
}

export const getStrategyVersionInfo = (engineMode: StrategyVersionInfo["engineMode"] = "live_analysis"): StrategyVersionInfo => ({
  strategyVersion: stabilityConfig.strategyVersion,
  configVersion: stabilityConfig.configVersion,
  engineMode,
  autoTradingEnabled: false,
});
