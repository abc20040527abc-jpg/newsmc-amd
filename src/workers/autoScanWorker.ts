import { analyzeSymbolsWithProgress } from "../services/analyzer";
import { fetchBingXContracts } from "../services/bingx";
import type { LiveAnalysisResult } from "../types/market";

type WorkerCommand =
  | { type: "start"; intervalMs: number; firstDelayMs?: number }
  | { type: "stop" }
  | { type: "scan-now" };

type WorkerEvent =
  | { type: "scan-start" }
  | { type: "scan-progress"; completed: number; total: number }
  | { type: "scan-complete"; results: LiveAnalysisResult[]; completed: number; total: number; completedAt: string; nextRunAt: string }
  | { type: "scan-error"; error: string; nextRunAt: string }
  | { type: "scan-scheduled"; nextRunAt: string }
  | { type: "scan-stopped" };

let enabled = false;
let running = false;
let intervalMs = 10 * 60 * 1000;
let timerId: ReturnType<typeof setTimeout> | null = null;

const post = (event: WorkerEvent) => {
  self.postMessage(event);
};

const clearTimer = () => {
  if (timerId) {
    clearTimeout(timerId);
    timerId = null;
  }
};

const scheduleNext = (delay = intervalMs) => {
  clearTimer();
  if (!enabled) return;
  const nextRunAt = new Date(Date.now() + delay).toISOString();
  post({ type: "scan-scheduled", nextRunAt });
  timerId = setTimeout(() => {
    void scanAllSymbols();
  }, delay);
};

const scanAllSymbols = async () => {
  if (!enabled || running) return;

  running = true;
  post({ type: "scan-start" });

  try {
    const contracts = await fetchBingXContracts();
    const symbols = contracts.map((contract) => contract.symbol);
    post({ type: "scan-progress", completed: 0, total: symbols.length });

    const results = await analyzeSymbolsWithProgress(symbols, (completed, total) => {
      post({ type: "scan-progress", completed, total });
    });

    const completedAt = new Date().toISOString();
    const nextRunAt = new Date(Date.now() + intervalMs).toISOString();
    post({ type: "scan-complete", results, completed: symbols.length, total: symbols.length, completedAt, nextRunAt });
  } catch (caught) {
    const nextRunAt = new Date(Date.now() + intervalMs).toISOString();
    post({ type: "scan-error", error: caught instanceof Error ? caught.message : "Auto scan failed", nextRunAt });
  } finally {
    running = false;
    scheduleNext();
  }
};

self.onmessage = (event: MessageEvent<WorkerCommand>) => {
  const command = event.data;

  if (command.type === "start") {
    intervalMs = command.intervalMs;
    enabled = true;
    scheduleNext(command.firstDelayMs ?? 1000);
    return;
  }

  if (command.type === "stop") {
    enabled = false;
    clearTimer();
    post({ type: "scan-stopped" });
    return;
  }

  if (command.type === "scan-now") {
    enabled = true;
    clearTimer();
    void scanAllSymbols();
  }
};
