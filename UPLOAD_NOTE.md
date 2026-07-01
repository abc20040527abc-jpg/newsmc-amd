# Crypto SMC Signal System 上傳說明

此資料夾是最新版可上傳網站專案包，包含：

- dist/：已 build 完成的正式網站檔案
- netlify/：BingX 公開 API 代理 Function
- src/：React + TypeScript 原始碼
- STABLE_SYSTEM_REFACTOR.md：穩定型交易系統重構說明

## Netlify 建議設定

- Build command: npm run build
- Publish directory: dist
- Functions directory: netlify/functions

## 版本內容

- 每 10 分鐘背景自動掃描全部 BingX 幣種
- Web Worker 背景掃描
- 穩定型風控模組
- Kill Switch / Paper Trading Gate / Audit Log 架構
- 不自動下單、不需要 API key、不保證獲利
