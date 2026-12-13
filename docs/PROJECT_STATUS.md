TensoFx V4 — Master Project Status

Repository: "tensonnthambo35-stack/TensoFx-V3"
Production branch: "main"
Backup branch: "v3-foundation" (preserve untouched)
Production Worker: "tensofx-v4"
Worker URL: "https://tensofx-v4.tensonnthambo35.workers.dev"
Last checkpoint: 13 December 2026

This document is the single source of truth for TensoFx V4 development. Update it after every major milestone. Only mark features complete when verified by testing or direct inspection.

---

1. Project objective

Build TensoFx V4 as a mobile-first Forex trading intelligence assistant for TemplerFX MT5.

Core capabilities:

- Live market data.
- Historical candle data.
- Advanced interactive charts.
- Deterministic technical analysis.
- Fundamental and economic-news analysis.
- AI trading assistance.
- Early setup alerts and confirmed trading signals.
- Automated paper trading.
- Trading journal and performance tracking.
- Secure, read-only MT5 connectivity.

TensoFx is an analytical and simulated-trading assistant. It must not place live trades.

The technical analysis engine must determine market evidence using measurable rules. AI should explain verified findings, not invent market structure, signals or confirmations.

The objective is to build a reliable trading intelligence system, not merely a chart display or an indicator collection.

---

2. Infrastructure and architecture

GitHub

- Repository: "tensonnthambo35-stack/TensoFx-V3"
- Production branch: "main"
- Backup branch: "v3-foundation"
- GitHub-to-Cloudflare deployment has been established and user-confirmed.

Cloudflare

- Production Worker: "tensofx-v4"
- Worker URL: "https://tensofx-v4.tensonnthambo35.workers.dev"
- KV namespace: "TENSOFX_MARKET_DATA"
- KV binding: "MARKET_DATA"
- D1 database: "tensofx-users"
- D1 binding: "DB"

Database and authentication

- Better Auth is integrated.
- D1 is configured.
- API authentication is configured.
- "TENSOFX_API_KEY" is stored as a Cloudflare secret.
- Never expose API keys, passwords or secret values in GitHub files.

Deployment configuration

- Wrangler configuration: "wrangler.jsonc"
- Assets directory: "./assets"
- Worker-first routing: "/*"
- Deployment command: "npx wrangler deploy"

Do not modify working infrastructure unnecessarily.

---

3. MT5 bridge and market-data pipeline

Completed and verified

- TemplerFX MT5 connection established.
- "TensoFxBridge.mq5" version 2.00 compiled with zero errors and zero warnings.
- MT5 WebRequest permissions configured.
- API authentication configured.
- Expert Advisor attached to an MT5 chart.
- Successful communication with the Cloudflare Worker confirmed.
- Successful responses included "status:saved" and candle-group information.
- Historical OHLC candle uploads established.
- The bridge is configured for four currency pairs:
  - EURUSD
  - GBPUSD
  - USDJPY
  - USDCHF

Timeframes

- M5
- M15
- H1
- H4
- D1

Historical data configuration

- 250 historical bars per configured timeframe.
- EA timer configured for 5 seconds.
- Candle data is transmitted to Cloudflare for storage and retrieval.

Worker market-data endpoints

- "GET /api/health"
- "GET /api/market-data"
- "POST /api/market-data"
- "GET /api/candles"

The market-data POST endpoint is protected by "TENSOFX_API_KEY".

Important safety rule

The EA is a read-only market-data sender.

Keep MT5 Algo Trading OFF. TensoFx must not place live orders through this bridge.

---

4. Database and authentication

Existing database components

Better Auth tables:

- "user"
- "session"
- "account"
- "verification"

Market-data tables:

- "market_latest_prices"
- "market_candles"

Paper-trading tables:

- "paper_accounts"
- "paper_signals"
- "paper_trades"
- "paper_notifications"

Important database rules

- Do not modify Better Auth tables unnecessarily.
- Inspect existing schemas before any migration.
- Use additive migrations wherever possible.
- Do not recreate existing tables or migrations without checking their current state.
- Preserve existing user accounts and authentication functionality.

Authentication status

Better Auth integration is present.

Remaining verification:

- Registration.
- Login.
- Logout.
- Session persistence.
- Authentication after deployments.

---

