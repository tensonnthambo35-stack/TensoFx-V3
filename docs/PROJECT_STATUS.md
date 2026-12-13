# TensoFx V4 — Master Project Status

Repository: tensonnthambo35-stack/TensoFx-V3
Production branch: main
Backup branch: v3-foundation (preserve untouched)
Production Worker: tensofx-v4
Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
Last checkpoint: 13 December 2026

This document is the single source of truth for TensoFx V4 development. Update it after every major milestone. Only mark features complete when verified by testing or direct inspection.

---

## 1. Project objective

Build TensoFx V4 as a mobile-first Forex trading intelligence assistant for TemplerFX MT5.

Core capabilities:

- Live market data.
- Historical candle data.
- Advanced interactive charts.
- Technical analysis.
- Fundamental and economic-news analysis.
- AI trading assistance.
- Early setup alerts and confirmed trading signals.
- Automated paper trading.
- Trading journal and performance tracking.
- Secure, read-only MT5 connectivity.

TensoFx is currently an analytical and simulated-trading assistant. It must not place live trades.

The technical analysis engine must determine market evidence using measurable rules. AI should explain verified findings, not invent market structure, signals or confirmations.

---

## 2. Infrastructure and architecture

### GitHub

- Repository: `tensonnthambo35-stack/TensoFx-V3`
- Production branch: `main`
- Backup branch: `v3-foundation`
- GitHub-to-Cloudflare deployment has been established and user-confirmed.

### Cloudflare

- Production Worker: `tensofx-v4`
- Worker URL: `https://tensofx-v4.tensonnthambo35.workers.dev`
- KV namespace: `TENSOFX_MARKET_DATA`
- KV binding: `MARKET_DATA`
- D1 database: `tensofx-users`
- D1 binding: `DB`

### Database and authentication

- Better Auth is integrated.
- D1 is configured.
- API authentication is configured.
- `TENSOFX_API_KEY` is stored as a Cloudflare secret.
- Never expose API keys, passwords or secret values in GitHub files.

### Deployment configuration

- Wrangler configuration: `wrangler.jsonc`
- Assets directory: `./assets`
- Worker-first routing: `/*`
- Deployment command: `npx wrangler deploy`

Do not modify working infrastructure unnecessarily.

---

## 3. MT5 bridge and market-data pipeline

### Completed and verified

- TemplerFX MT5 connection established.
- `TensoFxBridge.mq5` version 2.00 compiled with zero errors and zero warnings.
- MT5 WebRequest permissions configured.
- API authentication configured.
- Expert Advisor attached to an MT5 chart.
- Successful communication with the Cloudflare Worker confirmed.
- Successful responses included `status:saved` and candle-group information.
- Historical OHLC candle uploads established.
- The bridge is configured for four currency pairs:

  - EURUSD
  - GBPUSD
  - USDJPY
  - USDCHF

### Timeframes

- M5
- M15
- H1
- H4
- D1

### Historical data configuration

- 250 historical bars per configured timeframe.
- EA timer configured for 5 seconds.
- Candle data is transmitted to Cloudflare for storage and retrieval.

### Worker market-data endpoints

- `GET /api/health`
- `GET /api/market-data`
- `POST /api/market-data`
- `GET /api/candles`

The market-data POST endpoint is protected by `TENSOFX_API_KEY`.

### Important safety rule

The EA is a read-only market-data sender.

Keep MT5 Algo Trading OFF. TensoFx must not place live orders through this bridge.

---

## 4. Database and authentication

### Existing database components

Better Auth tables:

- `user`
- `session`
- `account`
- `verification`

Market-data tables:

- `market_latest_prices`
- `market_candles`

Paper-trading tables:

- `paper_accounts`
- `paper_signals`
- `paper_trades`
- `paper_notifications`

### Important database rules

- Do not modify Better Auth tables unnecessarily.
- Inspect existing schemas before any migration.
- Use additive migrations wherever possible.
- Do not recreate existing tables or migrations without checking their current state.
- Preserve existing user accounts and authentication functionality.

### Authentication status

Better Auth integration is present.

Remaining verification:

- Registration.
- Login.
- Logout.
- Session persistence.
- Authentication after deployments.

---

## 5. Frontend and chart development

### Frontend

The mobile-first TensoFx V4 interface is established.

Primary frontend files are located in `assets/`.

The interface has six main navigation sections:

1. Home
2. Markets
3. Analyst
4. Signals
5. Paper
6. Profile

