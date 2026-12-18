# TensoFx V3 — Complete Project Status & Development Handover

**Status date:** 17 December 2026  
**Repository:** `tensonnthambo35-stack/TensoFx-V3`  
**Primary branch:** `main`  
**Project:** TensoFx — Mobile-first Forex Trading Intelligence Assistant  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Hosting/backend:** Cloudflare Workers  
**Development objective:** Zero-budget implementation wherever practical  
**Current development stage:** Historical and Multi-Timeframe Intelligence Foundation

---

# 1. Project Purpose and Vision

TensoFx is a mobile-first Forex Trading Intelligence and Autonomous Trading System.

Its purpose is to:

- Receive, validate and preserve broker market data.
- Analyse market structure and market conditions.
- Interpret candlestick behaviour and price action.
- Evaluate independent trading methodologies.
- Identify and explain potential trading opportunities.
- Maintain historical market evidence and its lifecycle.
- Display relevant chart evidence and annotations.
- Apply deterministic risk controls.
- Simulate trades through Paper.
- Eventually execute trades through a separate MT5 DEMO adapter.

The initial instrument is EURUSD, with five supported timeframes:

- M5
- M15
- H1
- H4
- D1

The system must eventually become capable of identifying opportunities through different methodologies without depending on one strategy to validate another.

**Core principle:** TensoFx must never force BUY or SELL. WAIT is a valid decision whenever evidence, freshness, confirmation or risk conditions are insufficient.

A detected concept is not automatically a qualified setup. A qualified setup is not automatically a confirmed entry.

No real-money execution is authorised.

## 1.1 Long-term objective

The intended system is not merely a candlestick dashboard or a chatbot that gives trading opinions.

It is an integrated intelligence platform consisting of:

1. Reliable market-data collection.
2. Foundational price-action and market interpretation.
3. Independent strategy engines.
4. Durable historical evidence.
5. Shared multi-timeframe analysis.
6. Central opportunity evaluation.
7. Deterministic risk management.
8. Paper trading and performance evaluation.
9. A separate DEMO execution environment.

Each component must have a clearly defined responsibility and interface.

---

# 2. Infrastructure and Development Environment

## 2.1 Repository and deployment

- GitHub repository: `tensonnthambo35-stack/TensoFx-V3`
- Primary branch: `main`
- Configured Cloudflare Worker: `tensofx-v4`
- Worker URL: `https://tensofx-v4.tensonnthambo35.workers.dev`
- Frontend: repository `assets/` directory
- Market-data source: MT5 Expert Advisor
- Broker: TemplerFX

Netlify Agent Runner credits are exhausted. Development must not depend on paid agent credits.

GitHub and Cloudflare remain the preferred low-cost development and hosting route.

GitHub `main` is expected to trigger the configured Cloudflare deployment integration. Each deployment must be verified before it is described as successful.

## 2.2 Cloudflare bindings

The repository configuration identifies:

- `DB`: authentication, users, accounts and Paper records.
- `MARKET_DB`: market candles, prices and historical evidence.
- `MARKET_DATA`: market-data storage/cache.

Existing databases, authentication and user records must be preserved.

These are repository configuration findings. They are not a fresh verification of the live Cloudflare dashboard.

## 2.3 User's development PC

- Windows 10, 64-bit.
- Intel Core i5-2450M, 2.50 GHz.
- 4 GB RAM.
- Intel HD Graphics 3000.
- Traditional HDD.

Development should remain lightweight. Python is not a mandatory dependency for the initial system or MT5 bridge.

## 2.4 Development budget

The project should prioritise:

- Free hosting tiers.
- Free database allowances.
- GitHub-based source control.
- Lightweight frontend technologies.
- Existing Cloudflare infrastructure.
- No dependency on paid AI coding agents.

Any proposed external service must be assessed for free-tier limitations, deployment requirements and long-term sustainability before adoption.

---

# 3. Architecture and Safety Decisions

## 3.1 Shared intelligence architecture

Paper and DEMO must use one shared intelligence and risk engine.

Only their execution adapters and account records are separate.

The same analytical decision should not be independently recalculated using incompatible logic for Paper and DEMO.

## 3.2 Execution environments

1. **Paper:** Simulated execution and performance testing.
2. **DEMO:** Broker execution through a separate MQL5 EA.
3. **LIVE:** Future consideration only after sustained evaluation and explicit authorisation.

The existing MT5 Bridge is read-only market-data infrastructure. It must not be converted into an order-execution EA.

## 3.3 Risk and safety principles

- No martingale.
- No forced trading.
- No fresh entry confirmation from stale or unknown data.
- No duplicate orders.
- No mixing Paper, DEMO and LIVE account records.
- Existing positions must remain manageable during new-entry lockouts.
- AI must never bypass deterministic risk controls.
- Historical evidence must not be presented as live confirmation.
- Uncertain execution states must be reconciled before retrying an order.

The agreed Paper risk rules include:

- A lockout after three consecutive losses.
- An independent daily loss limit.
- Continued market scanning during a new-entry lockout.
- Continued management of existing positions during a lockout.

See `docs/PAPER_TRADING_RISK_RULES.md`.

## 3.4 Execution authorisation

No real-money order execution is authorised.

The MT5 DEMO adapter must remain a separate future development stage. It cannot be introduced merely because the analytical engine identifies an opportunity.

Paper validation, account verification, reconciliation, duplicate prevention and protective-order handling must precede DEMO forward testing.

---

# 4. Market-Data Architecture

## 4.1 Existing endpoints

The current market-data architecture includes:

- `POST /api/market-data` — authenticated live-data upload.
- `POST /api/history-candles` — authenticated historical-candle upload.
- `GET /api/candles` — read-only historical candle retrieval.

Historical uploads must never update the latest live bid/ask snapshot.

The system must distinguish:

- A fresh market tick.
- A recent Worker heartbeat.
- Historical candle availability.
- A disconnected MT5 terminal.
- A closed Forex market.
- An unknown or invalid timestamp.

A recent Worker heartbeat does not prove that the underlying broker tick is fresh.

## 4.2 MT5 Bridge

The current bridge is read-only market-data infrastructure.

Its responsibilities include:

- Retrieving broker candles.
- Historical backfill.
- Uploading missing historical candles.
- Sending live market updates.
- Supporting the five configured timeframes.

It does not execute orders.

The bridge's historical backfill implementation was inspected at source level:

- It retrieves the most recent configured history window for each timeframe.
- It compares broker candle timestamps against stored candle timestamps.
- Missing candles are uploaded in batches.
- The Worker uses a uniqueness key based on symbol, timeframe and bar time.
- Existing candles at the same key are updated through UPSERT behaviour rather than inserted as duplicate rows.
- Historical uploads use a separate endpoint and do not update the latest live bid/ask snapshot.

The recorded MT5 Bridge version is 3.10.

These findings are source-verified, not proof that every possible broker or database failure scenario has been runtime-tested.

## 4.3 Historical backfill targets

The bridge's configured targets were recorded as:

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |

The bridge retrieves missing candles in batches of 500.

