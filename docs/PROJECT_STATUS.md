
# TensoFx V3 — Project Status & Development Handover

**Status date:** 17 December 2026  
**Repository:** https://github.com/tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** `main`  
**Project:** TensoFx — Mobile-first Forex Trading Intelligence Assistant  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Hosting/backend:** Cloudflare Workers  
**Development objective:** Zero-budget implementation wherever practical

---

## 1. Project Purpose

TensoFx is a mobile-first Forex Trading Intelligence and Autonomous Trading System.

Its purpose is to:

- Receive and validate broker market data.
- Analyse market structure and conditions.
- Evaluate independent trading methodologies.
- Identify and explain potential trading opportunities.
- Display relevant chart evidence.
- Apply deterministic risk controls.
- Simulate trades through Paper.
- Eventually execute trades through a separate MT5 DEMO adapter.

The initial instrument is EURUSD, with five supported timeframes:

- M5
- M15
- H1
- H4
- D1

**Core principle:** TensoFx must never force BUY or SELL. WAIT is a valid decision whenever evidence, freshness, confirmation or risk conditions are insufficient.

A detected concept is not automatically a qualified setup. A qualified setup is not automatically an entry.

No real-money execution is authorised.

---

## 2. Infrastructure and Development Rules

### Infrastructure

- GitHub repository: `tensonnthambo35-stack/TensoFx-V3`
- Primary branch: `main`
- Cloudflare Worker: `tensofx-v4`
- Worker URL: `https://tensofx-v4.tensonnthambo35.workers.dev`
- Frontend: repository `assets/` directory
- Market-data source: MT5 Expert Advisor
- Broker: TemplerFX

Netlify Agent Runner credits are exhausted. Development must not depend on paid agent credits. GitHub and Cloudflare remain the preferred low-cost route.

### Cloudflare bindings

- `DB`: authentication, users, accounts and Paper records.
- `MARKET_DB`: market candles and latest prices.
- `MARKET_DATA`: market-data storage/cache.

Existing databases and user records must be preserved.

### Collaboration rules

- GitHub `main` is the source of truth.
- The user manually edits and commits files.
- Always fetch the latest complete file before preparing a replacement.
- Provide complete-file replacements, not isolated patches.
- Work on one file at a time.
- Verify a file on GitHub `main` after the user confirms the commit.
- Never claim a deployment, compilation or runtime test without evidence.
- Distinguish source-verified changes from user-reported runtime results.

The user primarily works from a mobile device and is not a programmer. Instructions must remain suitable for the GitHub web editor.

---

## 3. Architecture and Safety Decisions

### Shared intelligence architecture

Paper and DEMO must use one shared intelligence and risk engine.

Only their execution adapters and account records are separate.

### Execution environments

1. Paper — simulated execution and performance testing.
2. DEMO — broker execution through a separate MQL5 EA.
3. LIVE — future consideration only after sustained evaluation and explicit authorisation.

The existing MT5 Bridge is read-only. It must not be converted into an order-execution EA.

### Risk and safety principles

- No martingale.
- No forced trading.
- No fresh entry confirmation from stale or unknown data.
- No duplicate orders.
- No mixing Paper, DEMO and LIVE account records.
- Existing positions must remain manageable during new-entry lockouts.
- AI must never bypass deterministic risk controls.

The agreed risk rules include a lockout after three consecutive losses, plus a separate daily loss limit. See `docs/PAPER_TRADING_RISK_RULES.md`.

---

## 4. Market-Data Architecture

Existing endpoints:

- `POST /api/market-data` — authenticated live-data upload.
- `POST /api/history-candles` — authenticated historical-candle upload.
- `GET /api/candles` — read-only candle retrieval.

Historical uploads must never update the latest live bid/ask snapshot.

The system must distinguish:

- A fresh market tick.
- A recent Worker heartbeat.
- Historical candle availability.
- A disconnected MT5 terminal.
- A closed Forex market.

A recent heartbeat does not prove that the market tick itself is fresh.

---

## 5. Implemented Source Components

### 5.1 Application connection-state handling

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

### 5.2 Analysis controller

**File:** `assets/core/analysis-controller.js`

The controller coordinates candle updates, analysis execution and publication.

Implemented handling includes:

- Connection-state updates.
- Candle retrieval errors.
- Browser offline/online events.
- Interruption tracking.
- Recovery only after new candle analysis.

It retains the connection context needed by the analysis engine.

### 5.3 Analysis engine

**File:** `assets/engines/analysis-engine.js`

Implemented safeguards include:

- Live-tick freshness validation.
- Worker receipt-time validation.
- Observation-time validation.
- Market-open eligibility.
- Strategy execution restrictions when data is stale or unavailable.

The current freshness requirements include:

- Live tick age: maximum 300 seconds.
- Worker receipt age: maximum 180 seconds.
- Observation age: maximum 30 seconds.

Historical context may remain available when live analysis is ineligible.

### 5.4 Chart engine

**File:** `assets/core/chart-engine.js`  
**Version:** 2.0.0

Implemented capabilities:

- EURUSD candlestick chart.
- Five supported timeframes.
- Zoom and pan.
- Tick-volume display.
- Shared annotation rendering.
- Candle retrieval error handling.
- Retention of existing candle data during temporary API/network interruptions.
- Clearing old candle data when the instrument changes.

### 5.5 Chart annotation display controller

**File:** `assets/core/chart-annotation-display.js`  
**Version:** 1.3.1

Implemented behaviour includes:

- Setup-related annotation filtering.
- Explicit setup association.
- Historical annotation retention.
- Lifecycle preservation.
- Stale annotation handling.
- Recovery after fresh analysis.

Historical annotations must never be treated as fresh entry confirmation.

### 5.6 SMC strategy

**File:** `assets/strategies/smc.js`  
**Version:** 1.2.2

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

### 5.7 Market Context Engine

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

## 6. Runtime Testing Record

The following results were reported by the user from the running application. They are not independently reproduced automated tests.

### Test A — MT5 disconnection

**Status: PASSED — user-reported**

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

### Test B — MT5 recovery

**Status: PASSED — user-reported**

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

### Test C — Browser offline

**Status: POSTPONED — NOT PASSED OR FAILED**

An earlier attempt was invalid because the PC relied on the same phone hotspot that was disconnected.

A valid test requires two independent internet connections so that the browser can be taken offline and restored without closing the application.

Do not record this test as passed.

### Test D — Market closed

**Status: PENDING — WEEKEND REQUIRED**

This test will be conducted when the Forex market is closed over the weekend.

Expected behaviour:

- MT5 may remain connected.
- Market status must show closed.
- Historical candles must remain available.
- Historical context may remain visible.
- New live opportunities and entry confirmations must be ineligible.
- WAIT must remain valid where no qualified opportunity exists.

A connected MT5 terminal and a closed market are not the same condition as an MT5 disconnection.

---

## 7. Current Phase 3 Testing Progress

Phase 3 is the end-to-end freshness and recovery verification stage.

| Test | Current status |
|---|---|
| MT5 disconnection | PASSED — user-reported |
| MT5 recovery | PASSED — user-reported |
| Historical candle retention | PASSED in disconnect test |
| Browser offline and recovery | POSTPONED |
| Market-closed behaviour | PENDING |
| Stale tick while Worker heartbeat continues | PENDING |
| Candle API failure handling | PENDING |
| Invalid or unknown timestamps | PENDING |

Phase 3 is not yet complete.

A test must be recorded only after its actual outcome is observed.

---

## 8. Current Strategy Registration

Two modules are currently registered:

1. `market-context`
2. `smc`

The following strategies are not yet operational modules:

- ICT.
- CRT.
- Trendline.
- Candlestick.
- Volume and Volatility.
- Session and News.

They must not be displayed as though they are already analysing the market.

Each methodology must have its own detection, qualification, entry and invalidation rules.

The supplied trading reference documents remain the foundation for their respective strategies. Do not silently replace their rules with generic trading knowledge.

---

## 9. Historical and Multi-Timeframe Intelligence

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

Historical evidence must retain its source timeframe, detection timestamp, candle references, price boundaries, lifecycle and invalidation information.

A historical observation is not automatically a current setup.

The approved default multi-timeframe model is:

- D1 — major context.
- H4 — primary context.
- H1 — refinement.
- M15 — entry confirmation.
- M5 — optional refinement.

Strategy-specific exceptions may be defined.

---

## 10. Analyst Interface

The approved interface contains six tabs:

1. Overview.
2. Structure.
3. Liquidity.
4. Setups.
5. Risk.
6. Strategy Explorer.

All tabs must display views of one shared analysis snapshot.

Switching tabs must not rerun or change the underlying trading decision.

Strategy Explorer pages must be generated from registered strategy modules.

The chart uses one Intelligent Setup-Focused Display. A separate Advanced Analysis display mode must not be reintroduced.

See `docs/ANALYST_INTERFACE_SPEC.md` and `docs/CHART_ANNOTATION_CONTRACT.md`.

---

## 11. Current Development Priorities

### Priority 1 — Continue Phase 3 testing

Perform the remaining tests one at a time:

1. Test stale ticks while the Worker heartbeat continues.
2. Test candle API failure handling.
3. Test invalid or unknown timestamps.
4. Test market-closed behaviour during the weekend.
5. Perform browser offline/recovery testing when an independent connection is available.

Do not make code changes merely to obtain a passing test.

If a test exposes a defect, investigate the exact event path before changing code.

### Priority 2 — Complete market-data integrity audit

Verify:

- Historical EURUSD backfill continuity.
- OHLC integrity.
- Missing and duplicate candles.
- All five timeframes.
- Historical upload separation from live bid/ask.
- Timestamp validity.
- Reconnection and recovery behaviour.

A candle count alone does not prove historical completeness.

### Priority 3 — Validate SMC methodology

Use historical EURUSD examples to assess:

- Swing classification.
- BOS and CHoCH.
- Liquidity sweeps.
- Equal highs and lows.
- FVG detection and mitigation.
- Order Block qualification.
- Setup lifecycle.
- Primary and supporting evidence associations.

