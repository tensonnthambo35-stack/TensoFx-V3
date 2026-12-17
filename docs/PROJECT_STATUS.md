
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
- Analyse market structure and market conditions.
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

A detected concept is not automatically a qualified setup. A qualified setup is not automatically a confirmed entry.

No real-money execution is authorised.

---

## 2. Infrastructure and Development Environment

### Infrastructure

- GitHub repository: `tensonnthambo35-stack/TensoFx-V3`
- Primary branch: `main`
- Cloudflare Worker: `tensofx-v4`
- Worker URL: `https://tensofx-v4.tensonnthambo35.workers.dev`
- Frontend: repository `assets/` directory
- Market-data source: MT5 Expert Advisor
- Broker: TemplerFX

Netlify Agent Runner credits are exhausted. Development must not depend on paid agent credits.

GitHub and Cloudflare remain the preferred low-cost development and hosting route.

### Cloudflare bindings

- `DB`: authentication, users, accounts and Paper records.
- `MARKET_DB`: market candles and latest prices.
- `MARKET_DATA`: market-data storage/cache.

Existing databases, authentication and user records must be preserved.

### User's PC

- Windows 10, 64-bit.
- Intel Core i5-2450M, 2.50 GHz.
- 4 GB RAM.
- Intel HD Graphics 3000.
- Traditional HDD.

Development should remain lightweight. Python is not a mandatory dependency for the initial system or MT5 bridge.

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

The agreed risk rules include a lockout after three consecutive losses and a separate daily loss limit.

See `docs/PAPER_TRADING_RISK_RULES.md`.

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

A recent Worker heartbeat does not prove that the underlying market tick is fresh.

### MT5 Bridge

The current bridge is read-only market-data infrastructure.

Its responsibilities include:

- Retrieving broker candles.
- Historical backfill.
- Uploading missing historical candles.
- Sending live market updates.
- Supporting the five configured timeframes.

It does not execute orders.

Historical backfill was inspected at source level:

- The bridge retrieves the most recent configured history window for each timeframe.
- It compares broker candle timestamps against stored candle timestamps.
- Missing candles are uploaded in batches.
- The Worker uses a uniqueness key based on symbol, timeframe and bar time.
- Existing candles at the same key are updated through UPSERT behaviour rather than inserted as duplicate rows.
- Historical uploads use a separate endpoint and do not update the latest live bid/ask snapshot.

These findings are source-verified, not proof that every possible broker or database failure scenario has been runtime-tested.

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

Current freshness requirements include:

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

Expected behaviour:

- MT5 may remain connected.
- Market status must show closed.
- Historical candles must remain available.
- Historical context may remain visible.
- New live opportunities and entry confirmations must be ineligible.
- WAIT must remain valid where no qualified opportunity exists.

A connected MT5 terminal and a closed market are not the same condition as an MT5 disconnection.

### Test E — Stale broker tick with continuing Worker heartbeat

**Status: DEFERRED — RUNTIME UNVERIFIED**

Source inspection of `mt5/TensoFxBridge.mq5` v3.10 confirmed that:

- The bridge uses a timer.
- The timer sends the latest available broker tick.
- The request can receive a new Worker timestamp even when the underlying tick time has not advanced.

This creates a possible condition in which the Worker heartbeat appears recent while the broker tick remains stale.

No runtime test has verified this exact scenario.

A proposed manual test was abandoned because it risked disrupting the saved MT5 account setup. The user correctly prioritised preserving the working configuration.

Do not delete the MT5 account, change account settings or modify the working bridge simply to force this test.

This concern remains documented and unverified.

---

## 7. Phase 3 Testing Progress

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

Outstanding runtime tests should be performed when practical and safe. They must not unnecessarily block unrelated development.

A test must only be recorded as passed after its actual outcome has been observed.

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

### Approved default multi-timeframe model

- D1 — major context.
- H4 — primary context.
- H1 — refinement.
- M15 — entry confirmation.
- M5 — optional refinement.

Strategy-specific timeframe exceptions may be defined.

All strategies must use a shared analytical foundation rather than independently creating incompatible historical-data systems.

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

Switching tabs must not rerun analysis or change the underlying trading decision.