5. Frontend and chart development

Frontend

The mobile-first TensoFx V4 interface is established.

Primary frontend files are located in "assets/".

The interface has six main navigation sections:

1. Home
2. Markets
3. Analyst
4. Signals
5. Paper
6. Profile

The frontend includes market-data integration and connection-state handling.

Advanced chart engine

File: "assets/chart-engine.js"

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

Paper trading frontend

File: "assets/paper-engine.js"

The frontend paper-trading settings and interface exist.

However, the frontend paper engine is not yet fully integrated with persistent backend account and trade records.

Automated signal-to-paper-trade execution, realistic simulated execution, position management and performance reporting remain outstanding.

---

6. Product blueprint and design requirements

Primary visual reference: "App preview.pdf"

Other foundational trading references:

- "the-candlestick-trading-bible-(KohanFx.com).pdf"
- "SMC_BY_MPHO.pdf"
- "The ICT Bible V1 - By Ali Khan-1.pdf"
- "Trendline strategy.pdf"

These documents must be consulted when implementing their respective trading methodologies. Preserve their actual terminology and rules. Clearly distinguish source-derived rules from engineering decisions.

Design identity

- Dark navy/black background.
- Muted gold accents.
- White text.
- Mobile-first responsive interface.

Home

- Market sentiment.
- Market movers.
- Best opportunities.
- MT5 connection status.
- Market-data freshness.

Markets

- Currency pairs.
- Watchlists.
- Live prices.
- Advanced charts.
- Market scanners.
- Spread monitoring.

Analyst

- Conversational AI assistant.
- Technical analysis.
- Fundamental analysis.
- Trading methodology explanations.
- Evidence-based market commentary.
- Structured multi-timeframe analysis.

The Analyst interface will be improved into a mobile-first tabbed dashboard.

Planned Analyst dashboard tabs

1. Overview
   - Overall market bias.
   - Current decision.
   - Market and data status.
   - Evidence quality.
   - Summary of verified findings.
2. Trend
   - D1, H4, H1, M15 and M5 trend assessment.
   - Directional alignment.
   - Trend strength and relevant market context where measurable.
   - Conflicting timeframe information.
3. Structure
   - Swing highs and lows.
   - Higher highs and higher lows.
   - Lower highs and lower lows.
   - BOS.
   - CHoCH.
   - Relevant structure evidence.
4. Levels
   - Support and resistance.
   - Key price zones.
   - Verified liquidity-related levels.
   - Relevant price locations.
5. Setups
   - Developing opportunities.
   - Confirmed setups.
   - Entry zone.
   - Stop loss.
   - Take-profit targets.
   - Risk/reward.
   - Invalidation and expiry.
6. Fundamental
   - Economic calendar.
   - Financial news.
   - Currency impact classification.
   - Bullish, bearish or neutral interpretation.
   - Fundamental analysis briefs.

Analyst interface requirements

- Preserve the existing chart and application navigation.
- Use the established dark navy/black and muted gold design identity.
- Tabs must be mobile-friendly and horizontally scrollable where necessary.
- Dashboard values must update when verified analysis data changes.
- Each tab must display actual engine output rather than fabricated findings.
- Unimplemented components must display "NOT YET ANALYSED".
- When no qualifying setup exists, clearly display "NO SETUP FOUND" and "WAIT".
- Evidence details must explain why a finding was identified.
- Keep the conversational Analyst experience where technically compatible with the structured dashboard.

The dashboard is an additional presentation and usability improvement. It does not replace any official technical analysis deliverable.

Signals

- Early setup alerts.
- Confirmed signals.
- Entry zone.
- Stop loss.
- Take profit.
- Risk/reward ratio.
- Timeframe.
- Signal expiry.
- Invalidation conditions.

Paper trading

- Configurable virtual balance.
- Equity.
- Margin.
- Simulated profit/loss.
- Simulated spread, slippage and commissions.
- Position management.
- Automatic closure according to configured rules.
- Trade history.

Profile

- MT5 connection diagnostics.
- Broker information.
- User preferences.
- Risk settings.

Performance centre

- Trading journal.
- Win rate.
- Profit factor.
- Average R.
- Expectancy.
- Maximum drawdown.
- Exposure.
- Strategy and timeframe performance.

Fundamental analysis