Do not rewrite the working bridge without a verified defect and a complete dependency review.

---

# 5. Historical Candle Database Verification

**Status: PREVIOUS DATABASE AUDIT RECORDED; FRESH QUERY REQUIRED FOR CURRENT TOTALS**

The previous database inspection recorded the `market_candles` table with the following columns:

- `symbol`
- `timeframe`
- `bar_time`
- `open`
- `high`
- `low`
- `close`
- `tick_volume`
- `spread`
- `real_volume`
- `updated_at`

The composite primary key is:

`(symbol, timeframe, bar_time)`

The lookup index is:

`idx_market_candles_lookup` on `(symbol, timeframe, bar_time DESC)`.

## 5.1 Previously recorded EURUSD database results

| Timeframe | Candle count | Recorded date range |
|---|---:|---|
| M5 | 2,635 | 4–17 Dec 2026 |
| M15 | 2,212 | 16 Nov–17 Dec 2026 |
| H1 | 1,553 | 17 Sep–17 Dec 2026 |
| H4 | 1,014 | 24 Apr–17 Dec 2026 |
| D1 | 1,002 | 12 Feb 2023–16 Dec 2026 |

At that inspection:

- Candle counts matched distinct timestamps.
- Zero invalid OHLC rows were found.
- Gaps were examined, including normal Forex weekend closures and isolated intraday gaps.
- Historical persistence used the symbol/timeframe/bar-time uniqueness key.
- Worker UPSERT behaviour prevented duplicate rows at the same key.

These are previous audit results. They are not guaranteed current database totals or proof of complete historical continuity.

A candle count alone does not prove historical completeness.

## 5.2 Further database verification

Future audits must verify:

- Candle counts.
- Distinct timestamp counts.
- Duplicate timestamps.
- Invalid OHLC relationships.
- Missing expected candles.
- Weekend and market-closure gaps.
- Historical upload behaviour.
- Live snapshot separation.
- Timestamp conventions.
- Continuity across all supported timeframes.

Do not bulk-shift existing timestamps based on assumptions.

---

# 6. Historical Timestamp Audit

**Status: CSV INSPECTED; BROKER TIMEZONE/DST VALIDATION PENDING**

The uploaded `TensoFx_History_Time_Audit.csv` was inspected.

Previously recorded findings:

- 500 rows inspected.
- 250 H4 candles.
- 250 D1 candles.
- All rows used a recorded offset of 10,800 seconds.
- Candidate UTC timestamps matched the arithmetic conversion of server time minus three hours.
- No duplicate timestamps were found within either timeframe.
- No invalid OHLC rows were found.
- Larger observed gaps were consistent with market closures, but did not independently establish historical completeness.

The current MT5 bridge calculates the server UTC offset during EA initialization and applies that offset when converting candle timestamps.

Further investigation is required to establish whether the broker's historical timezone and daylight-saving behaviour permits one fixed offset to be applied across the entire historical dataset.

**Permanent safeguard:** Do not bulk-shift existing database timestamps based on an assumed timezone correction. Establish the timestamp convention first and preserve original source information.

---

# 7. Historical Evidence Database

**Status: MIGRATION APPLIED; INITIAL LIFECYCLE TEST RECORDED**

Migration:

`migrations/0001_historical_evidence.sql`

was previously applied to `MARKET_DB`.

Created tables:

- `market_evidence`
- `market_evidence_events`

Six supporting indexes were also created.

## 7.1 Previously recorded archive

The previous archive inspection recorded 129 evidence records:

| Status | Records |
|---|---:|
| DETECTED | 72 |
| CANDIDATE | 25 |
| FULLY_MITIGATED | 21 |
| QUALIFIED | 7 |
| PARTIALLY_MITIGATED | 2 |
| MIDPOINT_REACHED | 2 |

## 7.2 Initial lifecycle test

One FVG lifecycle was tested:

- One DETECTED event was recorded.
- One STATUS_CHANGED event was recorded.
- Repeated analysis did not create a duplicate record.
- Repeated analysis did not reset the original detection or transition timestamps.

This is an initial lifecycle test. It does not establish that every evidence type or lifecycle transition has been validated.

## 7.3 Known limitations

1. Evidence source-candle references currently represent timestamp roles rather than validated candle records.
2. Evidence writes and event inserts are separate database operations, not one transaction.
3. `GET /api/evidence` supports filters but is capped at 200 records.
4. Evidence retrieval does not yet provide cursor pagination.
5. Evidence retrieval does not yet provide price-range relevance filtering.
6. Historical evidence is an archive of observations, not automatically a live signal or entry confirmation.
7. The archive has no automatic expiry or deletion.

## 7.4 Required future evidence architecture

Historical evidence should eventually preserve:

- Stable evidence identity.
- Evidence type.
- Source strategy.
- Source timeframe.
- Detection timestamp.
- Source candle references.
- Price boundaries.
- Lifecycle.
- Mitigation state.
- Invalidation information.
- Relationship to current price.
- Historical relevance.
- Relationship to qualified setups where applicable.

Repeated analysis must not create duplicate evidence or reset original lifecycle timestamps.

Historical evidence must remain distinguishable from current market confirmation.

---

# 8. Implemented Source Components

## 8.1 Application connection-state handling

**File:** `assets/core/app.js`

Implemented connection-state publication, including:

- Connection state.
- Last tick time.
- Tick age.
- Worker receipt age.
- Market status.
- Observation time.
- Live eligibility.

The connection state is passed into the analysis workflow.

## 8.2 Analysis controller

**File:** `assets/core/analysis-controller.js`

The controller coordinates candle updates, analysis execution and publication.

Implemented handling includes:

- Connection-state updates.
- Candle retrieval errors.
- Browser offline/online events.
- Interruption tracking.
- Recovery only after new candle analysis.

It retains the connection context needed by the analysis engine.

However, the current controller still listens to `tensofx:candles-updated` and passes chart candles into analysis.

This means analysis remains coupled to chart candle updates.

## 8.3 Analysis engine

**File:** `assets/engines/analysis-engine.js`

Implemented safeguards include:

- Live-tick freshness validation.
- Worker receipt-time validation.
- Observation-time validation.
- Market-open eligibility.
- Strategy execution restrictions when data is stale or unavailable.

Current freshness requirements include:

- Live tick age: maximum 300 seconds.
- Worker receipt age: maximum 180 seconds.
- Observation age: maximum 30 seconds.

Historical context may remain available when live analysis is ineligible.

The `maxCandles` setting is a processing or validation ceiling. It does not independently retrieve the historical datasets required for multi-timeframe analysis.

## 8.4 Chart engine

**File:** `assets/core/chart-engine.js`  
**Recorded version:** 2.0.0

Implemented capabilities:

- EURUSD candlestick chart.
- Five supported timeframes.
- Zoom and pan.
- Tick-volume display.
- Shared annotation rendering.
- Candle retrieval error handling.
- Retention of existing candle data during temporary API/network interruptions.
- Clearing old candle data when the instrument changes.

The current chart initially retrieves 250 candles.

Approximately 100 candles are initially displayed.

The current pan implementation only navigates within candles already loaded.

