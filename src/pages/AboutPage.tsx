import { primaryExchange } from "../data/exchange";
import { Section } from "../components/Section";

const notes = [
  "幫助交易者過濾低品質訊號",
  "不保證獲利",
  "所有訊號都需要回測與人工確認",
  "第一階段只做分析與訊號展示",
  "第二階段才考慮串接 BingX API",
];

export function AboutPage() {
  return (
    <Section
      id="about"
      eyebrow="About"
      title="關於系統頁"
      description={`Crypto SMC Signal System 是以 ${primaryExchange.name} 為主要來源的策略分析終端，不是自動交易機器人，也不是穩賺承諾。`}
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-lg border border-white/10 bg-terminal-panel p-5">
          <p className="text-sm font-semibold text-white">系統目標</p>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            透過 SMC 結構、EMA200 趨勢、流動性掃單、OB/FVG 回踩、成交量與 ATR，將策略條件視覺化，協助交易者做更有紀律的人工判斷。
          </p>
          <div className="mt-4 rounded-md border border-terminal-cyan/25 bg-terminal-cyan/10 p-3 text-sm leading-6 text-cyan-100">
            <p>主要來源：{primaryExchange.name}</p>
            <p>市場類型：{primaryExchange.market}</p>
            <p>目前階段：{primaryExchange.mode}</p>
          </div>
          <p className="mt-4 rounded-md border border-terminal-red/25 bg-terminal-red/10 p-3 text-sm leading-6 text-rose-100">
            {primaryExchange.safetyNote} 本網站不宣稱勝率，也不保證任何投資結果。
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {notes.map((note) => (
            <div key={note} className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
              {note}
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