- Economic calendar.
- Financial news.
- Currency impact classification.
- Bullish/bearish/neutral news interpretation.
- Fundamental AI briefs.

---

7. Trading analysis architecture

Current development stage: Phase 2 — Technical Analysis and Strategy Modules.

The existing analysis foundation is connected to the chart-data update process and Analyst interface. However, no technical strategy modules are currently registered. The technical analysis stage is therefore still in progress.

The analysis engine must be deterministic, structured, independently testable and explainable.

7.1 Analysis-result schema

A consistent analysis-result schema must support:

- Symbol.
- Timeframe.
- Analysis timestamp.
- Market-data freshness.
- Market context.
- Evidence.
- Directional bias.
- Invalidation conditions.
- Confidence or evidence quality.

The schema must be consistent across all analysis modules.

Each module should return structured findings that can be consumed by the analysis engine, Analyst dashboard, chart annotations and later signal-validation components.

The schema must distinguish between:

- Verified findings.
- Unassessed information.
- Insufficient evidence.
- Conflicting evidence.
- Stale or unavailable data.

Do not treat missing information as a confirmed market condition.

7.2 Phase 2 — Official technical analysis deliverables

All ten deliverables below are mandatory.

1. Market trend and swing structure

- Identify market trend direction.
- Detect swing highs and swing lows.
- Identify higher highs, higher lows, lower highs and lower lows.
- Establish measurable rules for trend classification.
- Support multi-timeframe trend assessment.

2. BOS and CHoCH

- Detect Break of Structure.
- Detect Change of Character.
- Validate the relevant swing levels.
- Distinguish valid structural breaks from unconfirmed movements.
- Return structured evidence and invalidation information.

3. Support and resistance

- Identify relevant support and resistance levels.
- Establish measurable level and zone criteria.
- Evaluate level relevance.
- Provide structured price levels for chart annotations.
- Avoid presenting arbitrary price levels as verified support or resistance.

4. Volatility

- Measure market volatility.
- Classify market conditions using testable rules.
- Identify unusually low or high volatility.
- Provide volatility context for later setup validation.

5. Trading sessions

- Identify relevant trading sessions.
- Account for the configured Africa/Blantyre time zone.
- Determine active sessions and session overlap.
- Distinguish session context from actual market-data freshness.
- Avoid assuming that an active session automatically means a valid trading opportunity.

6. Candlestick patterns

- Identify supported candlestick patterns.
- Define measurable recognition criteria.
- Evaluate candle context.
- Return the pattern name, direction and relevant candle information.
- Avoid treating a pattern alone as a confirmed trade.

7. Smart Money Concepts (SMC)

- Implement the SMC methodology using "SMC_BY_MPHO.pdf".
- Preserve the reference document's actual terminology and rules.
- Make each implemented concept independently testable.
- Record the evidence supporting each finding.

8. ICT concepts

- Implement ICT methodology using "The ICT Bible V1 - By Ali Khan-1.pdf".
- Preserve the reference document's actual terminology and rules.
- Make each implemented concept independently testable.
- Record the evidence supporting each finding.

9. Trendline strategy

- Implement the methodology using "Trendline strategy.pdf".
- Establish measurable trendline construction and validation rules.
- Identify relevant interactions and breaks.
- Return structured evidence and invalidation information.

10. CRT

- Implement the CRT methodology.
- Establish testable rules based on the agreed methodology.
- Identify relevant range conditions and confirmations.
- Return structured findings and invalidation information.

The official ten deliverables must remain visible in project tracking until individually implemented and verified.

7.3 Additional Phase 2 engineering improvements

These improvements are being introduced alongside the official deliverables to make the analysis system more reliable and useful.

They do not replace or reduce the ten official requirements.

A. Market Context Engine

Build the foundational market-context component to consolidate:

- Trend context.
- Market condition.
- Volatility context.
- Trading-session context.
- Multi-timeframe alignment.
- Data-quality information.

The Market Context Engine is the immediate development priority within Phase 2.

It is a foundation for the other modules, not a replacement for them.

B. Multi-timeframe analysis

- Analyse D1, H4, H1, M15 and M5.
- Compare directional alignment.
- Identify conflicts between higher and lower timeframes.
- Display the timeframe responsible for each finding.
- Avoid treating several correlated timeframe observations as independent confirmations.