Progressive history loading is not yet integrated.

## 8.5 Chart annotation display controller

**File:** `assets/core/chart-annotation-display.js`  
**Recorded version:** 1.3.1

Implemented behaviour includes:

- Setup-related annotation filtering.
- Explicit setup association.
- Historical annotation retention.
- Lifecycle preservation.
- Stale annotation handling.
- Recovery after fresh analysis.

Historical annotations must never be treated as fresh entry confirmation.

## 8.6 SMC strategy

**File:** `assets/strategies/smc.js`  
**Recorded version:** 1.2.2

Current analytical capabilities include:

- Swing structure.
- HH, HL, LH and LL.
- BOS and local CHoCH.
- Equal highs and equal lows.
- Liquidity sweeps.
- Fair Value Gaps.
- FVG mitigation lifecycle.
- Cautious Order Block candidates.
- Developing setups.
- Structured chart annotations.
- Explicit primary and supporting evidence associations.

The existence of these capabilities does not mean that the complete SMC methodology has been validated.

The implementation currently excludes the newest supplied candle and requires right-side confirmation for swing points.

Do not infer higher-timeframe confirmation from the same timeframe.

## 8.7 Market Context Engine

**File:** `assets/engines/market-context-engine.js`

Provides supporting market context, including:

- Trend.
- ATR-based volatility.
- Swing structure.
- BOS and CHoCH.
- Basic liquidity observations.
- Dealing range.
- Premium/discount context.

Market context must not independently force a BUY or SELL decision.

---

# 9. Independent Market-Data Repository

**Status: FILE EXISTS; APPLICATION INTEGRATION INCOMPLETE**

The repository file exists:

`assets/core/market-data-repository.js`

It exposes:

`window.TensoFxMarketDataRepository`

Recorded methods include:

- `getSeries`
- `getSnapshot`
- `refreshSnapshot`
- `getStatus`

Its intended historical retrieval targets are:

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |

The repository expects the candle API response contract, including:

- `status`
- `symbol`
- `timeframe`
- `count`
- `received_at`
- `bars`

Each bar includes its timestamp and OHLC data.

## 9.1 Integration gaps

- The repository script is not currently loaded by `assets/index.html`.
- The Analysis Controller still listens to chart candle updates.
- The application does not yet use one shared independent multi-timeframe snapshot.
- Repository output semantics and complete dataset retrieval need further source inspection.
- The repository does not yet provide the complete progressive historical retrieval workflow.

**Architectural decision:** Do not simply increase the chart's candle limit and assume the analysis architecture is complete.

Analysis history must be independent of the amount of history currently displayed on the chart.

---

# 10. Worker Historical Candle Pagination

**Status: IMPLEMENTED — SOURCE VERIFIED; LIVE ENDPOINT TEST PENDING**

The latest Worker source supports progressive historical candle retrieval through `GET /api/candles`.

Supported behaviour:

- Initial candle retrieval.
- Optional `before` timestamp.
- Exclusive timestamp filtering.
- One additional row requested to determine whether more history exists.
- `has_more` response field.
- `oldest_time` response field.
- `newest_time` response field.
- Chronological candle ordering.
- Existing response fields retained for compatibility.

Example requests:

```text
GET /api/candles?symbol=EURUSD&timeframe=M5&limit=500

GET /api/candles?symbol=EURUSD&timeframe=M5&limit=500&before=TIMESTAMP
```

The Worker implementation was fetched from GitHub `main` and source-verified.

The following are not yet verified:

- Actual live HTTP endpoint responses.
- Current deployed Worker behaviour.
- Progressive chart integration.
- Full history exhaustion behaviour.

Source-level implementation must not be described as deployment verification.

---

# 11. Progressive Chart History — Approved Behaviour

**Status: APPROVED; CHART IMPLEMENTATION PENDING**

The agreed chart behaviour is:

1. Retrieve an initial batch of 500 candles.
2. Display approximately 100 candles initially.
3. Allow zooming and backward/forward navigation.
4. When the user approaches the oldest loaded candle, request another batch of 500 older candles using the Worker `before` cursor.
5. Merge older candles chronologically.
6. Deduplicate by candle timestamp.
7. Preserve the user's chart viewport when older candles are prepended.
8. Continue retrieving history until stored database history is exhausted.
9. Retain existing chart data during temporary API/network interruptions.
10. Keep analysis history independent from chart display history.

The current chart engine still initially retrieves 250 candles and pans only through loaded candles.

Worker pagination is implemented, but chart integration is not.

---

# 12. Foundational Candlestick Intelligence and Strategy Classification

**ARCHITECTURAL DECISION: CANDLESTICK ANALYSIS IS FOUNDATIONAL INTELLIGENCE, NOT SIMPLY A STANDALONE STRATEGY.**

Candlestick knowledge is a shared foundation for technical analysis and applies across multiple trading methodologies.

It provides information about buyer/seller interaction, price rejection, momentum, indecision and price behaviour.

The foundational layer should interpret:

- Open, high, low and close.
- Candle body and wick relationships.
- Bullish and bearish pressure.
- Rejection.
- Momentum and loss of momentum.
- Indecision.
- Consolidation and compression.
- Recognised candlestick formations and patterns.

Examples of patterns include:

- Bullish and bearish engulfing.
- Hammer.
- Shooting Star.
- Doji.
- Inside Bar.
- Other formations defined by the selected reference methodology.

Pattern recognition must remain separate from setup qualification.

A pattern's significance depends on context, location, candle completion and subsequent price behaviour.

A hammer in an arbitrary location is not automatically a BUY signal.

## 12.1 Two distinct candlestick responsibilities

**A. Candlestick Foundation and Pattern Recognition**

Identifies and interprets candle behaviour and recognised formations without automatically generating trades.

**B. Independent Price-Action Setup Rules**

Allows selected candle formations to become independent setups when their explicit qualification conditions are satisfied.

For example, a bullish engulfing setup may require:

- A confirmed bullish engulfing formation.
- A meaningful support or demand area.
- Acceptable market structure.
- A valid entry trigger.
- A logical invalidation level.
- Acceptable risk-to-reward.

Requirements must be defined by the relevant setup rules. Not every pattern must use identical conditions.

## 12.2 How other strategies use candlestick intelligence

The candlestick foundation should be reusable by:

- SMC.
- ICT.
- CRT.
- Trendline trading.
- Support and resistance.
- Other applicable price-action methodologies.

Example:

- ICT identifies a liquidity sweep.
- Candlestick intelligence identifies bearish rejection.
- Market Context identifies bearish structural conditions.
- The evaluator identifies supporting evidence.

Another example:

- No ICT setup exists.
- No CRT setup exists.
- A meaningful support area is tested.
- A bullish engulfing pattern forms.
- An independent price-action setup may qualify an opportunity.

Neither example requires every strategy to agree.

## 12.3 Permanent classification

