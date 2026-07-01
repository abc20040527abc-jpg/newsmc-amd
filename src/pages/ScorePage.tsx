import { signalScoreWeights } from "../data/signals";
import { Section } from "../components/Section";
import { ScoreBar } from "../components/ScoreBar";

export function ScorePage() {
  return (
    <Section
      id="score"
      eyebrow="Signal Score"
      title="訊號評分系統頁"
      description="每個條件都有權重，總分 80 分以上才標示為高品質訊號。這避免任一條件成立就開單，降低低品質訊號的噪音。"
    >
      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-lg border border-white/10 bg-terminal-panel p-5">
          <p className="mb-4 text-sm font-semibold text-white">評分卡</p>
          <div className="space-y-4">
            {signalScoreWeights.map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-300">{item.label}</span>
                  <span className="font-mono text-terminal-green">{item.points} 分</span>
                </div>
                <div className="h-2 rounded-full bg-white/10">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-terminal-green to-terminal-cyan"
                    style={{ width: `${item.points}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-terminal-green/20 bg-gradient-to-br from-terminal-green/10 via-terminal-panel to-terminal-violet/10 p-5 shadow-violet">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-white">高品質訊號門檻</p>
              <p className="mt-2 text-sm leading-7 text-slate-300">
                只有當趨勢、結構、流動性、回踩區、量能與 ATR 同時達到足夠分數，才會進入高品質名單。
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/20 p-4">
              <ScoreBar score={80} label="Minimum quality threshold" />
              <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-md border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-slate-500">低於門檻</p>
                  <p className="mt-1 text-slate-200">等待確認 / 可觀察</p>
                </div>
                <div className="rounded-md border border-terminal-green/20 bg-terminal-green/10 p-3">
                  <p className="text-terminal-green">80 分以上</p>
                  <p className="mt-1 text-white">高品質訊號</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