The frontend includes market-data integration and connection-state handling.

### Advanced chart engine

File: `assets/chart-engine.js`

The advanced chart foundation has been implemented and the user confirmed that the chart is working as expected.

Completed chart capabilities include:

- Currency-pair selection.
- M5, M15, H1, H4 and D1 timeframes.
- Historical candle rendering.
- Horizontal panning.
- Vertical panning.
- Zooming.
- Expanded chart view.
- Annotation rendering.

Chart annotations must be based on structured evidence from the analysis engine. Never fabricate annotations or display unverified trading signals.

### Paper trading frontend

File: `assets/paper-engine.js`

The frontend paper-trading settings and interface exist.

However, the frontend paper engine is not yet fully integrated with persistent backend account and trade records.

Automated signal-to-paper-trade execution, realistic simulated execution, position management and performance reporting remain outstanding.

---

## 6. Product blueprint and design requirements

Primary visual reference: `App preview.pdf`

Other foundational trading references:

- `the-candlestick-trading-bible-(KohanFx.com).pdf`
- `SMC_BY_MPHO.pdf`
- `The ICT Bible V1 - By Ali Khan-1.pdf`
- `Trendline strategy.pdf`

These documents must be consulted when implementing their respective trading methodologies. Preserve their actual terminology and rules. Clearly distinguish source-derived rules from engineering decisions.

### Design identity

- Dark navy/black background.
- Muted gold accents.
- White text.
- Mobile-first responsive interface.

### Home

- Market sentiment.
- Market movers.
- Best opportunities.
- MT5 connection status.
- Market-data freshness.

### Markets

- Currency pairs.
- Watchlists.
- Live prices.
- Advanced charts.
- Market scanners.
- Spread monitoring.

### Analyst

- Conversational AI assistant.
- Technical analysis.
- Fundamental analysis.
- Trading methodology explanations.
- Evidence-based market commentary.

### Signals

- Early setup alerts.
- Confirmed signals.
- Entry zone.
- Stop loss.
- Take profit.
- Risk/reward ratio.
- Timeframe.
- Signal expiry.
- Invalidation conditions.

### Paper trading

- Configurable virtual balance.
- Equity.
- Margin.
- Simulated profit/loss.
- Simulated spread, slippage and commissions.
- Position management.
- Automatic closure according to configured rules.
- Trade history.

### Profile

- MT5 connection diagnostics.
- Broker information.
- User preferences.
- Risk settings.

### Performance centre

- Trading journal.
- Win rate.
- Profit factor.
- Average R.
- Expectancy.
- Maximum drawdown.
- Exposure.
- Strategy and timeframe performance.

### Fundamental analysis

- Economic calendar.
- Financial news.
- Currency impact classification.
- Bullish/bearish/neutral news interpretation.
- Fundamental AI briefs.

---

## 7. Trading analysis architecture

Current next development stage: Phase 2 — Technical Analysis and Strategy Modules.

The analysis engine must be deterministic, structured and testable.

### Phase 2: Technical analysis

First establish a consistent analysis-result schema containing:

- Symbol.
- Timeframe.
- Analysis timestamp.
- Market-data freshness.
- Market context.
- Evidence.
- Directional bias.
- Invalidation conditions.
- Confidence or evidence quality.

Then implement the analysis components in independently testable modules:

1. Market trend and swing structure.
2. BOS and CHoCH.
3. Support and resistance.
4. Volatility.
5. Trading sessions.
6. Candlestick patterns.
7. Smart Money Concepts (SMC).
8. ICT concepts.
9. Trendline strategy.
10. CRT.

The uploaded reference documents must guide the implementation of the respective methodologies.

### Phase 3: Confluence and validation

- Evaluate the quality of evidence.
- Detect conflicting evidence.
- Evaluate market location.
- Check data freshness.
- Define invalidation.
- Evaluate risk/reward.
- Avoid counting correlated concepts as independent confirmations.

Weak or conflicting evidence must produce WAIT rather than a forced signal.

### Phase 4: AI analyst

AI should explain the analysis engine's verified findings.

It must:

- Explain market structure.
- Explain why a setup qualifies or fails.
- Identify missing confirmations.
- Explain invalidation.
- Provide educational feedback.

AI must not invent technical evidence or override the deterministic analysis engine.

### Phase 5: Signals and alerts

Support:

- Early setup alerts.
- Confirmed signals.
- Signal invalidation.
- Signal expiry.
- Entry, stop-loss and take-profit levels.