| Component | Classification |
|---|---|
| Candlestick anatomy and interpretation | Foundational intelligence |
| Candlestick pattern recognition | Analytical engine |
| Independent candle-based setups | Price-action setup rules |
| Market Context Engine | Foundational market intelligence |
| SMC | Strategy engine |
| ICT | Strategy engine |
| CRT | Strategy engine |
| Trendline trading | Strategy engine |
| Volume and Volatility | Supporting analytical module |
| Session and News | Supporting analytical module |
| Central evaluator | Opportunity assessment |

Candlestick knowledge must not be displayed as though it were an already operational strategy module.

---

# 13. Historical and Multi-Timeframe Intelligence Foundation

**CURRENT DEVELOPMENT STAGE**

The current system does not yet provide the complete durable historical intelligence required by the approved architecture.

Future work must include:

- Historical FVG lifecycle.
- Order Block lifecycle.
- Support and Resistance zones.
- Trendlines.
- Swing highs and lows.
- Liquidity pools and sweeps.
- CRT reference ranges.
- Strategy-specific historical evidence.
- Cross-timeframe context.

Historical evidence must retain:

- Source timeframe.
- Detection timestamp.
- Source candle references.
- Price boundaries.
- Lifecycle.
- Mitigation state.
- Invalidation information.
- Relationship to current price.
- Relationship to qualified setups where applicable.

A historical observation is not automatically a current setup.

## 13.1 Approved default multi-timeframe model

- D1 — major context.
- H4 — primary context.
- H1 — refinement.
- M15 — entry confirmation.
- M5 — optional refinement.

Strategy-specific timeframe exceptions may be defined.

All strategies must use a shared analytical foundation rather than independently creating incompatible historical-data systems.

## 13.2 Shared snapshot requirements

The future shared snapshot must:

- Retrieve the required timeframe datasets independently of chart display.
- Preserve the source timeframe of every observation.
- Preserve higher-timeframe context.
- Avoid lower-timeframe evidence overwriting higher-timeframe conclusions.
- Distinguish supporting, conflicting and opposing evidence.
- Distinguish missing evidence from contradictory evidence.
- Preserve historical context when live data is unavailable.
- Identify stale or incomplete datasets.
- Prevent future-candle leakage in historical tests.
- Be reused by all Analyst tabs and the central evaluator.

Switching Analyst tabs must not trigger independent analysis.

---

# 14. Current Strategy Registration and Development Scope

Two analytical modules are currently registered:

1. `market-context`
2. `smc`

The following are not yet operational independent strategy modules:

- ICT.
- CRT.
- Trendline.

The following foundational or supporting capabilities are also incomplete:

- Candlestick Foundation and Pattern Recognition.
- Independent Price-Action Setup Rules.
- Volume and Volatility.
- Session and News.

They must not be displayed as though they are already analysing the market.

Each methodology must have its own explicit detection, qualification, entry and invalidation rules.

The supplied trading reference documents remain the foundation for their respective methodologies.

Do not silently replace their rules with generic trading knowledge.

---

# 15. Analyst Interface

The approved interface contains six tabs:

1. Overview.
2. Structure.
3. Liquidity.
4. Setups.
5. Risk.
6. Strategy Explorer.

All tabs must display views of one shared analysis snapshot.

Switching tabs must not rerun analysis or change the underlying trading decision.

Strategy Explorer pages must be generated from registered strategy modules.

The chart uses one Intelligent Setup-Focused Display.

A separate Advanced Analysis display mode must not be reintroduced.

See:

- `docs/ANALYST_INTERFACE_SPEC.md`
- `docs/CHART_ANNOTATION_CONTRACT.md`

The current Analyst implementation remains incomplete. The approved specification must guide its integration.

---

# 16. Runtime Testing Record

The following results were reported by the user from the running application. They are not independently reproduced automated tests.

## Test A — MT5 disconnection

**Status: PASSED — USER-REPORTED**

Test conditions and observations:

- Instrument: EURUSD.
- Timeframe: H1.
- MT5: `DISCONNECTED`.
- Market: `OPEN`.
- Session: `SYDNEY`.
- Data state: `STALE DATA`.
- Historical candles retained: 250.
- Latest candle age: approximately 27 minutes.
- Worker receipt age: approximately 4 minutes.
- Decision: `WAIT`.
- Evidence: `INSUFFICIENT`.
- Trend: `DOWN`.
- Structure: `BEARISH`.
- Volatility: `NORMAL`.
- Registered modules: 2.
- Executed modules: 1.
- Verified evidence: 0.

Warnings correctly identified old candles, disconnection and lack of recent Worker updates.

**Conclusion:** Historical candle retention and stale-data gating behaved as expected in this test.

**Observation to investigate:** The Worker no-recent-update warning appeared more than once. Duplicate warning generation remains a cleanup item.

## Test B — MT5 recovery

**Status: PASSED — USER-REPORTED**

Test observations:

- MT5: `LIVE`.
- Market: `OPEN`.
- Session: `SYDNEY`.
- Data state: `FRESH DATA`.
- Timeframe: H1.
- Candles: 250.
- Worker receipt age: approximately 28 seconds.
- Registered modules: 2.
- Executed modules: 2.
- Evidence items: 14.
- Direction: `NEUTRAL`.
- Decision: `WAIT`.
- Evidence: `INSUFFICIENT`.
- Trend: `DOWN`.
- Structure: `BEARISH`.
- Volatility: `NORMAL`.

SMC identified bearish structure, potential liquidity observations and bearish FVG evidence with different mitigation states.

No qualified setup was identified. The system correctly retained WAIT instead of forcing an entry.

**Conclusion:** Recovery restored fresh analysis and evidence publication without forcing a trade.

## Test C — Browser offline

**Status: POSTPONED — NOT PASSED OR FAILED**

An earlier attempt was invalid because the PC relied on the same phone hotspot that was disconnected.

A valid test requires two independent internet connections so that the browser can be taken offline and restored without closing the application.

Do not record this test as passed.

## Test D — Market closed

**Status: PENDING — WEEKEND REQUIRED**

Expected behaviour:

- MT5 may remain connected.
- Market status must show closed.
- Historical candles must remain available.
- Historical context may remain visible.
- New live opportunities and entry confirmations must be ineligible.
- WAIT must remain valid where no qualified opportunity exists.

A connected MT5 terminal and a closed market are not the same condition as an MT5 disconnection.

## Test E — Stale broker tick with continuing Worker heartbeat

**Status: DEFERRED — RUNTIME UNVERIFIED**

Source inspection of `mt5/TensoFxBridge.mq5` v3.10 confirmed that:

- The bridge uses a timer.
- The timer sends the latest available broker tick.
- The request can receive a new Worker timestamp even when the underlying tick time has not advanced.

This creates a possible condition in which the Worker heartbeat appears recent while the broker tick remains stale.

No runtime test has verified this exact scenario.

A proposed manual test was abandoned because it risked disrupting the saved MT5 account setup. The user correctly prioritised preserving the working configuration.

Do not delete the MT5 account, change account settings or modify the working bridge simply to force this test.

## Test F — Candle API failure handling

**Status: PENDING**

Verify that API failures do not:

- Erase valid historical candles unnecessarily.
- Produce false fresh-data status.
- Trigger invalid analysis.
- Cause duplicate or inconsistent annotations.