C. Structured evidence and traceability

Every finding should include relevant information such as:

- Module or methodology name.
- Finding identifier.
- Symbol and timeframe.
- Direction where applicable.
- Price level or relevant candle reference.
- Explanation.
- Evidence strength or quality.
- Detection timestamp.
- Invalidation conditions where applicable.

The engine must be able to explain how a conclusion was reached.

D. Chart-analysis integration

- Display verified swing points.
- Display verified BOS and CHoCH.
- Display support and resistance zones.
- Display relevant strategy annotations.
- Keep chart annotations synchronized with analysis updates.
- Remove or update outdated annotations when the underlying evidence is invalidated.

E. Module testing framework

- Test each strategy module independently.
- Test normal market conditions.
- Test edge cases.
- Test missing and insufficient candle data.
- Test conflicting findings.
- Test stale data.
- Test different timeframes.
- Confirm that invalid inputs cannot create false signals.

F. Data diagnostics and freshness improvements

- Distinguish MT5 connection status from historical chart availability.
- Distinguish Worker receipt time from candle formation time.
- Validate latest candle timestamps.
- Detect stale or incomplete candle data.
- Clearly identify market closure.
- Prevent historical candles from being presented as live market confirmation.

G. Analyst dashboard integration

- Connect each tab to its corresponding analysis output.
- Display meaningful empty states for unfinished modules.
- Keep evidence and decision information synchronized.
- Maintain mobile usability.
- Preserve the existing application functionality.

H. Methodology traceability

- Keep the uploaded trading reference documents as the foundation for their respective methodologies.
- Record which methodology and rules support each implemented finding.
- Separate source-derived trading rules from engineering decisions.
- Do not silently replace a reference methodology with generic trading assumptions.

7.4 Phase 2 completion criteria

Phase 2 will only be considered complete when:

1. The consistent analysis-result schema is established and verified.
2. All ten official technical analysis deliverables are implemented.
3. Each module can be independently tested.
4. Modules return consistent structured results.
5. Evidence can be traced to the relevant module.
6. Data freshness and market status are handled safely.
7. Verified findings can be displayed in the Analyst dashboard.
8. Relevant findings can be represented through chart annotations.
9. Conflicting or insufficient evidence does not generate forced trading decisions.
10. The Phase 2 implementation and tests are documented in GitHub.

A module must not be marked complete simply because its interface or placeholder exists.

---

8. Later development phases

Phase 3: Confluence and validation

- Evaluate the quality of evidence.
- Detect conflicting evidence.
- Evaluate market location.
- Check data freshness.
- Define invalidation.
- Evaluate risk/reward.
- Avoid counting correlated concepts as independent confirmations.

Weak or conflicting evidence must produce WAIT rather than a forced signal.

Phase 4: AI analyst

AI should explain the analysis engine's verified findings.

It must:

- Explain market structure.
- Explain why a setup qualifies or fails.
- Identify missing confirmations.
- Explain invalidation.
- Provide educational feedback.

AI must not invent technical evidence or override the deterministic analysis engine.

Phase 5: Signals and alerts

Support:

- Early setup alerts.
- Confirmed signals.
- Signal invalidation.
- Signal expiry.
- Entry, stop-loss and take-profit levels.

Early setup alerts must remain distinct from confirmed signals.

Phase 6: Automated paper trading

Only qualifying confirmed signals may automatically open simulated trades.

Early setup alerts must not automatically open paper trades.

Implement realistic execution assumptions, position management and persistent trade records.

Phase 7: Notifications

- In-app notifications.
- Mobile notifications where technically feasible.
- Signal updates.
- Invalidation alerts.
- Paper-trade events.

Phase 8: Performance evaluation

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

9. User preferences and operating constraints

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

Development constraints

- The user primarily works from an Android phone.
- Provide complete replacement files rather than partial code patches.
- Avoid unnecessary paid Agent Runner usage.
- Prefer the established GitHub-to-Cloudflare deployment workflow.
- Keep changes manageable and verify them before proceeding.

---

10. Security and development rules

- Never expose API keys, passwords or secret values.
- Keep credentials in protected Cloudflare secrets.
- Keep the "v3-foundation" backup branch untouched.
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

Development workflow

For every source-file replacement:

1. Fetch the latest complete file from GitHub.
2. Inspect the entire file.
3. Prepare a complete replacement.
4. Preserve existing working functionality.
5. Provide the exact filename and copy-ready commit message.
6. The user replaces the entire file and commits manually.
7. Verify the resulting commit before continuing.
8. Test the change where technically possible.
9. Update the project status after a major verified milestone.

---

11. New conversation handover protocol

Whenever development continues in a new conversation:

1. Read "docs/PROJECT_STATUS.md" from the repository's "main" branch.
2. Inspect the latest GitHub commit.
3. Check the current production deployment when necessary.
4. Identify the exact next unfinished task.
5. Inspect relevant existing source files before changing them.
6. Consult the uploaded foundational documents when implementing their trading methodologies.
7. Preserve completed functionality.
8. Do not restart the project or repeat completed work without a technical reason.
9. Keep the official phase deliverables and additional improvements separately tracked.
10. Update this document after each major verified milestone.

The project status document is the authoritative handover record. Do not rely solely on conversation history when the current GitHub state can be inspected.

---

12. Current project checkpoint

Completed milestones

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
- Analysis engine foundation implemented.
- Chart-to-analysis update integration established.
- Analysis controller connected to the Analyst interface.
- Analyst report formatting and timestamp display improved.
- Insufficient evidence correctly defaults to NEUTRAL / WAIT.

Existing analysis foundation

The following files are part of the current analysis foundation:

- "assets/analysis-engine.js"
- "assets/analysis-controller.js"
- "assets/chart-engine.js"

The analysis engine currently provides the foundation for:

- Candle validation.
- Data freshness assessment.
- Market-session assessment.
- Strategy-module registration.
- Structured analysis results.
- Evidence and warning reporting.

The chart engine publishes candle updates for analysis.

The analysis controller receives updates, runs the engine and publishes the latest analysis to the application.

Current limitation:

- No technical strategy modules are registered yet.
- Trend, structure, volatility and other technical strategy findings are not yet fully implemented.
- The current neutral result is not proof that the market has no directional trend; it reflects the absence of registered technical analysis evidence.

Outstanding work

- Complete authentication testing.
- Complete live-market freshness validation.
- Verify all six frontend sections in production.
- Complete Phase 2 analysis-result schema validation.
- Build the Market Context Engine.
- Implement and test the ten official Phase 2 deliverables.
- Build the six-tab Analyst dashboard.
- Integrate structured analysis evidence with chart annotations.
- Complete multi-timeframe analysis.
- Build signal validation and confluence.
- Integrate the AI analyst.
- Complete persistent paper-trading integration.
- Implement notifications.
- Build the performance centre.
- Complete PWA installation and mobile optimisation.

---

13. Immediate next development objective

PHASE 2 — TECHNICAL ANALYSIS AND STRATEGY MODULES

Immediate task: Market Context Engine foundation

The chart foundation, historical candle pipeline and chart-to-analysis integration are established.

Do not rebuild the chart, infrastructure or existing analysis foundation without a technical reason.

The next development sequence is:

1. Inspect the current "docs/PROJECT_STATUS.md", latest GitHub commit and relevant complete source files.
2. Inspect the analysis engine's existing result schema and module-registration architecture.
3. Validate and finalise the consistent analysis-result schema.
4. Implement the Market Context Engine as the first foundational analysis component.
5. Include trend context, volatility, market condition and session context using measurable rules.
6. Integrate its verified results into the Analyst dashboard.
7. Build the remaining official Phase 2 modules independently and in a testable sequence.
8. Add the additional improvements without dropping any official deliverable.
9. Verify each milestone and update this document.

Permanent analysis rules

- No invented market evidence.
- No forced BUY or SELL decisions.
- Insufficient or conflicting evidence means WAIT.
- Historical candles must never be presented as live confirmation.
- Each module must be independently testable.
- A displayed finding must be traceable to its source module.
- A dashboard placeholder is not an implemented analysis feature.
- A strategy is not considered reliable or profitable without adequate testing.

Final objective: Build one integrated, deterministic, explainable and testable trading intelligence system that identifies qualifying market opportunities and confidently returns WAIT when evidence is insufficient.

Continue developing the existing TensoFx V4 implementation. Preserve the existing infrastructure and completed functionality.
