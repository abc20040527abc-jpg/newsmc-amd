import { analyzeMarket } from "../engine/proSignalEngine";
import type { LiveAnalysisResult, MarketCandle } from "../types/market";
import { fetchBingXKlines, fetchBingXTicker } from "./bingx";

const mockCandles = (symbol: string, intervalMultiplier = 1): MarketCandle[] => {
  const base = symbol === "ETHUSDT" ? 3380 : symbol === "SOLUSDT" ? 143 : 64200;
  return Array.from({ length: 260 }, (_, index) => {
    const wave = Math.sin(index / (8 * intervalMultiplier)) * base * 0.01;
    const drift = index * base * 0.00008 * intervalMultiplier;
    const close = base + wave + drift;
    const open = close - Math.sin(index / 5) * base * 0.002;
    const high = Math.max(open, close) + base * (0.002 + (index % 5) * 0.0003);
    const low = Math.min(open, close) - base * (0.002 + (index % 4) * 0.00025);
    const volume = 1000 + Math.abs(Math.sin(index / 6)) * 900 + (index > 245 ? 480 : 0);
    return { time: Date.now() - (260 - index) * 15 * 60 * 1000 * intervalMultiplier, open, high, low, close, volume };
  });
};

const withTickerPrice = async (symbol: string, candles: MarketCandle[]) => {
  const lastPrice = await fetchBingXTicker(symbol);
  const latest = candles[candles.length - 1];
  return [
    ...candles.slice(0, -1),
    {
      ...latest,
      close: lastPrice,
      high: Math.max(latest.high, lastPrice),
      low: Math.min(latest.low, lastPrice),
    },
  ];
};

const getTimeframes = async (symbol: string) => {
  try {
    const [d1, h4, h1, m15Raw] = await Promise.all([
      fetchBingXKlines(symbol, "1d", 260),
      fetchBingXKlines(symbol, "4h", 260),
      fetchBingXKlines(symbol, "1h", 260),
      fetchBingXKlines(symbol, "15m", 260),
    ]);
    const m15 = await withTickerPrice(symbol, m15Raw);
    return {
      source: "BingX public API" as const,
      timeframes: { "1D": d1, "4H": h4, "1H": h1, "15M": m15 },
    };
  } catch {
    return {
      source: "Mock fallback" as const,
      timeframes: {
        "1D": mockCandles(symbol, 96),
        "4H": mockCandles(symbol, 16),
        "1H": mockCandles(symbol, 4),
        "15M": mockCandles(symbol, 1),
      },
    };
  }
};

const toDirection = (direction: "LONG" | "SHORT" | "WAIT") => (direction === "SHORT" ? "Short" : "Long");
const toStatus = (decision: string, score: number) => {
  if (decision === "TRADABLE") return "高品質訊號" as const;
  if (score >= 80) return "可觀察" as const;
  return "等待確認" as const;
};
const toRisk = (decision: string, atrStatus: string) => {
  if (decision === "NO_TRADE" || atrStatus === "high" || atrStatus === "extreme") return "高" as const;
  return "中" as const;
};

export async function analyzeSymbol(symbol: string): Promise<LiveAnalysisResult> {
  const { source, timeframes } = await getTimeframes(symbol);
  const engine = analyzeMarket(symbol, timeframes);
  const latest = timeframes["15M"][timeframes["15M"].length - 1];
  const riskDistance = Math.abs(engine.trade.entry - engine.trade.stopLoss);

  return {
    symbol,
    exchange: "BingX",
    direction: toDirection(engine.trade.direction),
    score: engine.score.final,
    entry: engine.trade.entry,
    stopLoss: engine.trade.stopLoss,
    takeProfit: engine.trade.tp1,
    tp2: engine.trade.tp2,
    rMultiple: engine.trade.rr,
    rr: engine.trade.rr,
    trendStatus: `4H ${engine.bias["4H"]} / 1H ${engine.bias["1H"]}`,
    volumeStatus: `${engine.volume.status} (${engine.volume.ratio.toFixed(2)}x)`,
    riskLevel: toRisk(engine.decision, engine.atr.status),
    status: toStatus(engine.decision, engine.score.final),
    source,
    updatedAt: new Date().toLocaleString("zh-TW", { hour12: false }),
    dataTime: new Date(latest.time).toLocaleString("zh-TW", { hour12: false }),
    timeframe: "1D / 4H / 1H / 15M",
    lastPrice: engine.price,
    ema200: engine.ema200["15M"].value,
    atr: engine.atr.value,
    atrPercent: engine.atr.percent / 100,
    previousHigh: engine.structure.lastSwingHigh,
    previousLow: engine.structure.lastSwingLow,
    averageVolume: engine.volume.average,
    latestVolume: engine.volume.current,
    riskDistance,
    structureStatus: engine.structure.bos ? "BOS confirmed" : engine.structure.choch ? "CHOCH confirmed" : "Waiting for BOS / CHOCH",
    liquidityStatus: engine.liquidity.sweep ? engine.liquidity.type : "Waiting for liquidity sweep",
    zoneStatus: engine.orderBlock.exists ? `OB ${engine.orderBlock.status}` : engine.fvg.exists ? `FVG ${engine.fvg.status}` : "Waiting for OB / FVG",
    decision: engine.decision,
    quality: engine.score.quality,
    engine,
    scoreBreakdown: engine.score.breakdown,
    notes: [...engine.reasons, ...engine.rejectionReasons.map((reason) => `Rejected: ${reason}`)],
  };
}

export async function analyzeSymbols(symbols: string[]) {
  const results = await Promise.all(symbols.map((symbol) => analyzeSymbol(symbol)));
  return rankResults(results);
}

export async function analyzeSymbolsWithProgress(
  symbols: string[],
  onProgress: (completed: number, total: number) => void,
  concurrency = 5,
) {
  const results: LiveAnalysisResult[] = [];
  let cursor = 0;
  let completed = 0;

  const worker = async () => {
    while (cursor < symbols.length) {
      const symbol = symbols[cursor];
      cursor += 1;
      try {
        results.push(await analyzeSymbol(symbol));
      } finally {
        completed += 1;
        onProgress(completed, symbols.length);
      }
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, symbols.length) }, () => worker());
  await Promise.all(workers);
  return rankResults(results);
}

const decisionPriority = {
  TRADABLE: 5,
  WATCHLIST: 4,
  WAIT: 3,
  NO_TRADE: 2,
  IGNORE: 1,
};

const qualityPriority = {
  "A+": 5,
  A: 4,
  B: 3,
  C: 2,
  Ignore: 1,
};

const rankResults = (results: LiveAnalysisResult[]) =>
  results.sort(
    (a, b) =>
      decisionPriority[b.decision] - decisionPriority[a.decision] ||
      qualityPriority[b.quality] - qualityPriority[a.quality] ||
      b.score - a.score ||
      b.rr - a.rr ||
      b.engine.volume.ratio - a.engine.volume.ratio,
  );
