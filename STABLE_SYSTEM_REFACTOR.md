# 穩定型交易系統重構說明

## 新檔案結構

```txt
src/
  backtest/
    performance.ts
    regimePerformance.ts
  config/
    stabilityConfig.ts
    strategyConfig.ts
    v2Config.ts
  engine/
    confidenceEngine.ts
    correlationEngine.ts
    marketRegime.ts
    parameterOptimizer.ts
    proSignalEngine.ts
    strategyHealth.ts
    strategyVersioning.ts
  journal/
    auditLog.ts
  paper/
    paperTrading.ts
  risk/
    killSwitch.ts
    liquidityFilter.ts
    newsEventRisk.ts
    positionSizing.ts
    riskEngine.ts
    sessionFilter.ts
  validation/
    dataValidation.ts
```

## 新增模組

- `NewsEventRiskEngine`：重大事件前後封鎖新倉。
- `MarketRegimeEngine`：辨識 Bull / Bear / Sideway / High Volatility / Low Volatility。
- `ConfidenceEngine`：依樣本數、勝率、Profit Factor、Expectancy 與近期表現產生 Confidence Score。
- `CorrelationEngine`：辨識相關幣種群組並限制同方向曝險。
- `PositionSizing`：依 Signal、Risk、Confidence、Regime、Correlation 動態調整風險百分比。
- `StrategyHealthMonitor`：監控 PF、Win Rate、Expectancy、Drawdown、連續虧損。
- `LiquidityFilter`：檢查成交量、Spread、Slippage、預估深度。
- `SessionFilter`：辨識 Asia / London / New York / Off Hours。
- `StrategyVersioning`：記錄 Strategy Version 與 Config Version。
- `ParameterOptimizer`：建立參數候選與驗證要求。
- `DataValidationEngine`：檢查 K 線品質、價格、成交量、時間戳與重複資料。
- `RegimePerformance`：統計不同市場環境績效。
- `PaperTradingGate`：Auto Trading 前的 30 天驗證閘門。
- `KillSwitch`：全域停機，觸發後需人工解除。
- `AuditLog`：每筆訊號、封鎖與風控原因可追蹤。

## 修改檔案

- `src/types/market.ts`：擴充 `EngineSignal`，加入穩定型風控欄位。
- `src/engine/proSignalEngine.ts`：接入所有穩定性模組；Risk / Confidence / Liquidity / Event / Kill Switch 會封鎖交易，但不加入 Signal Score。
- `src/components/AnalysisRunner.tsx`：Dashboard 新增「穩定型風控」區塊。

## 風控流程

1. Strategy Engine 只判斷是否存在交易機會。
2. Data Validation 先檢查 K 線與 API 資料品質。
3. News & Event Risk 檢查重大事件前後禁止新倉。
4. Liquidity Filter 檢查 Spread、Slippage、Depth。
5. Risk Engine 判斷是否允許交易。
6. Confidence Engine 判斷策略信心是否足夠。
7. Correlation Engine 控制同方向相關曝險。
8. Position Sizing 動態計算建議風險百分比。
9. Strategy Health Monitor 檢查策略是否退化。
10. Kill Switch 做最後全域停機判斷。
11. Audit Log 記錄每筆訊號與拒絕原因。

## 回測流程

1. 使用同一套 Strategy Engine 產生訊號。
2. 對每筆歷史訊號記錄 Signal Score、Risk Score、Confidence Score、Market Regime。
3. 計算 Profit Factor、Max Drawdown、Win Rate、Expectancy、Sharpe、Sortino、Calmar、Trade Frequency。
4. 依 Market Regime 分組統計績效。
5. 新增模組必須做 A/B 比較，若未改善 PF、Drawdown 或 Expectancy，不納入正式策略權重。

## Paper Trading 流程

1. Auto Trading 前 Paper Trading 至少連續 30 天。
2. 必須達到 Profit Factor > 1.3。
3. Max Drawdown 必須 < 10%。
4. Expectancy 必須 > 0。
5. Trade Count 必須 >= 50。
6. 無重大執行錯誤。
7. Risk Engine 必須能正常攔截高風險交易。
8. 未達標不得開啟 Auto Trading。

## Dashboard 新增區塊

每個訊號卡新增「穩定型風控」：

- News / Event
- Liquidity
- Session
- Confidence
- Position Size
- Correlation
- Strategy Health
- Kill Switch
- Paper Trading
- Strategy / Config Version

## 尚未完成 TODO

- 串接真實經濟日曆、新聞源與監管事件源。
- 串接真實 Order Book Depth、Funding、Open Interest、大型清算資料。
- 建立持久化 Trade Journal / Audit Log 儲存層。
- 建立真實 Paper Trading 模擬撮合與費率模型。
- 建立完整 Portfolio 層，用真實持倉計算相關曝險。
- 建立完整參數最佳化 UI。
- 建立正式回測資料匯入與結果匯出。
- 建立通知系統，例如 Email、Telegram、Discord。
- Auto Trading 仍保持關閉。

## 測試方式

```bash
tsc -b
vite build
```

本次重構已通過 TypeScript 型別檢查。正式上線前仍需以歷史資料進行回測、樣本外測試、Walk Forward Testing 與 Monte Carlo Simulation。