### Priority 4 — Historical and multi-timeframe intelligence

Develop durable historical evidence and the shared multi-timeframe analysis snapshot.

### Priority 5 — Independent strategy development

Develop ICT, CRT, Trendline, Candlestick, Volume/Volatility and Session/News as independent modules.

Use the supplied reference documents as the primary methodology sources.

### Priority 6 — Common setup contract and central evaluator

Integrate independently qualified strategies without majority voting or double-counting.

The evaluator must distinguish:

- `NO_OPINION`
- `CONTEXTUAL`
- `SUPPORTING`
- `CONFLICTING`
- `INVALIDATION`
- `OPPOSING_SETUP`

It must preserve multiple independently qualified opportunities and return WAIT when entry conditions are insufficient.

### Priority 7 — Shared risk and Paper execution

Complete the shared risk layer and automated Paper lifecycle before developing DEMO execution.

### Priority 8 — MT5 DEMO execution

Develop a separate MQL5 execution EA only after analytical and Paper validation.

DEMO must have account verification, order reconciliation, duplicate prevention, protective-order management, recovery and emergency disable.

### Priority 9 — Performance evaluation

Evaluate sustained Paper and DEMO performance, drawdown, expectancy, execution quality and risk compliance.

LIVE remains outside the current scope.

---

## 12. Latest Verified GitHub Source Inventory

The following SHA values were fetched from GitHub `main` during the 17 December 2026 status review.

| File | Current `main` blob SHA |
|---|---|
| `assets/core/app.js` | `c6f3b5fad27e7636247478dc868ca7ab8a6b73d0` |
| `assets/core/chart-engine.js` | `1398c84fb647dd7b23bd9c9d92c577efb2d88e3c` |
| `assets/core/analysis-controller.js` | `09ba7a228a583724d9ec9826e46cd183e1547a15` |
| `assets/core/chart-annotation-display.js` | `19e4248f6cbadd0524f6964ce6f1b5125d020009` |
| `assets/engines/analysis-engine.js` | `132a80a723375ff1d114384c2195a1a1a8a88f90` |
| `assets/strategies/smc.js` | `59a50a7cb0174c07f7bce0a6ebc2fca6e71a9283` |

These are source references. They do not independently prove that every integration has passed runtime testing.

Always fetch the latest version again before preparing a replacement.

---

## 13. Important Reference Documents

The project uses these documents:

- `docs/BUILD_PLAN.md` — detailed implementation plan.
- `docs/ANALYST_INTERFACE_SPEC.md` — approved Analyst interface.
- `docs/CHART_ANNOTATION_CONTRACT.md` — annotation structure and behaviour.
- `docs/PAPER_TRADING_RISK_RULES.md` — Paper risk rules.

Foundational trading references supplied by the user:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

Use the relevant source when specifying its strategy. Preserve its terminology and stated rules. Identify unresolved gaps rather than silently inventing rules.

---

## 14. Permanent Engineering Rules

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

---

## 15. Current Handover Summary

### Accomplished

- Cloudflare Worker infrastructure established.
- Separated authentication and market-data storage.
- MT5 read-only market-data bridge operational.
- Historical and live market-data paths established.
- EURUSD chart and five timeframes operational in user-reported tests.
- Market Context Engine implemented.
- SMC strategy module implemented.
- Setup-to-evidence association improvements implemented.
- Live-tick freshness propagation implemented.
- Stale-data safeguards implemented.
- Chart candle retention during interruptions implemented.
- Annotation retention and recovery handling implemented.
- MT5 disconnection test passed.
- MT5 recovery test passed.
- WAIT correctly retained when evidence was insufficient.

### Currently being verified

- Complete freshness and recovery event paths.
- Stale ticks while Worker heartbeat continues.
- Candle API failure handling.
- Unknown timestamp handling.
- Market-closed behaviour.
- Browser offline/recovery behaviour.

### Not yet implemented or completed

- Full historical market-data integrity audit.
- Complete SMC methodology validation.
- Durable historical zone lifecycle.
- Shared multi-timeframe analysis snapshot.
- ICT strategy.
- CRT strategy.
- Trendline strategy.
- Candlestick strategy.
- Volume and Volatility strategy.
- Session and News module.
- Central opportunity evaluator.
- Six-tab Analyst interface.
- Complete automated Paper lifecycle and performance reporting.
- MT5 DEMO execution adapter.
- DEMO forward testing.
- Future LIVE evaluation.

### Immediate next checkpoint

Continue Phase 3 testing.

The next practical test while the market is open is **stale tick with a continuing Worker heartbeat**.

The market-closed test must wait until the weekend. Browser offline testing remains postponed until an independent internet connection is available.

Do not begin a new strategy implementation before the existing freshness and market-data foundations have been sufficiently verified.

---

**Final architectural principle:** TensoFx must identify what verified market data actually supports, allow each methodology to validate its own opportunity, preserve and explain the evidence, distinguish fresh from stale information and enforce deterministic risk controls. Reliability, traceability and capital protection take priority over trading frequency.