Strategy Explorer pages must be generated from registered strategy modules.

The chart uses one Intelligent Setup-Focused Display. A separate Advanced Analysis display mode must not be reintroduced.

See:

- `docs/ANALYST_INTERFACE_SPEC.md`
- `docs/CHART_ANNOTATION_CONTRACT.md`

---

## 11. Development Roadmap

### Priority 1 — Safe, practical runtime verification

Remaining tests:

1. Candle API failure handling.
2. Invalid or unknown timestamp handling.
3. Market-closed behaviour during the weekend.
4. Browser offline/recovery testing when an independent connection is available.

The stale-tick/continuing-Worker-heartbeat scenario remains deferred.

These tests should be completed when safe and practical. They do not block unrelated implementation.

### Priority 2 — Market-data integrity audit

Verify:

- Historical EURUSD backfill continuity.
- OHLC integrity.
- Missing and duplicate candles.
- All five timeframes.
- Historical upload separation from live bid/ask.
- Timestamp validity.
- Reconnection and recovery behaviour.

A candle count alone does not prove historical completeness.

### Priority 3 — SMC methodology validation

Use historical EURUSD examples to assess:

- Swing classification.
- BOS and CHoCH.
- Liquidity sweeps.
- Equal highs and lows.
- FVG detection and mitigation.
- Order Block qualification.
- Setup lifecycle.
- Primary and supporting evidence associations.

### Priority 4 — Historical and Multi-Timeframe Intelligence Foundation

This is the next major development deliverable.

Develop:

- Shared D1, H4, H1, M15 and M5 analysis snapshot.
- Durable historical evidence.
- Source candle references.
- Evidence identity and lifecycle.
- Timeframe alignment.
- Historical relevance.
- Safe handling of incomplete and stale data.

Audit the existing architecture before changing code.

### Priority 5 — Independent strategy development

Develop:

- ICT.
- CRT.
- Trendline.
- Candlestick.
- Volume and Volatility.
- Session and News.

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

### Priority 7 — Six-tab Analyst interface

Implement the approved interface over one shared analysis snapshot.

Tab switching must not rerun analysis or alter the decision.

### Priority 8 — Shared risk and Paper execution

Complete the shared risk layer and automated Paper lifecycle.

Include:

- Consecutive-loss lockout.
- Daily loss protection.
- Persistent trade lifecycle.
- Duplicate prevention.
- Position management.
- Performance reporting.

### Priority 9 — Performance evaluation

Evaluate sustained Paper performance, drawdown, expectancy, execution quality and risk compliance.

### Priority 10 — MT5 DEMO execution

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

## 12. Latest Recorded GitHub Source Inventory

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

## 13. Important Project and Trading Reference Documents

Project documents:

- `docs/BUILD_PLAN.md` — detailed implementation plan.
- `docs/ANALYST_INTERFACE_SPEC.md` — approved Analyst interface.
- `docs/CHART_ANNOTATION_CONTRACT.md` — annotation structure and behaviour.
- `docs/PAPER_TRADING_RISK_RULES.md` — Paper risk rules.

Foundational trading references supplied by the user:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

Use the relevant source when specifying its strategy.

Preserve its terminology and stated rules. Identify unresolved gaps rather than silently inventing rules or replacing the methodology with generic trading knowledge.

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
- Preserve working functionality unless a verified defect requires a change.

---

## 15. Current Handover Summary

### Accomplished

- Cloudflare Worker infrastructure established.
- Authentication and market-data storage separated.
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
- Historical backfill implementation inspected.
- Worker historical persistence and UPSERT behaviour inspected.
- Historical upload separation from live bid/ask confirmed at source level.
- WAIT correctly retained when evidence was insufficient.

### Currently being verified

- Candle API failure handling.
- Unknown timestamp handling.
- Market-closed behaviour.
- Browser offline/recovery behaviour when a second independent connection is available.
- Full historical candle continuity and OHLC integrity.
- Complete SMC methodology validation.

### Deferred or unverified

- Runtime test for stale broker tick while Worker heartbeat continues.
- Browser offline/recovery test.

### Not yet implemented or completed