Early setup alerts must remain distinct from confirmed signals.

### Phase 6: Automated paper trading

Only qualifying confirmed signals may automatically open simulated trades.

Early setup alerts must not automatically open paper trades.

Implement realistic execution assumptions, position management and persistent trade records.

### Phase 7: Notifications

- In-app notifications.
- Mobile notifications where technically feasible.
- Signal updates.
- Invalidation alerts.
- Paper-trade events.

### Phase 8: Performance evaluation

Measure:

- Win rate.
- Profit factor.
- Expectancy.
- Average R.
- Maximum drawdown.
- Trading costs.
- Strategy performance.
- Pair performance.
- Timeframe performance.
- Out-of-sample results.

No strategy should be described as profitable or reliable without adequate testing.

---

## 8. User preferences and operating constraints

- Platform: Mobile-first web application.
- Broker: TemplerFX.
- Trading platform: MT5.
- Trading styles: Scalping and intraday.
- Main instruments: EURUSD, GBPUSD, USDJPY and USDCHF.
- Early setup alerts are required.
- Confirmed signals are required.
- Qualifying confirmed signals should be paper-traded automatically.
- Virtual balance should be configurable.
- CRT must be included.
- Economic news should be analysed for likely currency impact.
- No live trade execution at this development stage.

Do not encode personal risk rules or position-sizing preferences without explicit confirmation.

---

## 9. Security and development rules

- Never expose API keys, passwords or secret values.
- Keep credentials in protected Cloudflare secrets.
- Keep the `v3-foundation` backup branch untouched.
- Preserve working features when adding new ones.
- Inspect existing source files before replacing them.
- Fetch the latest complete source before preparing a replacement.
- Do not provide partial code patches when a complete replacement is required.
- Make controlled changes and test them.
- Avoid unnecessary paid Agent Runner usage.
- Prefer the established GitHub-to-Cloudflare deployment workflow.
- Do not claim deployment success without verification.
- Do not introduce live trading execution.
- Update this document after every major verified milestone.

---

## 10. New conversation handover protocol

Whenever development continues in a new conversation:

1. Read `docs/PROJECT_STATUS.md` from the repository's `main` branch.
2. Inspect the latest GitHub commit.
3. Check the current production deployment when necessary.
4. Identify the exact next unfinished task.
5. Inspect relevant existing source files before changing them.
6. Consult the uploaded foundational documents when implementing their trading methodologies.
7. Preserve completed functionality.
8. Do not restart the project or repeat completed work without a technical reason.
9. Update this document after each major verified milestone.

### File-editing workflow

For every source-file replacement:

1. Fetch the latest complete file from GitHub.
2. Inspect the entire file.
3. Prepare a complete replacement.
4. Preserve existing working functionality.
5. Provide the exact filename and commit message.
6. The user replaces the entire file and commits manually.
7. Verify the resulting commit before continuing.

---

## 11. Current project checkpoint

### Completed milestones

- TensoFx V4 foundation established.
- Cloudflare Worker deployed.
- KV and D1 configured.
- Better Auth integration established.
- MT5 read-only bridge implemented.
- Historical OHLC candle transmission established.
- Market-data endpoints implemented.
- Four currency pairs configured.
- Five chart timeframes configured.
- Advanced chart foundation completed.
- Chart interaction and rendering confirmed by the user.
- Paper-trading frontend foundation established.
- Paper-trading backend tables and endpoints established.

### Outstanding work

- Complete authentication testing.
- Complete live-market freshness validation.
- Verify all six frontend sections in production.
- Build the deterministic technical analysis engine.
- Implement and test the individual trading methodology modules.
- Integrate structured analysis evidence with chart annotations.
- Build signal validation and confluence.
- Integrate the AI analyst.
- Complete persistent paper-trading integration.
- Implement notifications.
- Build the performance centre.
- Complete PWA installation and mobile optimisation.

---

## 12. Immediate next development objective

**PHASE 2 — TECHNICAL ANALYSIS AND STRATEGY MODULES**

The chart foundation and historical candle pipeline are established. The next task is not to rebuild the chart or restart the infrastructure.

Begin by inspecting the current chart engine, market-data structures, candle API and uploaded trading reference documents.

Then define the analysis-result schema and build the deterministic technical analysis foundation.

Develop each methodology as an independently testable module before combining evidence into signal validation.

The objective is a reliable, explainable analysis engine that can identify valid setups and confidently return WAIT when evidence is insufficient.

Continue developing the existing TensoFx V4 implementation.