## Test G — Invalid or unknown timestamps

**Status: PENDING**

Verify that unknown, invalid or inconsistent timestamps cannot become fresh entry evidence.

Do not alter existing database timestamps until the broker timezone convention is established.

---

# 17. Phase 3 Testing Progress

| Test | Current status |
|---|---|
| MT5 disconnection | PASSED — user-reported |
| MT5 recovery | PASSED — user-reported |
| Historical candle retention | PASSED in disconnect test |
| Browser offline and recovery | POSTPONED |
| Market-closed behaviour | PENDING |
| Stale tick with continuing Worker heartbeat | DEFERRED — runtime unverified |
| Candle API failure handling | PENDING |
| Invalid or unknown timestamps | PENDING |

Phase 3 is not yet fully complete.

Outstanding runtime tests should be performed when practical and safe. They must not unnecessarily block unrelated implementation.

A test must only be recorded as passed after its actual outcome has been observed.

---

# 18. Development Roadmap and Priority Order

## Priority 1 — Reconcile the existing source architecture

Before any new code replacement:

- Inspect the latest Worker implementation.
- Inspect the market-data repository.
- Inspect the Chart Engine.
- Inspect the Analysis Controller.
- Inspect the Analysis Engine.
- Inspect script loading order in `assets/index.html`.
- Verify existing response contracts.
- Identify dependencies and integration risks.

Do not begin with a chart replacement.

## Priority 2 — Independent market-data architecture

Complete:

- Independent retrieval of required timeframe datasets.
- Shared multi-timeframe snapshot.
- Repository integration.
- Analysis decoupling from chart display.
- Freshness and integrity propagation.
- Safe handling of missing and incomplete history.

Analysis must not depend on the number of candles currently displayed in the chart.

## Priority 3 — Progressive chart history

Integrate the Worker cursor:

- Initial 500 candles.
- Initial display of approximately 100.
- Additional 500-candle batches when navigating backwards.
- Chronological merging.
- Timestamp deduplication.
- Viewport preservation.
- Retrieval until stored history is exhausted.

## Priority 4 — Historical evidence integrity

Improve:

- Stable evidence identity.
- Source-candle validation.
- Lifecycle transitions.
- Duplicate prevention.
- Historical relevance.
- Current-price relevance.
- Timeframe alignment.
- Evidence pagination.
- Reliable evidence/event persistence.

Historical evidence must not be treated as automatic trade confirmation.

## Priority 5 — Foundational intelligence

Develop:

- Candlestick anatomy and interpretation.
- Candlestick pattern recognition.
- Shared price-action observations.
- Market Context improvements.
- Volume and volatility context.
- Session context.

The candlestick foundation must be reusable across strategy engines.

## Priority 6 — SMC methodology validation

Use historical EURUSD examples to assess:

- Swing classification.
- BOS and CHoCH.
- Liquidity sweeps.
- Equal highs and lows.
- FVG detection and mitigation.
- Order Block qualification.
- Setup lifecycle.
- Primary and supporting evidence associations.

Do not claim complete SMC validation merely because the module runs.

## Priority 7 — Independent strategy development

Develop:

- ICT.
- CRT.
- Trendline.
- Independent price-action setups.
- Session and News.

Use the supplied reference documents as the primary methodology sources.

The foundational candlestick engine is not an additional independent strategy that every other engine must confirm.

## Priority 8 — Common setup contract and central evaluator

Integrate independently qualified strategies without majority voting or double-counting.

The evaluator must distinguish:

- `NO_OPINION`
- `CONTEXTUAL`
- `SUPPORTING`
- `CONFLICTING`
- `INVALIDATION`
- `OPPOSING_SETUP`

It must preserve multiple independently qualified opportunities and return WAIT when entry conditions are insufficient.

## Priority 9 — Six-tab Analyst interface

Implement the approved interface over one shared analysis snapshot.

Tab switching must not rerun analysis or alter the decision.

## Priority 10 — Shared risk and Paper execution

Complete the shared risk layer and automated Paper lifecycle.

Include:

- Consecutive-loss lockout.
- Daily loss protection.
- Persistent trade lifecycle.
- Duplicate prevention.
- Position management.
- Performance reporting.
- Risk-compliance records.

## Priority 11 — Performance evaluation

Evaluate sustained Paper performance, including:

- Expectancy.
- Drawdown.
- Win rate.
- Average win and loss.
- Risk-to-reward.
- Execution quality.
- Strategy-specific performance.
- Risk compliance.
- Market-condition performance.

## Priority 12 — MT5 DEMO execution

Develop a separate MQL5 execution EA only after analytical and Paper validation.

DEMO must have:

- Account verification.
- Order reconciliation.
- Duplicate prevention.
- Protective-order management.
- Recovery handling.
- Emergency disable.

LIVE remains outside the current scope.

---

# 19. Known Infrastructure and Deployment Risks

Three Cloudflare Workers were previously associated with the repository:

- `tensofx-v3-app`
- `tensofx-v3`
- `tensofx-v4`

Earlier secret configuration was inconsistent:

- `TENSOFX_MIGRATION_KEY`
- `BETTER_AUTH_SECRET`

These were previously reported on different Workers, and a migration attempt returned `Unauthorized`.

The current repository configuration targets `tensofx-v4`.

The live dashboard's current secret distribution has not been freshly verified.

Before another migration attempt:

1. Verify the active Worker.
2. Verify the configured database bindings.
3. Verify required secret names are present on the correct Worker.
4. Never reveal secret values in chat.
5. Do not overwrite existing authentication or database records.

The old MT5 account setup must be preserved.

Do not perform risky manual tests that could disrupt a working connection.

---

# 20. Latest Recorded GitHub Source Inventory

The following SHA values were fetched from GitHub `main` during the 17 December 2026 review.

| File | Recorded `main` blob SHA |
|---|---|
| `assets/core/app.js` | `c6f3b5fad27e7636247478dc868ca7ab8a6b73d0` |
| `assets/core/chart-engine.js` | `1398c84fb647dd7b23bd9c9d92c577efb2d88e3c` |
| `assets/core/analysis-controller.js` | `09ba7a228a583724d9ec9826e46cd183e1547a15` |
| `assets/core/chart-annotation-display.js` | `19e4248f6cbadd0524f6964ce6f1b5125d020009` |
| `assets/engines/analysis-engine.js` | `132a80a723375ff1d114384c2195a1a1a8a88f90` |
| `assets/strategies/smc.js` | `59a50a7cb0174c07f7bce0a6ebc2fca6e71a9283` |

These are historical source references, not proof that every integration has passed runtime testing.

Always fetch the latest version again before preparing a replacement.

---

# 21. Important Project and Trading Reference Documents

## 21.1 Project documents

- `docs/BUILD_PLAN.md` — detailed implementation plan.
- `docs/ANALYST_INTERFACE_SPEC.md` — approved Analyst interface.
- `docs/CHART_ANNOTATION_CONTRACT.md` — annotation structure and behaviour.
- `docs/PAPER_TRADING_RISK_RULES.md` — Paper risk rules.
- `docs/TRADING_BOT_RESEARCH.md` — trading bot research.
- `docs/THEME_CUSTOMISATION_SPEC.md` — theme customisation specification.

