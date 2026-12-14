TensoFx V3 — CURRENT PROJECT HANDOVER

Status date: 14 December 2026
Repository: https://github.com/tensonnthambo35-stack/TensoFx-V3
Primary branch: "main"
Current development direction: EURUSD-first initial release

1. Agreed development direction

The initial TensoFx release will support EURUSD only.

Active timeframes:

- M5
- M15
- H1
- H4
- D1

GBPUSD, USDJPY and USDCHF are deferred for future implementation.

The architecture must remain extensible so additional currency pairs can be activated later without redesigning the application.

The priority is now to proceed with development rather than continue repeating the historical multi-pair timestamp investigation.

2. GitHub and deployment decision

The user has decided to work directly on the "main" branch.

- Do not create a feature branch.
- GitHub remains the source of truth.
- Cloudflare is connected to "main".
- Commits to "main" can automatically trigger production deployment.
- Review every replacement carefully before committing.
- Prefer complete file replacements where practical.
- Never claim a change has been committed or deployed without verification.

3. Current infrastructure

Frontend: Existing TensoFx V4 mobile-first interface
Backend: Cloudflare Worker "tensofx-v4"
Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
Source control: GitHub
Broker: TemplerFX
Market data: MT5 Expert Advisor, TensoFxBridge v2.11

Cloudflare database bindings

- "DB" → "tensofx-users" — preserve existing authentication, user, account and paper-trading records.
- "MARKET_DATA" → existing KV namespace.
- "MARKET_DB" → "tensofx_market" — dedicated market-data database.

The new "tensofx_market" database contains two verified tables:

- "market_candles"
- "market_latest_prices"

The new market database was empty at the last verification.

Keep authentication and paper-trading functionality on "DB". Market-data ingestion and retrieval must use "MARKET_DB".

Do not delete, reset or overwrite the existing application database.

4. Timestamp investigation — development decision

The user supplied complete 250-bar EURUSD H4 and D1 historical audit sequences.

The supplied sequences showed:

- Regular four-hour H4 server-time intervals, allowing for market closures.
- Regular 24-hour D1 intervals, allowing for weekends and holidays.
- Consistent current UTC+3 conversion.
- EURUSD D1 and H4 OHLC aggregation consistency for 8 December 2026.

The user also confirmed that GBPUSD, USDJPY and USDCHF were consistent with the +3-hour offset.

Decision: The investigation is sufficiently resolved for development to proceed with EURUSD first. Do not repeatedly request further audit exports or repeat the same investigation unless a new specific inconsistency appears.

Historical caveat: the supplied audit used the current +3-hour offset and does not independently establish every historical broker offset. The old database's historical duplicate timestamp cohorts have not been repaired. Preserve those records and do not bulk-shift timestamps.

5. Current operational state

- MT5 bridge v2.11 previously compiled successfully with zero errors and warnings.
- Earlier live chart synchronisation was verified by the user.
- The MT5 EA is currently stopped.
- No fresh market data is currently being sent.
- The new "tensofx_market" database was empty at the last check.
- GET checks for the four previous instruments returned the expected waiting response, confirming that the Worker could query the new database.
- No EURUSD-only source changes have yet been committed.

The user has chosen not to rotate the previously exposed API key at this stage. Recommend rotation before reconnecting the EA or resuming uploads. Do not repeatedly block code preparation over this decision.

6. Immediate implementation task

Align the application to EURUSD-only operation while preserving future multi-pair support.

Inspect the latest complete versions of these files from GitHub "main" before editing:

1. "mt5/TensoFxBridge.mq5"
2. "assets/analysis-engine.js"
3. "assets/chart-engine.js"
4. "assets/app.js"
5. "assets/analysis-controller.js"
6. "index.html"
7. Any related selectors or instrument configuration files discovered during inspection.

The required changes are:

- Configure the MT5 bridge to transmit EURUSD only.
- Keep all five timeframes.
- Configure the analysis engine to activate EURUSD only.
- Configure chart pair selection for EURUSD in the initial release.
- Align the frontend market list, favourites and watchlist.
- Preserve an extensible instrument configuration for future pairs.
- Keep the Worker market-data backend generic unless a specific change is necessary.

Do not assume previously fetched file contents are still current.

7. Development roadmap

Stage 1 — EURUSD-first configuration

- Align bridge, frontend, chart and analysis engine.
- Review complete replacements before committing.

Stage 2 — Clean market-data ingestion

- Resume the bridge only after configuration and ingestion checks.
- Populate EURUSD M5, M15, H1, H4 and D1 in "tensofx_market".
- Validate candle counts, continuity, timestamps, OHLC and freshness.

Stage 3 — Trading intelligence
Implement and validate:

- Trend and market structure.
- BOS and CHoCH.
- Support and resistance.
- Volatility.
- Trading sessions.
- Candlestick analysis.
- SMC.
- ICT.
- Trendline strategy.
- CRT.

Stage 4 — Setup validation

- Confluence evaluation.
- Early, developing, confirmed, rejected and expired setup states.
- Explicit WAIT handling when evidence is insufficient.

Stage 5 — Automatic paper trading

- Automatically record qualifying confirmed setups.
- Track complete simulated trade lifecycles.
- Measure strategy performance.

Stage 6 — Separate MT5 DEMO execution

- Build a dedicated execution EA.
- Restrict execution to the verified TemplerFX DEMO account.
- Implement mandatory risk controls, duplicate prevention and reconciliation.
- Never add trade execution to the read-only market-data bridge.

Stage 7 — Forward testing

- Compare paper and DEMO execution results independently.
- Measure spread, slippage, drawdown and execution reliability.

8. Permanent development rules

- Preserve working infrastructure.
- Never fabricate market data or trading evidence.
- Never force BUY or SELL decisions.
- Use WAIT when evidence is insufficient.
- Keep market-data collection separate from trade execution.
- Preserve existing database records.
- Never repair historical timestamps using assumptions.
- Review changes before committing to "main".
- Do not claim profitability without adequate testing.

9. Exact next action

Start the next development session by inspecting the latest GitHub "main" source files and preparing the EURUSD-first configuration replacements.

Do not restart the timestamp investigation. Do not create another branch. Proceed with the agreed EURUSD-first implementation.
