import type { MarketCandle } from "../types/market";

const toBingXSymbol = (symbol: string) => symbol.replace("USDT", "-USDT");
const toInternalSymbol = (symbol: string) => symbol.replace("-USDT", "USDT");

export interface BingXContract {
  symbol: string;
  displayName: string;
  asset: string;
}

const parseNumber = (value: unknown) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const normalizeKline = (row: unknown): MarketCandle | null => {
  if (Array.isArray(row)) {
    return {
      time: parseNumber(row[0]),
      open: parseNumber(row[1]),
      high: parseNumber(row[2]),
      low: parseNumber(row[3]),
      close: parseNumber(row[4]),
      volume: parseNumber(row[5]),
    };
  }

  if (row && typeof row === "object") {
    const item = row as Record<string, unknown>;
    return {
      time: parseNumber(item.time ?? item.openTime ?? item.t),
      open: parseNumber(item.open ?? item.o),
      high: parseNumber(item.high ?? item.h),
      low: parseNumber(item.low ?? item.l),
      close: parseNumber(item.close ?? item.c),
      volume: parseNumber(item.volume ?? item.vol ?? item.v),
    };
  }

  return null;
};

export async function fetchBingXKlines(symbol: string, interval = "15m", limit = 220): Promise<MarketCandle[]> {
  const bingxSymbol = toBingXSymbol(symbol);
  const query = `symbol=${encodeURIComponent(bingxSymbol)}&interval=${interval}&limit=${limit}`;
  const urls = [
    `/api/bingx/klines?${query}`,
    `https://open-api.bingx.com/openApi/swap/v3/quote/klines?${query}`,
  ];

  let lastError: unknown;

  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`BingX response ${response.status}`);
      }

      const payload = await response.json();
      const rawRows = payload.data ?? payload.result?.list ?? payload.result ?? [];
      const rows = Array.isArray(rawRows) ? rawRows : [];
      const candles = rows
        .map(normalizeKline)
        .filter((row): row is MarketCandle => Boolean(row && row.open && row.high && row.low && row.close))
        .sort((a, b) => a.time - b.time);

      if (candles.length >= 50) {
        return candles;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Unable to load BingX klines");
}

export async function fetchBingXContracts(): Promise<BingXContract[]> {
  const urls = [
    "/api/bingx/contracts",
    "https://open-api.bingx.com/openApi/swap/v2/quote/contracts",
  ];

  let lastError: unknown;

  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`BingX response ${response.status}`);
      }

      const payload = await response.json();
      const rows = Array.isArray(payload.data) ? payload.data : [];
      const contracts = rows
        .filter((row: Record<string, unknown>) => row.currency === "USDT" && row.status === 1 && row.apiStateOpen === "true")
        .map((row: Record<string, unknown>) => ({
          symbol: toInternalSymbol(String(row.symbol)),
          displayName: String(row.displayName ?? row.symbol),
          asset: String(row.asset ?? ""),
        }))
        .filter((row: BingXContract) => row.symbol.endsWith("USDT"));

      if (contracts.length > 0) {
        return contracts;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Unable to load BingX contracts");
}

export async function fetchBingXTicker(symbol: string): Promise<number> {
  const bingxSymbol = toBingXSymbol(symbol);
  const query = `symbol=${encodeURIComponent(bingxSymbol)}`;
  const urls = [
    `/api/bingx/ticker?${query}`,
    `https://open-api.bingx.com/openApi/swap/v2/quote/ticker?${query}`,
  ];

  let lastError: unknown;

  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`BingX response ${response.status}`);
      }

      const payload = await response.json();
      const lastPrice = Number(payload.data?.lastPrice ?? payload.data?.last ?? payload.result?.lastPrice);
      if (Number.isFinite(lastPrice) && lastPrice > 0) {
        return lastPrice;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Unable to load BingX ticker");
}
