import { createChart, ColorType } from "lightweight-charts";
import { useEffect, useRef } from "react";
import { primaryExchange } from "../data/exchange";

const candles = [
  { time: "2026-06-20", open: 62600, high: 63700, low: 61800, close: 63200 },
  { time: "2026-06-21", open: 63200, high: 64100, low: 62700, close: 63520 },
  { time: "2026-06-22", open: 63520, high: 63860, low: 62140, close: 62420 },
  { time: "2026-06-23", open: 62420, high: 63020, low: 61580, close: 62880 },
  { time: "2026-06-24", open: 62880, high: 64680, low: 62620, close: 64340 },
  { time: "2026-06-25", open: 64340, high: 65110, low: 63640, close: 64820 },
  { time: "2026-06-26", open: 64820, high: 66220, low: 64100, close: 65740 },
];

export function ChartPanel() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      height: 330,
      layout: {
        background: { type: ColorType.Solid, color: "#080b10" },
        textColor: "#94a3b8",
      },
      grid: {
        vertLines: { color: "rgba(148, 163, 184, 0.08)" },
        horzLines: { color: "rgba(148, 163, 184, 0.08)" },
      },
      rightPriceScale: { borderColor: "rgba(148, 163, 184, 0.18)" },
      timeScale: { borderColor: "rgba(148, 163, 184, 0.18)" },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#31f29b",
      wickUpColor: "#31f29b",
      borderUpColor: "#31f29b",
      downColor: "#fb7185",
      wickDownColor: "#fb7185",
      borderDownColor: "#fb7185",
    });
    candleSeries.setData(candles);

    const emaSeries = chart.addLineSeries({ color: "#8b5cf6", lineWidth: 2 });
    emaSeries.setData(candles.map((c, index) => ({ time: c.time, value: 62100 + index * 390 })));

    chart.timeScale().fitContent();

    const resize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      chart.remove();
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#080b10]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="font-mono text-sm font-semibold text-white">BTCUSDT / {primaryExchange.name} Mock Chart</p>
          <p className="text-xs text-slate-500">Candles + EMA200 示意，非即時行情</p>
        </div>
        <span className="rounded-full border border-terminal-green/25 bg-terminal-green/10 px-2 py-1 text-xs text-terminal-green">
          Analysis only
        </span>
      </div>
      <div ref={containerRef} className="h-[330px] w-full" />
    </div>
  );
}