These documents must remain consistent with this project status.

## 21.2 Foundational trading references supplied by the user

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

Use the relevant source when specifying its methodology.

Preserve its terminology and stated rules.

Identify unresolved gaps rather than silently inventing rules or replacing the methodology with generic trading knowledge.

The candlestick reference is foundational learning material and should inform shared price-action interpretation as well as relevant independent price-action setups.

---

# 22. Permanent Engineering Rules

- Never fabricate market prices, candles, news or evidence.
- Never force BUY or SELL.
- Never use stale or unknown data as fresh evidence.
- Never treat historical analysis as live confirmation.
- Never claim direct visibility of institutional orders.
- Never use simple majority voting.
- Never double-count overlapping evidence.
- Never confuse a detected concept with a qualified setup.
- Never confuse a qualified setup with a confirmed entry.
- Never treat an analytical entry as guaranteed profit.
- Never weaken invalidation checks to increase signal frequency.
- Never allow AI to bypass deterministic risk controls.
- Never mix market-data collection with order execution.
- Never mix Paper, DEMO and LIVE account records.
- Never overwrite existing authentication or database records.
- Never bulk-shift historical timestamps based on assumptions.
- Never resend an uncertain order without reconciling its execution state.
- Keep EURUSD as the initial instrument until the workflow is sufficiently validated.
- Prefer lightweight, zero-budget solutions wherever practical.
- Preserve working functionality unless a verified defect requires a change.
- Do not treat a candlestick pattern as an automatic trading signal.
- Do not make one strategy dependent on another strategy's confirmation.
- Do not let chart display limits restrict independent analysis history.
- Do not describe planned features as implemented.
- Do not claim deployment or runtime success without evidence.

---

# 23. Current Handover Summary

## Accomplished — source or historical verification recorded

- Cloudflare Worker infrastructure established.
- Authentication and market-data storage separated.
- MT5 read-only market-data bridge implemented.
- Historical and live market-data paths established.
- EURUSD chart and five timeframe support implemented.
- Market Context Engine implemented.
- SMC strategy module implemented.
- Setup-to-evidence association improvements implemented.
- Live-tick freshness propagation implemented.
- Stale-data safeguards implemented.
- Chart candle retention during interruptions implemented.
- Annotation retention and recovery handling implemented.
- Historical backfill implementation inspected.
- Worker historical persistence and UPSERT behaviour inspected.
- Historical upload separation from live bid/ask confirmed at source level.
- Worker historical candle pagination implemented and source-verified.
- Historical candle database audit previously performed.
- Historical evidence database migration previously applied.
- Initial FVG lifecycle test recorded.
- History-time CSV audit inspected.
- WAIT correctly retained when evidence was insufficient in user-reported tests.

## Currently incomplete or being verified

- Independent market-data repository integration.
- Shared multi-timeframe analysis snapshot.
- Analysis decoupling from chart candle updates.
- Progressive chart history loading.
- Source-candle validation.
- Evidence pagination and price relevance.
- Broker timezone and historical DST validation.
- Full historical candle continuity.
- Full OHLC integrity recheck.
- Complete SMC methodology validation.
- Candle API failure handling.
- Invalid or unknown timestamp handling.
- Market-closed behaviour.
- Browser offline/recovery behaviour when an independent connection is available.

## Deferred or unverified

- Runtime test for stale broker tick while Worker heartbeat continues.
- Browser offline/recovery test.
- Actual live Worker pagination endpoint verification.
- Current Cloudflare dashboard secret distribution.
- Current database totals and historical continuity.

## Not yet implemented or completed

- Complete durable historical evidence lifecycle.
- Shared multi-timeframe analysis snapshot.
- Complete SMC methodology validation.
- Candlestick Foundation and Pattern Recognition.
- Independent price-action setup rules.
- ICT strategy.
- CRT strategy.
- Trendline strategy.
- Volume and Volatility module.
- Session and News module.
- Common setup contract.
- Central opportunity evaluator.
- Six-tab Analyst interface.
- Complete automated Paper lifecycle.
- Paper performance reporting and forward testing.
- MT5 DEMO execution adapter.
- DEMO forward testing.
- Future LIVE evaluation.

## Immediate next checkpoint

**Complete the Historical and Multi-Timeframe Intelligence Foundation.**

The first action is a source audit of the existing architecture, especially:

- `worker.js`
- `assets/core/market-data-repository.js`
- `assets/core/chart-engine.js`
- `assets/core/analysis-controller.js`
- `assets/engines/analysis-engine.js`
- `assets/index.html`

Do not begin with a code replacement.

The repository, chart and analysis pipeline must first be reconciled into one coherent design.

Outstanding runtime tests should continue when safe and practical without unnecessarily delaying this work.

---

# 24. Mandatory Working Agreement — Development Workflow

This agreement governs how the assistant and user work together on TensoFx.

It must be preserved in future project status updates and handovers.

## 24.1 GitHub permissions

GitHub access for the assistant is strictly READ-ONLY.

The assistant may:

- Fetch files from GitHub.
- Inspect repository structure.
- Read commits and source history.
- Review code.
- Compare versions.
- Verify user-committed changes on `main`.

The assistant must NEVER:

- Create or update GitHub files.
- Delete repository files.
- Commit changes.
- Push changes.
- Create branches or pull requests.
- Update Git references.
- Perform any other repository write operation.

**The user alone controls repository edits and commits.**

## 24.2 Standard file replacement workflow

Every code change must follow this exact sequence.

**Step 1 — Inspect**

The assistant fetches and reads the latest complete file from GitHub `main`.

The assistant checks relevant dependencies and integration points before proposing a replacement.

**Step 2 — Prepare**

The assistant provides the complete replacement code directly in the chat.

Do not provide a download as a substitute for the requested copy-ready code.

Do not provide isolated patches when a complete-file replacement is required.

**Step 3 — Identify the destination**

The assistant provides the exact repository file path in a copy-ready code block.

**Step 4 — Provide commit message**

The assistant provides a separate, ready-to-copy Git commit message.

**Step 5 — User applies the change**

The user opens the file in GitHub, selects the existing contents, pastes the complete replacement, saves and commits.

**Step 6 — User confirms**

The user tells the assistant `Done` after committing.

**Step 7 — Verify**

The assistant fetches the file again from GitHub `main`.

The assistant verifies:

- The file exists.
- The new content is present.
- The expected version or changes are present.
- The committed source matches the intended replacement.

**Step 8 — Continue**

Only after verification do we proceed to the next file.

Do not move to another file while the current one is awaiting user commitment or verification.

## 24.3 One-file-at-a-time rule

- Work on one file at a time.
- Provide complete replacement files.
- Never silently omit sections from a replacement.
- Never assume the user has committed a change.
- Never prepare the next replacement before the current one is verified.
- If the file has changed since the last inspection, fetch the latest version and reconcile the differences first.

## 24.4 Testing and verification discipline

Always distinguish:

- Source inspection.
- Source-level verification.
- Database verification.
- User-reported runtime testing.
- Independently reproduced runtime testing.
- Deployment verification.

Never claim that code compiled, deployed or passed runtime testing without evidence.

Do not introduce risky manual tests that could destroy or disrupt an existing working setup.

## 24.5 Communication and instructions

The user is not a professional programmer and often works from a mobile device.

Therefore:

- Explain what file to open.
- Give the exact file path.
- Give complete copy-ready code.
- Keep commit messages separately copyable.
- Explain what the change accomplishes.
- Explain what to verify after committing.
- Avoid unnecessary technical detours.
- Do not ask the user to repeat project details already recorded here.

When a file is long, split it into clearly labelled consecutive parts. Ensure that the parts can be pasted together without missing or duplicated content.

## 24.6 Preserve the existing system

Before changing working components:

- Inspect their current implementation.
- Understand their dependencies.
- Identify possible side effects.
- Preserve existing working functionality.
- Avoid unnecessary database migrations.
- Protect authentication and existing user records.
- Protect the working MT5 account and bridge configuration.

---

# 25. Project Status Maintenance Rule

This document is the primary project handover and status reference.

Whenever a development stage is completed:

1. Record what was actually implemented.
2. Record source verification separately from runtime verification.
3. Record database verification and its inspection date.
4. Record outstanding limitations.
5. Update the current development stage.
6. Update the immediate next checkpoint.
7. Preserve the mandatory working agreement.

Do not update the project status merely because a feature has been discussed or approved.

A feature is completed only when the required implementation and verification evidence exist.

The assistant must read the latest version of this document from GitHub `main` at the start of a new TensoFx development session.

**End of Project Status and Development Handover.**
---

# ADDITIONAL ARCHITECTURAL DIRECTION: HYBRID LEARNING AND PERFORMANCE INTELLIGENCE

**Status:** Approved architectural direction  
**Implementation status:** Not yet implemented  
**Priority:** Long-term intelligence capability

## 1. Vision

TensoFx is intended to evolve into a Hybrid Forex Trading Intelligence System capable of evaluating its own analytical performance, learning from historical market behaviour and trade outcomes, identifying recurring weaknesses, and recommending evidence-based improvements.

The objective is to move beyond a system that only analyses the market using predefined rules. TensoFx should progressively develop the ability to evaluate how well its analytical methods perform under different market conditions.

The learning system must complement the existing technical analysis engines rather than replace them.

## 2. Learning and Performance Intelligence Engine

A dedicated Learning and Performance Intelligence Engine will be introduced as a future architectural component.

Its responsibilities will include:

- **Performance memory:** Record historical analyses, detected setups, supporting and conflicting evidence, decisions, market conditions and eventual outcomes.
- **Mistake identification:** Identify recurring analytical weaknesses, including false breakouts, premature entries, poor market-context interpretation and unreliable setup conditions.
- **Strategy performance evaluation:** Compare the historical performance of individual strategies under different market conditions.
- **Market behaviour analysis:** Identify recurring relationships between price behaviour, market structure, volatility, sessions and setup outcomes.
- **Improvement recommendations:** Propose adjustments to analytical rules when sufficient evidence supports them.
- **Continuous evaluation:** Monitor whether proposed improvements produce measurable and repeatable performance gains.

## 3. Controlled Learning Process

TensoFx must not automatically rewrite its trading rules after individual winning or losing trades.

The learning process will follow a controlled validation cycle:

1. Record an analytical decision and its supporting evidence.
2. Observe and record the eventual market outcome.
3. Evaluate whether the result reflects an analytical error, execution problem, unsuitable market conditions or an acceptable losing outcome.
4. Identify recurring patterns across multiple observations.
5. Generate a proposed analytical improvement.
6. Test the proposed improvement against historical market data.
7. Validate it using data not used during the initial evaluation.
8. Compare its performance against the existing analytical version.
9. Approve an improvement only when it demonstrates sufficient measurable benefit.

All proposed changes must remain traceable and reversible.

## 4. Hybrid Technology Architecture

The learning system will initially be developed using the existing zero-budget Cloudflare architecture.

### 4.1 Initial implementation — JavaScript and Cloudflare

- Cloudflare Workers for learning and evaluation logic.
- Cloudflare D1 for storing learning records, analytical history and performance statistics.
- Existing MARKET_DB for historical market data and backtesting evidence.
- JavaScript-based statistical evaluation and controlled improvement recommendations.

### 4.2 Future expansion — Python and Machine Learning

Python may be introduced when sufficient reliable historical and performance data is available.

Its potential responsibilities include:

- Advanced statistical modelling.
- Machine-learning model training.
- Market-pattern discovery.
- Probability estimation for qualified trading setups.
- Identification of relationships between market conditions and strategy performance.
- Model testing, comparison and optimisation.
- Development of predictive models that complement the existing rule-based analysis engines.

Python will initially serve as an optional research, experimentation and model-training component. It does not have to run continuously inside the Cloudflare Worker.

Where practical, trained models may be exported and integrated into the operational system through an appropriate lightweight inference mechanism.

The introduction of Python must not force an unnecessary migration or reconstruction of the existing Cloudflare architecture.

## 5. Hybrid Intelligence Model

TensoFx will combine three complementary intelligence approaches:

**A. Rule-Based Intelligence**

The existing technical analysis and strategy engines will identify market evidence using explicit, inspectable methodology rules.

**B. Statistical Intelligence**

The learning engine will evaluate historical performance, recurring patterns, probabilities and relationships between market conditions and trading outcomes.

**C. Machine Learning Intelligence**

Future machine-learning models may discover more complex relationships in historical data and provide additional predictive insights.

These approaches must work together without allowing statistical or machine-learning outputs to silently override validated technical evidence.

Every analytical contribution must remain distinguishable and explainable.

## 6. Learning Data and Performance Records

The future learning architecture should preserve sufficient information to reproduce and evaluate previous analytical decisions.

Relevant records should include:

- Symbol and timeframe.
- Analysis timestamp and data freshness.
- Market session and relevant market conditions.
- Strategy and analytical engine versions.
- Detected evidence and setup classification.
- Supporting, conflicting and opposing evidence.
- Entry, stop-loss and take-profit proposals, where available.
- Final analytical decision, including WAIT.
- Subsequent market movement and setup outcome.
- Risk and execution information where available.
- Evaluation result and identified weaknesses.
- Any proposed or approved analytical improvement.

The system must distinguish between a theoretical setup outcome and an actual executed trade outcome. Missing execution data must never be treated as proof that a trade was executed.

Learning records should retain their timestamps, source information and version references to support reliable historical evaluation.

## 7. Learning Governance and Safety

The learning engine must operate under strict safeguards:

1. Learning begins in observation mode.
2. No automatic changes to live strategy rules.
3. No automatic modification of BUY, SELL or WAIT decision thresholds.
4. No automatic authorisation of real-money trading.
5. Proposed improvements must be tested before approval.
6. Previous analytical versions must remain recoverable.
7. Model predictions must include appropriate uncertainty and supporting information.
8. Insufficient data must result in an insufficient-evidence status rather than an invented conclusion.
9. Performance must be evaluated across different market conditions to reduce overfitting.
10. Changes must be logged and traceable.

