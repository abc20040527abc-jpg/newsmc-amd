import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Database, Play, RefreshCcw, ShieldAlert, XCircle } from "lucide-react";
import { primaryExchange } from "../data/exchange";
import { fetchBingXContracts } from "../services/bingx";
import { analyzeSymbols, analyzeSymbolsWithProgress } from "../services/analyzer";
import type { LiveAnalysisResult, ScoreCondition } from "../types/market";
import { Badge } from "./Badge";
import { ScoreBar } from "./ScoreBar";

const coreWatchlist = ["BTCUSDT", "ETHUSDT", "SOLUSDT"];
type ScanMode = "core" | "all";
const AUTO_SCAN_INTERVAL_MS = 10 * 60 * 1000;

type AutoScanWorkerEvent =
  | { type: "scan-start" }
  | { type: "scan-progress"; completed: number; total: number }
  | { type: "scan-complete"; results: LiveAnalysisResult[]; completed: number; total: number; completedAt: string; nextRunAt: string }
  | { type: "scan-error"; error: string; nextRunAt: string }
  | { type: "scan-scheduled"; nextRunAt: string }
  | { type: "scan-stopped" };

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value > 100 ? 1 : 4,
  }).format(value);

export function AnalysisRunner() {
  const [results, setResults] = useState<LiveAnalysisResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<ScanMode>("core");
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);
  const [nextAutoRunAt, setNextAutoRunAt] = useState<Date | null>(null);
  const isRunningRef = useRef(false);
  const autoScanWorkerRef = useRef<Worker | null>(null);

  const runCoreAnalysis = useCallback(async () => {
    if (isRunningRef.current) return;
    autoScanWorkerRef.current?.postMessage({ type: "stop" });
    isRunningRef.current = true;
    setScanMode("core");
    setIsRunning(true);
    setError(null);
    setProgress({ completed: 0, total: coreWatchlist.length });
    try {
      const nextResults = await analyzeSymbols(coreWatchlist);
      setResults(nextResults);
      setProgress({ completed: coreWatchlist.length, total: coreWatchlist.length });
      setLastRun(new Date().toLocaleString("zh-TW", { hour12: false }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "核心清單掃描失敗");
    } finally {
      setIsRunning(false);
      isRunningRef.current = false;
      if (autoScanEnabled) {
        autoScanWorkerRef.current?.postMessage({ type: "start", intervalMs: AUTO_SCAN_INTERVAL_MS, firstDelayMs: AUTO_SCAN_INTERVAL_MS });
      }
    }
  }, [autoScanEnabled]);

  const runAllAnalysis = useCallback(async () => {
    if (isRunningRef.current) return;
    autoScanWorkerRef.current?.postMessage({ type: "stop" });
    isRunningRef.current = true;
    setScanMode("all");
    setIsRunning(true);
    setError(null);
    setResults([]);
    try {
      const contracts = await fetchBingXContracts();
      const symbols = contracts.map((contract) => contract.symbol);
      setProgress({ completed: 0, total: symbols.length });
      const nextResults = await analyzeSymbolsWithProgress(symbols, (completed, total) => setProgress({ completed, total }));
      setResults(nextResults);
      setLastRun(new Date().toLocaleString("zh-TW", { hour12: false }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "全部 BingX 掃描失敗");
    } finally {
      setIsRunning(false);
      isRunningRef.current = false;
      setNextAutoRunAt(new Date(Date.now() + AUTO_SCAN_INTERVAL_MS));
      if (autoScanEnabled) {
        autoScanWorkerRef.current?.postMessage({ type: "start", intervalMs: AUTO_SCAN_INTERVAL_MS, firstDelayMs: AUTO_SCAN_INTERVAL_MS });
      }
    }
  }, [autoScanEnabled]);

  useEffect(() => {
    const worker = new Worker(new URL("../workers/autoScanWorker.ts", import.meta.url), { type: "module" });
    autoScanWorkerRef.current = worker;

    worker.onmessage = (event: MessageEvent<AutoScanWorkerEvent>) => {
      const message = event.data;

      if (message.type === "scan-start") {
        isRunningRef.current = true;
        setScanMode("all");
        setIsRunning(true);
        setError(null);
        return;
      }

      if (message.type === "scan-progress") {
        setProgress({ completed: message.completed, total: message.total });
        return;
      }

      if (message.type === "scan-complete") {
        setResults(message.results);
        setProgress({ completed: message.completed, total: message.total });
        setLastRun(new Date(message.completedAt).toLocaleString("zh-TW", { hour12: false }));
        setNextAutoRunAt(new Date(message.nextRunAt));
        setIsRunning(false);
        isRunningRef.current = false;
        return;
      }

      if (message.type === "scan-error") {
        setError(message.error);
        setNextAutoRunAt(new Date(message.nextRunAt));
        setIsRunning(false);
        isRunningRef.current = false;
        return;
      }

      if (message.type === "scan-scheduled") {
        setNextAutoRunAt(new Date(message.nextRunAt));
        return;
      }

      if (message.type === "scan-stopped") {
        setNextAutoRunAt(null);
      }
    };

    return () => {
      worker.postMessage({ type: "stop" });
      worker.terminate();
      autoScanWorkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (autoScanEnabled) {
      autoScanWorkerRef.current?.postMessage({ type: "start", intervalMs: AUTO_SCAN_INTERVAL_MS, firstDelayMs: 1000 });
    } else {
      autoScanWorkerRef.current?.postMessage({ type: "stop" });
    }
  }, [autoScanEnabled]);

  const counts = {
    tradable: results.filter((result) => result.decision === "TRADABLE").length,
    watchlist: results.filter((result) => result.decision === "WATCHLIST").length,
    wait: results.filter((result) => result.decision === "WAIT").length,
    noTrade: results.filter((result) => result.decision === "NO_TRADE").length,
  };
  const progressPercent = progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;
  const nextAutoRunLabel = nextAutoRunAt ? nextAutoRunAt.toLocaleTimeString("zh-TW", { hour12: false }) : "已關閉";

  return (
    <div className="mb-6 rounded-lg border border-terminal-cyan/20 bg-gradient-to-br from-terminal-cyan/10 via-terminal-panel to-terminal-violet/10 p-4 shadow-violet">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">BingX SMC + AMD 掃描引擎</p>
          <p className="mt-1 text-sm leading-6 text-slate-400">
            使用多時間框架、EMA200、BOS/CHOCH、流動性掃單、OB、FVG、成交量、ATR、RR、必要條件與 AMD 階段偵測。
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={runCoreAnalysis}
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-terminal-green/40 bg-terminal-green px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRunning && scanMode === "core" ? <RefreshCcw size={17} className="animate-spin" /> : <Play size={17} />}
            核心清單
          </button>
          <button
            type="button"
            onClick={runAllAnalysis}
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-terminal-cyan/40 bg-terminal-cyan/10 px-4 py-3 text-sm font-semibold text-terminal-cyan transition hover:bg-terminal-cyan/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRunning && scanMode === "all" ? <RefreshCcw size={17} className="animate-spin" /> : <Database size={17} />}
            掃描全部 BingX
          </button>
          <button
            type="button"
            onClick={() => setAutoScanEnabled((enabled) => !enabled)}
            className={`inline-flex items-center justify-center gap-2 rounded-md border px-4 py-3 text-sm font-semibold transition ${
              autoScanEnabled
                ? "border-terminal-green/40 bg-terminal-green/10 text-terminal-green hover:bg-terminal-green/20"
                : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10"
            }`}
          >
            <RefreshCcw size={17} className={autoScanEnabled && isRunning ? "animate-spin" : ""} />
            {autoScanEnabled ? "自動掃描：開" : "自動掃描：關"}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <Badge tone="blue">來源：{primaryExchange.name}</Badge>
        <Badge tone="gray">{scanMode === "all" ? "模式：全部 USDT 永續合約" : `核心清單：${coreWatchlist.join(" / ")}`}</Badge>
        {lastRun ? <Badge tone="green">上次掃描：{lastRun}</Badge> : <Badge tone="amber">尚未掃描</Badge>}
        <Badge tone={autoScanEnabled ? "green" : "gray"}>背景自動掃描：每 10 分鐘 / 下次 {nextAutoRunLabel}</Badge>
        <Badge tone="amber">
          <ShieldAlert size={13} className="mr-1" />
          僅顯示訊號 / 不自動下單
        </Badge>
      </div>

      {progress.total > 0 ? (
        <div className="mt-4 rounded-md border border-white/10 bg-black/20 p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-slate-400">掃描進度</span>
            <span className="font-mono text-white">
              {progress.completed}/{progress.total} ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-terminal-green to-terminal-cyan" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      ) : null}

      {error ? <div className="mt-4 rounded-md border border-terminal-red/30 bg-terminal-red/10 p-3 text-sm text-rose-100">{error}</div> : null}

      {results.length > 0 ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Summary label="已掃描" value={String(results.length)} />
            <Summary label="可交易" value={String(counts.tradable)} />
            <Summary label="觀察清單" value={String(counts.watchlist)} />
            <Summary label="等待確認" value={String(counts.wait)} />
            <Summary label="不交易" value={String(counts.noTrade)} />
          </div>
          <div className="mt-5 grid gap-3 xl:grid-cols-3">
            {results.slice(0, 60).map((result) => (
              <AnalysisCard key={result.symbol} result={result} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/20 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-xl font-semibold text-white">{value}</p>
    </div>
  );
}

function AnalysisCard({ result }: { result: LiveAnalysisResult }) {
  const mainReason = result.engine.reasons[0] ?? "等待確認";
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-base font-semibold text-white">{result.symbol}</p>
          <p className="mt-1 text-xs text-slate-500">
            {result.source} - {result.timeframe} - {result.dataTime}
          </p>
        </div>
        <Badge tone={result.decision === "TRADABLE" ? "green" : result.decision === "WATCHLIST" ? "blue" : result.decision === "NO_TRADE" ? "amber" : "gray"}>
          {result.decision}
        </Badge>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone={result.direction === "Long" ? "green" : "red"}>{result.direction}</Badge>
        <Badge tone={result.quality === "A+" || result.quality === "A" ? "green" : result.quality === "B" ? "blue" : "gray"}>品質：{result.quality}</Badge>
        <Badge tone={result.riskLevel === "高" ? "amber" : "violet"}>風險：{result.riskLevel}</Badge>
        <Badge tone={result.engine.amd.phase === "Manipulation" || result.engine.amd.phase === "Distribution" ? "green" : result.engine.amd.phase === "Accumulation" ? "blue" : "gray"}>
          AMD：{translateAmdPhase(result.engine.amd.phase)}
        </Badge>
      </div>

      <div className="mt-4">
        <ScoreBar score={result.score} compact />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <Metric label="進場" value={formatPrice(result.entry)} />
        <Metric label="止損" value={formatPrice(result.stopLoss)} />
        <Metric label="RR" value={result.rr.toFixed(2)} />
        <Metric label="TP1" value={formatPrice(result.takeProfit)} />
        <Metric label="TP2" value={formatPrice(result.tp2)} />
        <Metric label="現價" value={formatPrice(result.lastPrice)} />
      </div>

      <SectionBox title="主要原因">
        <p className="text-xs leading-5 text-slate-300">{mainReason}</p>
      </SectionBox>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <Metric label="EMA200 15M" value={formatPrice(result.ema200)} />
        <Metric label="ATR" value={`${formatPrice(result.atr)} (${(result.atrPercent * 100).toFixed(2)}%)`} />
        <Metric label="擺盪高點" value={formatPrice(result.previousHigh)} />
        <Metric label="擺盪低點" value={formatPrice(result.previousLow)} />
      </div>

      <SectionBox title="AMD 狀態">
        <StatusRow label="階段" value={translateAmdPhase(result.engine.amd.phase)} />
        <StatusRow label="方向偏向" value={translateAmdBias(result.engine.amd.directionBias)} />
        <StatusRow label="區間" value={`${formatPrice(result.engine.amd.rangeLow)} - ${formatPrice(result.engine.amd.rangeHigh)}`} />
        <StatusRow label="掃流動性" value={`${result.engine.amd.sweepDetected ? "有" : "無"} / ${translateSweptSide(result.engine.amd.sweptSide)}`} />
        <StatusRow label="確認" value={result.engine.amd.confirmation} />
        <StatusRow label="狀態" value={translateAmdStatus(result.engine.amd.status)} />
      </SectionBox>

      <SectionBox title="V2 市場環境">
        <StatusRow label="Market Regime" value={translateRegime(result.engine.marketRegime.regime)} />
        <StatusRow label="原因" value={result.engine.marketRegime.reason} />
        <StatusRow label="幣種參數" value={`${result.engine.adaptive.profile} / 最大單筆風險 ${result.engine.adaptive.maxRiskPercent}%`} />
        <StatusRow label="Premium / Discount" value={`${translatePremiumZone(result.engine.premiumDiscount.zone)} / EQ ${formatPrice(result.engine.premiumDiscount.equilibrium)}`} />
        <StatusRow label="位置判斷" value={premiumPositionText(result)} />
      </SectionBox>

      <SectionBox title="獨立風控引擎">
        <StatusRow label="風控分數" value={`${result.engine.risk.riskScore}/100`} />
        <StatusRow label="風險等級" value={translateRiskEngineLevel(result.engine.risk.level)} />
        <StatusRow label="允許人工複核" value={result.engine.risk.allowTrade ? "是" : "否"} />
        {result.engine.risk.reasons.map((reason) => (
          <p key={reason} className="text-xs leading-5 text-slate-300">{reason}</p>
        ))}
      </SectionBox>

      <SectionBox title="穩定型風控">
        <StatusRow label="News / Event" value={`${translateGateStatus(result.engine.newsEventRisk.status)} / ${result.engine.newsEventRisk.blocked ? "封鎖" : "通過"}`} />
        <StatusRow label="Liquidity" value={`${translateLiquidityStatus(result.engine.liquidityFilter.status)} / Spread ${result.engine.liquidityFilter.spreadPercent.toFixed(3)}%`} />
        <StatusRow label="Session" value={`${result.engine.sessionFilter.session} / 門檻 +${result.engine.sessionFilter.scoreThresholdAdjustment}`} />
        <StatusRow label="Confidence" value={`${result.engine.confidence.score}/100 / ${translateConfidenceLevel(result.engine.confidence.level)}`} />
        <StatusRow label="Position Size" value={`${result.engine.positionSizing.adjustedRiskPercent}% / ${translatePositionAction(result.engine.positionSizing.action)}`} />
        <StatusRow label="Correlation" value={`${result.engine.correlation.group} / ${translateCorrelationRisk(result.engine.correlation.correlationRisk)}`} />
        <StatusRow label="Strategy Health" value={translateStrategyHealth(result.engine.strategyHealth.status)} />
        <StatusRow label="Kill Switch" value={result.engine.killSwitch.active ? "已觸發，需人工解除" : "未觸發"} />
        <StatusRow label="Paper Trading" value={`${translatePaperStatus(result.engine.paperTrading.status)} / ${result.engine.paperTrading.metrics.tradeCount} 筆`} />
        <StatusRow label="Version" value={`${result.engine.version.strategyVersion} / ${result.engine.version.configVersion}`} />
      </SectionBox>

      <SectionBox title="AI 分析摘要">
        <p className="text-xs leading-5 text-slate-300">{result.engine.ai.marketSummary}</p>
        <p className="text-xs leading-5 text-slate-300">{result.engine.ai.positionSuggestion}</p>
        <p className="text-xs leading-5 text-amber-200">{result.engine.ai.whyNotEnter}</p>
      </SectionBox>

      <SectionBox title="必要條件">
        {result.engine.mandatoryFilters.map((condition) => (
          <ConditionRow key={condition.key} condition={condition} compact />
        ))}
      </SectionBox>

      <SectionBox title="加權評分">
        {result.scoreBreakdown.map((condition) => (
          <ConditionRow key={condition.key} condition={condition} />
        ))}
        <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
          <Metric label="基礎分" value={String(result.engine.score.base)} />
          <Metric label="加分" value={String(result.engine.score.bonus)} />
          <Metric label="扣分" value={String(result.engine.score.deduction)} />
        </div>
      </SectionBox>

      <SectionBox title="SMC 狀態">
        <StatusRow label="多週期方向" value={`1D ${translateBias(result.engine.bias["1D"])} / 4H ${translateBias(result.engine.bias["4H"])} / 1H ${translateBias(result.engine.bias["1H"])} / 15M ${translateBias(result.engine.bias["15M"])}`} />
        <StatusRow label="結構" value={result.structureStatus} />
        <StatusRow label="流動性" value={result.liquidityStatus} />
        <StatusRow label="OB" value={`${result.engine.orderBlock.type} ${result.engine.orderBlock.status}`} />
        <StatusRow label="FVG" value={`${result.engine.fvg.type} ${result.engine.fvg.status}`} />
        <StatusRow label="成交量" value={`${result.volumeStatus} / ${result.latestVolume.toFixed(2)} vs 均量 ${result.averageVolume.toFixed(2)}`} />
      </SectionBox>

      {result.engine.rejectionReasons.length > 0 ? (
        <SectionBox title="排除 / 等待原因">
          {result.engine.rejectionReasons.map((reason) => (
            <p key={reason} className="text-xs leading-5 text-amber-200">{reason}</p>
          ))}
        </SectionBox>
      ) : null}
    </div>
  );
}

function SectionBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-md border border-white/10 bg-white/[0.03] p-3">
      <p className="mb-3 text-xs font-semibold text-white">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function ConditionRow({ condition, compact = false }: { condition: ScoreCondition; compact?: boolean }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/20 p-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          {condition.passed ? (
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-terminal-green" />
          ) : (
            <XCircle size={15} className="mt-0.5 shrink-0 text-terminal-red" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-200">{condition.label}</p>
            {!compact ? <p className="mt-1 text-xs leading-5 text-slate-500">{condition.detail}</p> : null}
          </div>
        </div>
        <span className="shrink-0 font-mono text-xs text-white">
          {condition.points}/{condition.maxPoints}
        </span>
      </div>
    </div>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-xs">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="text-right text-slate-300">{value}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.03] p-2">
      <p className="text-slate-500">{label}</p>
      <p className="mt-1 truncate font-mono text-white">{value}</p>
    </div>
  );
}

function translateAmdPhase(phase: string) {
  const map: Record<string, string> = {
    Accumulation: "吸籌",
    Manipulation: "操縱 / 掃流動性",
    Distribution: "派發 / 主升主跌",
    Neutral: "中性 / 未知",
  };
  return map[phase] ?? phase;
}

function translateAmdBias(bias: string) {
  const map: Record<string, string> = {
    Bullish: "偏多",
    Bearish: "偏空",
    Neutral: "中性",
  };
  return map[bias] ?? bias;
}

function translateAmdStatus(status: string) {
  const map: Record<string, string> = {
    valid: "有效",
    developing: "發展中",
    unclear: "不明確",
  };
  return map[status] ?? status;
}

function translateSweptSide(side: string) {
  const map: Record<string, string> = {
    sell_side: "掃下方流動性",
    buy_side: "掃上方流動性",
    none: "無",
  };
  return map[side] ?? side;
}

function translateBias(bias: string) {
  const map: Record<string, string> = {
    bullish: "偏多",
    bearish: "偏空",
    neutral: "中性",
  };
  return map[bias] ?? bias;
}

function translateRegime(regime: string) {
  const map: Record<string, string> = {
    "Bull Market": "多頭市場",
    "Bear Market": "空頭市場",
    Sideway: "盤整市場",
    "High Volatility": "高波動市場",
    "Low Volatility": "低波動市場",
  };
  return map[regime] ?? regime;
}

function translatePremiumZone(zone: string) {
  const map: Record<string, string> = {
    premium: "Premium 溢價區",
    discount: "Discount 折價區",
    equilibrium: "Equilibrium 均衡區",
  };
  return map[zone] ?? zone;
}

function translateRiskEngineLevel(level: string) {
  const map: Record<string, string> = {
    Low: "低",
    Medium: "中",
    High: "高",
    Blocked: "封鎖",
  };
  return map[level] ?? level;
}

function premiumPositionText(result: LiveAnalysisResult) {
  if (result.engine.premiumDiscount.tradableForLong) return "多單位於折價區，位置較合理";
  if (result.engine.premiumDiscount.tradableForShort) return "空單位於溢價區，位置較合理";
  return "目前接近均衡或方向不匹配，等待更好位置";
}

function translateGateStatus(status: string) {
  const map: Record<string, string> = {
    clear: "正常",
    watch: "觀察",
    blocked: "封鎖",
    cooldown: "冷卻中",
  };
  return map[status] ?? status;
}

function translateLiquidityStatus(status: string) {
  const map: Record<string, string> = {
    pass: "通過",
    warning: "警告",
    blocked: "封鎖",
  };
  return map[status] ?? status;
}

function translateConfidenceLevel(level: string) {
  const map: Record<string, string> = {
    low: "低信心",
    medium: "中等信心",
    high: "高信心",
  };
  return map[level] ?? level;
}

function translatePositionAction(action: string) {
  const map: Record<string, string> = {
    block: "禁止開倉",
    reduce: "降低倉位",
    allow: "允許標準倉位",
  };
  return map[action] ?? action;
}

function translateCorrelationRisk(risk: string) {
  const map: Record<string, string> = {
    low: "低相關風險",
    medium: "中相關風險",
    high: "高相關風險",
  };
  return map[risk] ?? risk;
}

function translateStrategyHealth(status: string) {
  const map: Record<string, string> = {
    healthy: "健康",
    degraded: "退化",
    stopped: "已停止",
  };
  return map[status] ?? status;
}

function translatePaperStatus(status: string) {
  const map: Record<string, string> = {
    not_started: "尚未開始",
    running: "執行中",
    passed: "已通過",
    failed: "未通過",
  };
  return map[status] ?? status;
}
