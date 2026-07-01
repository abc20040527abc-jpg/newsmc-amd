interface ScoreBarProps {
  score: number;
  label?: string;
  compact?: boolean;
}

export function ScoreBar({ score, label = "Signal Score", compact = false }: ScoreBarProps) {
  const color =
    score >= 80 ? "from-terminal-green to-terminal-cyan" : score >= 70 ? "from-amber-300 to-terminal-green" : "from-terminal-red to-amber-300";

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-slate-400">{label}</span>
        <span className="font-mono font-semibold text-white">{score}/100</span>
      </div>
      <div className={`overflow-hidden rounded-full bg-white/10 ${compact ? "h-2" : "h-3"}`}>
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} shadow-glow transition-all`}
          style={{ width: `${Math.max(0, Math.min(score, 100))}%` }}
        />
      </div>
    </div>
  );
}
