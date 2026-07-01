import type { EngineSignal } from "../types/market";
import type { RiskEngineResult } from "../risk/riskEngine";

export const buildAiAnalysis = (signal: EngineSignal, risk: RiskEngineResult) => {
  const enterReason =
    signal.decision === "TRADABLE"
      ? `分數 ${signal.score.final}、品質 ${signal.score.quality}、RR ${signal.trade.rr.toFixed(2)}，且必要過濾條件已通過，可以列入人工確認清單。`
      : "暫不進場，因為結構確認、風控條件或分數品質仍未達標。";

  const noEntryReason = risk.allowTrade
    ? signal.rejectionReasons[0] ?? "等待更明確的 SMC、AMD 與多時間框架確認。"
    : risk.reasons[0] ?? "獨立風控引擎已封鎖此訊號。";

  return {
    marketSummary: `${signal.symbol} 目前市場狀態為 ${signal.marketRegime.regime}，AMD 階段為 ${signal.amd.phase}。`,
    trendAnalysis: `多時間框架偏向：4H ${signal.bias["4H"]}、1H ${signal.bias["1H"]}、15M ${signal.bias["15M"]}。`,
    sentimentAnalysis: "本地版本已預留新聞與情緒風險輸入，但目前尚未串接外部新聞源。",
    positionSuggestion: risk.allowTrade && signal.decision === "TRADABLE" ? "可進入人工複核流程；系統仍不會自動下單。" : "不建議建立新倉位。",
    riskAnalysis: `風控分數 ${risk.riskScore}/100（${risk.level}）。${risk.reasons.join(" ")}`,
    whyEnter: enterReason,
    whyNotEnter: noEntryReason,
    stopLossReason: `止損依據擺盪結構與 ATR 緩衝，SL：${signal.trade.stopLoss}。`,
    takeProfitReason: `止盈依據 RR 延伸，TP1：${signal.trade.tp1}，TP2：${signal.trade.tp2}。`,
  };
};