- Durable historical zone/evidence lifecycle.
- Shared multi-timeframe analysis snapshot.
- Complete SMC methodology validation.
- ICT strategy.
- CRT strategy.
- Trendline strategy.
- Candlestick strategy.
- Volume and Volatility strategy.
- Session and News module.
- Common setup contract.
- Central opportunity evaluator.
- Six-tab Analyst interface.
- Complete automated Paper lifecycle.
- Paper performance reporting and forward testing.
- MT5 DEMO execution adapter.
- DEMO forward testing.
- Future LIVE evaluation.

### Immediate next checkpoint

Begin the Historical and Multi-Timeframe Intelligence Foundation.

The first action is a source audit of the existing architecture. Do not begin with a code replacement.

Outstanding runtime tests should continue when safe and practical without unnecessarily delaying this work.

---

## 16. Mandatory Working Agreement — Development Workflow

This agreement governs how the assistant and user work together on TensoFx V3.

It must be preserved in future project status updates and handovers.

### 16.1 GitHub permissions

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

### 16.2 Standard file replacement workflow

Every code change must follow this exact sequence:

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

Do not move to another file while the current file is awaiting user commitment or verification.

### 16.3 One-file-at-a-time rule

- Work on one file at a time.
- Provide complete replacement files.
- Never silently omit sections from a replacement.
- Never assume the user has committed a change.
- Never prepare the next replacement before the current one is verified.
- If the file has changed since the last inspection, fetch the latest version and reconcile the differences first.

### 16.4 Testing and verification discipline

Always distinguish:

- Source inspection.
- Source-level verification.
- User-reported runtime testing.
- Independently reproduced runtime testing.
- Deployment verification.

Never claim that code compiled, deployed or passed runtime testing without evidence.

Do not introduce risky manual tests that could destroy or disrupt an existing working setup.

### 16.5 Communication and instructions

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

### 16.6 Preserve the existing system

Before changing working components:

- Inspect their current implementation.
- Understand their dependencies.
- Identify possible side effects.
- Preserve existing working functionality.
- Avoid unnecessary database migrations.
- Avoid unnecessary MT5 Bridge changes.
- Avoid changes that consume paid services or credits without approval.

Prefer the smallest safe implementation that advances the approved architecture.

---

## 17. New-Chat Continuation Instructions

When starting a new TensoFx project chat:

1. Read `docs/PROJECT_STATUS.md` from GitHub `main`.
2. Read `docs/BUILD_PLAN.md`.
3. Read any additional project contract relevant to the immediate task.
4. Respect the Mandatory Working Agreement in Section 16.
5. Review the recorded accomplishments and outstanding work.
6. Continue from the latest verified checkpoint.

Do not restart the project, repeat completed work or assume that a previously prepared replacement was committed.

### Immediate task for the next development session

Begin the Historical and Multi-Timeframe Intelligence source audit.

Inspect the latest versions of:

- `assets/engines/analysis-engine.js`
- `assets/engines/market-context-engine.js`
- `assets/strategies/smc.js`
- `assets/core/analysis-controller.js`
- `assets/core/chart-engine.js`
- `assets/core/chart-annotation-display.js`
- `worker.js`
- `docs/CHART_ANNOTATION_CONTRACT.md`
- `docs/ANALYST_INTERFACE_SPEC.md`

Also inspect the existing database schema and candle retrieval/persistence paths before proposing any durable historical storage changes.

The audit must establish:

- What candle and timeframe data is already available to the analysis engine?
- How are analysis snapshots and module outputs represented?
- What evidence and annotation metadata already exist?
- Which historical concepts are currently retained only in memory?
- What can be reused without breaking SMC or the chart?
- Does durable historical evidence require a database change, or can the existing market candle store support the first stage?
- What is the smallest safe first implementation?

Do not propose a code replacement until the audit is complete.

---

**Final architectural principle:** TensoFx must identify what verified market data actually supports, allow each methodology to validate its own opportunity, preserve and explain evidence, distinguish fresh from stale information, and enforce deterministic risk controls. One shared intelligence and risk engine must serve separate Paper and DEMO execution adapters. Reliability, traceability and capital protection take priority over trading frequency.