A losing trade does not automatically mean the analysis was incorrect. Likewise, a winning trade does not automatically prove that the analysis was correct.

The learning engine must distinguish analytical quality from trade outcome.

## 8. Integration with the Central Analysis Engine

The Learning and Performance Intelligence Engine must remain a supporting intelligence component.

Its future integration should allow it to:

- Receive completed analytical records from the central analysis system.
- Evaluate individual strategy performance independently.
- Identify strengths and weaknesses in different market environments.
- Supply historical performance context to the central evaluator.
- Recommend improvements without independently issuing live trading instructions.
- Preserve the independence of individual strategy engines.
- Avoid double-counting evidence or treating multiple correlated indicators as independent confirmation.

The central evaluator will retain responsibility for combining current market evidence, assessing analytical quality and determining whether conditions justify BUY, SELL or WAIT.

## 9. Development Roadmap

Implementation will be progressive.

**Stage 1 — Learning Foundation**

- Design the learning data structure.
- Record analytical decisions and their outcomes.
- Build performance memory.
- Establish strategy-level performance tracking.
- Introduce observation-only learning.

**Stage 2 — Statistical Intelligence**

- Identify recurring analytical weaknesses.
- Evaluate performance under different market conditions.
- Calculate meaningful performance statistics.
- Generate evidence-based improvement recommendations.
- Introduce historical validation and out-of-sample testing.

**Stage 3 — Machine Learning Integration**

- Evaluate whether sufficient reliable data exists for machine learning.
- Introduce Python-based model experimentation and training where justified.
- Compare machine-learning outputs against the existing rule-based and statistical systems.
- Evaluate predictive performance on unseen data.
- Integrate validated model outputs without compromising the existing architecture.

**Stage 4 — Controlled Continuous Improvement**

- Monitor approved model and strategy performance.
- Detect performance deterioration and changing market behaviour.
- Recommend reassessment when existing rules become less effective.
- Maintain version control, validation records and rollback capability.
- Require approval before changing operational trading logic.

## 10. Zero-Budget and Infrastructure Requirements

The initial learning foundation must remain compatible with the existing Cloudflare zero-budget approach.

Python and external machine-learning infrastructure must not become mandatory dependencies for the initial implementation.

Any future additional infrastructure must be assessed against:

- Operating cost.
- Available free-tier limits.
- Data storage requirements.
- Computational requirements.
- Model-training frequency.
- Inference latency.
- Compatibility with the existing Worker and D1 architecture.

The system should only introduce additional infrastructure when its measurable benefits justify the additional complexity and cost.

## 11. Long-Term Objective

The long-term objective is to develop TensoFx into a continuously evaluated, evidence-driven Hybrid Forex Trading Intelligence System.

It should not simply identify trading opportunities. It should also understand how its analytical methods have performed, recognise where they have been unreliable, evaluate changes and progressively improve the quality of its analysis.

**Core principle: TensoFx must learn from evidence, validate what it learns, and improve only when measurable results justify the change.**

This architectural direction is approved for future planning. It does not indicate that the learning engine, Python integration or machine-learning capabilities have already been implemented.
---

# LATEST DEVELOPMENT UPDATE — SMC CHRONOLOGICAL LOOK-AHEAD CORRECTION

**Update date:** 18 December 2026  
**Status:** IMPLEMENTED AND COMMITTED TO MAIN

## 1. SMC Strategy Update

**File:** `assets/strategies/smc.js`

**Previous version:** 1.2.2  
**Current version:** 1.2.3

**Latest commit:** `6611c0d4b7ff1b55c5b3a551bbc437f5a13816af`

Commit message: `Update smc.js`

The SMC engine has received a chronological confirmation correction to prevent future information from influencing historical liquidity analysis.

### Changes implemented

1. Swing points now preserve their original candle index and time, together with the index and time at which the pivot becomes confirmed.
2. Structure-break detection only uses swings confirmed before the candle being evaluated.
3. Equal-high and equal-low liquidity clusters now record when the pool becomes knowable.
4. Liquidity-sweep detection rejects pools that have not yet formed or whose formation time is unknown.
5. Historical liquidity-context analysis rebuilds equal-level pools using only information available before each historical candle.
6. Order-block detection inherits the corrected chronological liquidity context.

### Verification status

- Corrected version committed to GitHub `main`.
- Latest source fetched from GitHub after the user's commit.
- Version 1.2.3 confirmed.
- Swing confirmation metadata confirmed.
- Equal-pool formation safeguards confirmed.
- Historical equal-level reconstruction confirmed.
- The accidental extra closing statement in the previous replacement was removed in the corrected commit.

This update establishes source-level verification. It does not establish full browser integration, deployment verification, backtesting performance or complete SMC methodology validation.

## 2. Current SMC Limitations

The SMC engine remains an evidence-collection module.

It does not independently authorise BUY or SELL decisions.

Still outstanding:

- Complete SMC methodology validation against the supplied reference materials.
- Higher-timeframe supply/demand and POI alignment.
- Premium/discount integration with the broader multi-timeframe architecture.
- Inducement and additional liquidity concepts.
- Strong/weak swing grading.
- Comprehensive historical and forward testing.
- Verification of annotation and evidence persistence through the complete application workflow.

Any developing setup must remain distinguishable from a confirmed entry.

## 3. Updated Development Position

The SMC chronological correction is complete at source level.

The overall development stage remains:

**Historical and Multi-Timeframe Intelligence Foundation.**

The next task is not another immediate SMC replacement. It is a source audit of the existing data and analysis architecture.

## 4. Immediate Next Checkpoint

Start with a fresh audit of:

- `worker.js`
- `assets/core/market-data-repository.js`
- `assets/core/chart-engine.js`
- `assets/core/analysis-controller.js`
- `assets/engines/analysis-engine.js`
- `assets/index.html`

Objectives:

1. Establish how the independent historical market-data repository retrieves and preserves candles.
2. Determine how all five timeframes can be supplied to analysis independently of the visible chart.
3. Reconcile the repository, chart and analysis controller into one coherent data flow.
4. Identify missing integrations and avoid duplicating existing functionality.
5. Preserve historical evidence, freshness safeguards and existing MT5 bridge configuration.

Do not begin a code replacement until the complete architecture and relevant dependencies have been inspected.

## 5. New-Session Instructions

For the next TensoFx development session:

1. Read the latest `docs/PROJECT_STATUS.md` from GitHub `main` first.
2. Fetch the latest source files before making technical decisions.
3. Follow the mandatory one-file-at-a-time workflow.
4. Provide complete replacement files directly in chat, divided into consecutive copy-ready parts when necessary.
5. The user alone performs GitHub commits.
6. Verify every committed replacement before proceeding.
7. Preserve the zero-budget Cloudflare direction, existing databases, authentication and read-only MT5 bridge.
8. Never introduce real-money execution or bypass the central WAIT decision.

**End of latest development update.**
