# Crypto SMC Signal System 上架說明

## 建議平台

使用 Netlify。原因：本專案需要 `/api/bingx/*` proxy 讀取 BingX 公開行情，Netlify Functions 可以一起部署。

## Netlify 設定

- Build command: `pnpm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`

`netlify.toml` 已經設定完成。

## 上架流程

1. 將整個 `crypto-smc-signal-system` 專案上傳到 GitHub。
2. 到 Netlify 新增網站，選擇該 GitHub repo。
3. Netlify 會讀取 `netlify.toml` 自動建置。
4. 上架後確認：
   - `/` 可以打開網站
   - `/api/bingx/ticker?symbol=BTC-USDT` 會回傳 BingX ticker JSON
   - Dashboard 的「掃描全部 BingX」可以讀取合約清單

## 注意

本網站只做行情分析與訊號展示，不會自動下單，也不需要 API key。
