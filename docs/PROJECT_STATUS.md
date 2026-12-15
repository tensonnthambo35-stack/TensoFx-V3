
# TensoFx V3 — Project Status & Development Handover

**Status date:** 15 December 2026  
**Repository:** https://github.com/tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** `main`  
**Project:** TensoFx — Mobile-first Forex Trading Intelligence Assistant  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Hosting and backend:** Cloudflare Workers

---

## 1. Project Vision

TensoFx is a mobile-first Forex analysis assistant designed to analyse verified broker market data, recognise developing trading methodologies, explain potential opportunities and evaluate their validity and risk.

The initial release focuses on EURUSD and the following timeframes:

- M5
- M15
- H1
- H4
- D1

The system is designed to:

- Analyse market structure and price action.
- Recognise market conditions.
- Automatically identify applicable trading methodologies.
- Evaluate strategies independently.
- Identify and explain potential trading setups.
- Detect relevant price-action concepts and mark them on the chart.
- Evaluate supporting evidence and confluence.
- Distinguish potential setups from confirmed entries.
- Apply risk restrictions.
- Provide WAIT when evidence is insufficient.
- Support automated paper trading and performance analysis.
- Eventually support a separate, safeguarded MT5 DEMO execution system.

TensoFx must never fabricate prices, candles, news, evidence or trading opportunities.

A detected market concept is not automatically a trading setup. A qualified setup is not automatically an executable entry. A confirmed analytical entry is not a guarantee of profit.

---

## 2. Development and Collaboration Rules

These rules govern future development.

- GitHub `main` is the source of truth.
- Work directly on `main`; do not create unnecessary branches.
- The user manually replaces files and commits changes.
- Provide complete-file replacements rather than partial patches.
- Fetch the latest complete file from GitHub before preparing a replacement.
- Preserve existing functionality, interfaces, authentication and database records.
- Work on one file at a time.
- Provide the exact file path in a copy-ready format.
- Provide the exact commit message in a separate copy-ready format.
- Wait for confirmation of the commit before proceeding to another file.
- Never claim a change is committed, deployed, compiled or tested without verification.
- Prefer zero-budget and free-tier solutions.
- Avoid development workflows that depend on exhausted Netlify operational credits.
- The user currently works primarily from an Android phone. PC-based MT5 testing will take place when required.

Documentation must distinguish:

1. Implemented and verified.
2. Implemented in source code but not runtime-verified.
3. Agreed architectural decisions.
4. Planned features.
5. Pending implementation or testing.

A proposed feature must never be described as completed.

---

## 3. Hosting and Infrastructure

### Application infrastructure

- Source control: GitHub.
- Repository: `tensonnthambo35-stack/TensoFx-V3`.
- Branch: `main`.
- Hosting/backend: Cloudflare Workers.
- Worker name: `tensofx-v4`.
- Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
- Frontend: Cloudflare static assets from the repository's `assets/` directory.
- Market-data source: MT5 Expert Advisor.
- Broker: TemplerFX.

Netlify is no longer the primary deployment route because its operational credits were exhausted. Do not depend on Netlify Agent Runner credits.

### Cloudflare database bindings

The existing resources must be preserved.

| Binding | Resource | Responsibility |
|---|---|---|
| `DB` | `tensofx-users` | Authentication, users, accounts and paper-trading records |
| `MARKET_DB` | `tensofx_market` | Market candles and latest prices |
| `MARKET_DATA` | Existing KV namespace | Retained market-data storage |

The market database contains:

- `market_candles`
- `market_latest_prices`

**Permanent database rule:** Never delete, reset or overwrite the existing user database or its records.

Market-data ingestion and retrieval must remain separate from authentication and paper-trading records.

---

## 4. Initial Instrument and Timeframe Scope

### Initial release

Only EURUSD is active.

Supported timeframes:

- M5
- M15
- H1
- H4
- D1

Future instruments may include:

- GBPUSD
- USDJPY
- USDCHF

These are deferred until the EURUSD implementation is sufficiently stable.

The architecture should support additional instruments without requiring a redesign.

---

## 5. Current Repository Structure

The project has been reorganised into dedicated frontend, engine and strategy directories.

The agreed application structure is:

```text
TensoFx-V3/
│
├── assets/
│   ├── core/
│   │   ├── app.js
│   │   ├── chart-engine.js
│   │   ├── analysis-controller.js
│   │   └── paper-engine.js
│   │
│   ├── engines/
│   │   ├── analysis-engine.js
│   │   └── market-context-engine.js
│   │
│   ├── strategies/
│   │   └── smc.js
│   │
│   ├── index.html
│   ├── styles.css
│   ├── login.html
│   ├── manifest.webmanifest
│   ├── icon.svg
│   └── sw.js
│
├── docs/
│   ├── PROJECT_STATUS.md
│   ├── BUILD_PLAN.md
│   └── CHART_ANNOTATION_CONTRACT.md
│
├── mt5/
│   └── TensoFxBridge.mq5
│
├── auth.js
├── worker.js
├── wrangler.jsonc
├── package.json
└── README.md
```

The key architectural directories are:

- `assets/core/` — application interface, chart, analysis controller and paper-risk interface.
- `assets/engines/` — shared analysis and market-context engines.
- `assets/strategies/` — independent methodology-specific analytical modules.
- `docs/` — project status, development plan and technical contracts.
- `mt5/` — MT5 market-data bridge.

The folder reorganisation has already been completed. Do not restructure these directories again without a specific technical requirement.

The current `assets/index.html` uses the nested JavaScript paths.

Its script-loading sequence is:

1. `core/app.js`
2. `engines/analysis-engine.js`
3. `engines/market-context-engine.js`
4. `strategies/smc.js`
5. `core/analysis-controller.js`
6. `core/chart-engine.js`
7. `core/paper-engine.js`

The analysis engine loads before the modules that register with it. SMC contains automatic registration logic.

The script sequence and registration code have been inspected. Successful registration in a running browser still requires runtime verification.

---

## 6. Current Source-Code Status

The following source files and paths were checked against GitHub `main` during the 15 December 2026 handover.

| File | Current version/status |
|---|---|
| `worker.js` | Market-data and backend implementation |
| `auth.js` | Better Auth integration |
| `wrangler.jsonc` | Cloudflare Worker and asset configuration |
| `mt5/TensoFxBridge.mq5` | Version 3.10 |
| `assets/core/app.js` | Existing mobile-first application interface |
| `assets/core/chart-engine.js` | Existing advanced chart engine |
| `assets/core/analysis-controller.js` | Version 1.2.0 |
| `assets/core/paper-engine.js` | Initial paper-risk calculator |
| `assets/engines/analysis-engine.js` | Version 1.2.0 |
| `assets/engines/market-context-engine.js` | Version 1.1.0 |
| `assets/strategies/smc.js` | SMC evidence module 1.0.0 |
| `assets/index.html` | Frontend entry point with updated script paths |

Important source identifiers from the inspection:

- Analysis engine: `c6940951da7579eabec5af826d5ea61cb975f8a1`
- Market Context Engine: `2e963641e1893569df889f34f3103646939cd11e`
- Analysis Controller: `7a7671c14cd86ab1672609a74f7b40b964e882be`
- Chart Engine: `2a2b7314f6e10b94a4f4bb70c448ed1a5de474a7`
- Application interface: `c52fbee45c52a1691633b58f4c509a0e1ea3286b`
- SMC module: `a559f772708eb8c750c412353dfd37c5ca722a4d`
- Frontend entry point: `fa3e042920ff4a1e15a1e29850c32572b443409a`
- Worker: `190f6f8d8060ac1164d2d445fdf1523dbd8e9c63`
- MT5 Bridge: `be6cd39353195e1deab85143bc2deebc5003b1f0`

These are reference identifiers from this inspection. Always fetch the latest version before editing.

---

## 7. Market-Data Backend

The Worker separates market-data storage from authentication and paper-trading data.

### Main endpoints

**Live market-data upload**

`POST /api/market-data`

Receives live broker market updates and persists candle data and the latest price snapshot.

**Historical candle upload**

`POST /api/history-candles`

Persists historical candles only. It must not update the latest live bid/ask snapshot.

**Candle retrieval**

`GET /api/candles?symbol=EURUSD&timeframe=M5&limit=2000`

Retrieves stored candles chronologically, with a maximum retrieval limit of 2,000 candles.

### Backend safety rules

- GET candle retrieval remains public and read-only.
- POST endpoints require the configured Bearer API key.
- Historical backfill must use `/api/history-candles`.
- Never upload historical candles through `/api/market-data`.
- Preserve the existing 30-second live-update guard.
- Historical uploads bypass the live-update guard.
- Do not assume candle count proves timestamp continuity.
- Verify timestamps, OHLC consistency and expected candle sequences.
- Do not allow historical uploads to overwrite the latest live price snapshot.

Configured limits include:

- Maximum 500 bars per group.
- Maximum 5,000 bars per request.
- Maximum 20 candle groups.
- Batch size of 250 candles.
- Maximum retrieval of 2,000 candles.

The `persisted_bars` response represents attempted persistence statements, not independently confirmed database insertions or updates.

---

## 8. MT5 Bridge and Historical Backfill

The existing Expert Advisor is:

`mt5/TensoFxBridge.mq5`

Version: 3.10.

Its responsibilities include:

- Reading broker data from MT5.
- Supporting EURUSD and the five agreed timeframes.
- Uploading historical candles.
- Checking stored history through the Worker.
- Uploading live market data after the historical verification process.

### Historical backfill targets

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| Total | 7,500 |

These are targets, not guaranteed available history. Actual uploads depend on the broker's MT5 terminal history.

### Backfill requirements

1. Upload sequentially and resumably.
2. Keep each batch within configured limits.
3. Compare expected MT5 timestamps with stored timestamps.
4. Upload only missing timestamps when resuming.
5. Verify candle continuity for each timeframe.
6. Start live mode only after the required historical verification is complete.

The coordinated PC-based bridge test and final historical verification remain pending.

The bridge is a read-only market-data component. It must not become the live trade-execution system.

---

## 9. Current Analysis Architecture

TensoFx uses independent analytical modules rather than one strategy or indicator to determine the market.

The agreed architecture separates:

1. Market-condition recognition.
2. Independent strategy analysis.
3. Strategy availability and lifecycle.
4. Primary strategy validation.
5. Supporting evidence and confluence.
6. Central setup evaluation.
7. Entry-readiness assessment.
8. Risk and execution eligibility.

### Market Context Engine

File:

`assets/engines/market-context-engine.js`

Version: 1.1.0.

Its current responsibilities include:

- SMA20 and SMA50 trend context.
- ATR volatility.
- Confirmed swing highs and lows.
- HH/HL and LH/LL classification.
- Close-confirmed BOS and CHoCH.
- Equal highs and equal lows.
- Basic liquidity-sweep detection.
- Dealing-range premium, discount and equilibrium.
- Structural levels and explanatory notes.

This is a context and evidence module. It must not independently issue final BUY or SELL decisions.

### Independent strategy engines

The agreed strategy modules are:

| Module | Responsibility | Current status |
|---|---|---|
| SMC | Structure, liquidity, FVG, order blocks and related concepts | Initial module committed |
| ICT | ICT methodology and PD-array evidence | Pending |
| CRT | Candle-range framework and confirmation | Pending specification |
| Trendline | Trendlines, breaks, retests and confluence | Pending |
| Candlestick | Contextual candle patterns and price rejection | Pending |
| Volume & Volatility | Tick-volume activity and volatility | Pending |
| Session & News | Sessions and economic-event context | Pending |

Each strategy must have its own methodology, validation rules and invalidation criteria.

A strategy must not depend on another strategy agreeing before it can qualify its own setup.

---

## 10. SMC Foundation and Audit

File:

`assets/strategies/smc.js`

Version: 1.0.0.

The committed SMC module currently includes:

- Confirmed swing highs and lows.
- HH, HL, LH and LL structure classification.
- Close-confirmed BOS and CHoCH.
- Equal highs and equal lows.
- Liquidity-sweep detection.
- Three-candle Fair Value Gap candidates.
- Cautious order-block candidates.
- ATR-based calculations.
- Structural levels.
- Invalidation information.
- Explanatory notes.

The SMC module returns evidence, levels, invalidation information and notes. It does not yet return the agreed structured setup records or chart annotation objects.

The module contains its own registration function and attempts to register with `TensoFxAnalysis` when loaded.

The current HTML script sequence loads the analysis engine before the SMC module. This corrects the outdated claim that SMC is absent from the HTML script list.

Runtime registration and full analysis integration still require verification.

### SMC audit findings

The uploaded SMC reference was reviewed against the initial implementation.

The following corrections and extensions remain necessary:

1. Improve structure classification using coherent chronological swing sequences.
2. Refine CHoCH so that a lower-timeframe structure break does not automatically reverse higher-timeframe direction.
3. Strengthen order-block qualification using relevant structure, liquidity, displacement and mitigation context.
4. Improve FVG lifecycle detection:
   - UNTOUCHED
   - PARTIALLY_MITIGATED
   - MIDPOINT_REACHED
   - FULLY_FILLED
5. Expand liquidity recognition to include internal and external liquidity, EQH/EQL, trendline liquidity and higher-timeframe levels.
6. Improve strong and weak high/low classification.
7. Expand supply/demand, inducement and breaker-block analysis.
8. Improve multi-timeframe structure and order-flow evidence.
9. Develop a more complete confirmation-entry sequence.
10. Validate all changes against historical candles.

These are planned improvements, not completed features.

SMC must not claim to observe actual institutional orders. It identifies price-action behaviour and derives analytical inferences from broker candle data.

---

## 11. Adaptive Strategy Recognition

The system must automatically identify which methodologies are developing under current market conditions.

The user must not be required to select a primary strategy before analysis.

### Strategy lifecycle

Each strategy should be able to report:

- UNAVAILABLE — Required data or conditions are absent.
- FORMING — Initial conditions suggest a setup may be developing.
- QUALIFIED — Its own complete setup requirements are satisfied.
- INVALIDATED — Its required conditions have failed.
- EXPIRED — The opportunity is no longer valid.

Several strategies may be available simultaneously.

The system must not force a strategy to exist when its conditions are absent.

### Primary strategy rules

The primary strategy establishes its own setup validity and direction.

Supporting strategies are not mandatory conditions unless the primary methodology itself requires them.

A primary strategy may qualify even when other strategies are unavailable.

### Simultaneous and conflicting opportunities

The system must preserve multiple independently qualified opportunities.

For example, two methodologies may identify different opportunities or opposing directions.

The evaluator must:

- Preserve each opportunity's identity.
- Retain its strategy and timeframe.
- Explain the supporting evidence.
- Identify shared evidence.
- Identify genuine conflicts.
- Avoid automatically selecting a winner through majority voting.

If opposing qualified opportunities cannot be safely resolved, the final decision must be WAIT.

---

## 12. Setup Data Contract and Confluence

The common architecture must distinguish context modules from strategy modules.

### Context modules

Context-only modules provide information such as:

- Market trend.
- Volatility.
- Market structure.
- Trading session.
- Higher-timeframe context.
- Market condition.

They do not have to return an empty `setups` array.

### Strategy modules

Strategy modules provide their own structured setup records when applicable.

The proposed common setup structure is:

```javascript
{
  setup_id: "SMC_EURUSD_M15_001",
  strategy_id: "smc",
  direction: "BULLISH",
  status: "FORMING",
  timeframe: "M15",

  conditions: {
    required: [],
    passed: [],
    failed: [],
    unknown: []
  },

  entry: {
    status: "NOT_READY",
    trigger: null,
    zone: null
  },

  invalidation: [],
  evidence_ids: [],
  supporting_concepts: []
}
```

This is an illustrative contract, not a currently implemented output.

The common engine must preserve its existing interfaces while supporting optional strategy outputs such as `setups` and `annotations`.

### Confluence principles

- No majority voting.
- No forced agreement between strategies.
- No double-counting overlapping evidence.
- Shared market events must retain their underlying identity.
- Supporting evidence may strengthen or weaken an opportunity.
- Missing supporting evidence must not automatically invalidate a primary setup.
- Ordinary disagreement must reduce confidence or produce a warning, not automatically veto a valid setup.
- Critical invalidation, failed mandatory entry conditions and risk restrictions remain binding.

### Separate evaluation properties

The system must distinguish:

1. Setup validity.
2. Supporting strength.
3. Entry readiness.
4. Execution eligibility.

These properties must not be treated as interchangeable.

---

## 13. Signal Classification

The agreed signal classes are:

### Potential BUY / SELL

A primary strategy independently qualifies its setup.

Supporting confluence may be limited or incomplete.

This is a strategy-level opportunity, not necessarily an executable entry.

### Strong Potential BUY / SELL

A qualified primary strategy receives meaningful additional confirmation from relevant and sufficiently independent evidence.

Strength must be based on quality, relevance, independence, timeframe alignment, market context and conflicts—not the number of strategies agreeing.

### Confirmed BUY / SELL

The primary strategy's required entry trigger has occurred, the setup remains valid, and mandatory risk and execution checks pass.

Confirmation means that defined analytical requirements have been satisfied. It does not guarantee profit.

### WAIT

WAIT is required when:

- No strategy has qualified.
- A setup is still forming.
- Mandatory entry conditions have not occurred.
- Market data is stale, unreliable or incomplete.
- The setup has expired or been invalidated.
- Critical risk restrictions prevent execution.
- Conflicting qualified opportunities cannot be safely resolved.

BUY and SELL decisions remain disabled in the current analysis-engine implementation. The engine currently returns NEUTRAL bias and WAIT.

---

## 14. Chart Annotation System

The user requires automatic chart marking of relevant concepts whenever they are detected.

Examples include:

- BOS.
- CHoCH.
- Swing highs and lows.
- Equal highs and lows.
- Liquidity pools and sweeps.
- Fair Value Gaps.
- Order Blocks.
- CRT ranges.
- Trendlines and trendline breaks.
- Entry, stop-loss and take-profit levels when supported by a validated setup.

### Important distinction

A detected concept is not automatically:

- A qualified setup.
- A confirmed entry.
- An executable trade.
- A paper trade.

Concepts may be marked even while their strategy is still FORMING.

### Dedicated contract

The committed specification is:

`docs/CHART_ANNOTATION_CONTRACT.md`

Current document status: **Proposed — Foundation**.

It defines:

- Shared annotation data structure.
- Concept identity.
- Symbol and timeframe.
- Annotation geometry.
- Direction and lifecycle.
- Coordinates.
- Strategy associations.
- Evidence references.
- Explanations.
- Chart selection and details.
- Paper-trade associations.
- Reliability and safety requirements.

### Required annotation geometries

- LINE
- ZONE
- MARKER
- RANGE
- TRENDLINE

### Required concept lifecycle

- DETECTED
- CANDIDATE
- QUALIFIED
- PARTIALLY_MITIGATED
- MIDPOINT_REACHED
- FULLY_MITIGATED
- INVALIDATED
- EXPIRED

### Current implementation status

The chart engine already exposes:

- `setAnnotations()`
- `clearAnnotations()`

However, its current basic annotation path accepts price-based annotation objects containing `price` and `type`.

The full shared annotation contract—including zones, ranges, trendlines, complete lifecycle management and accurate geometry-aware interaction—has not yet been implemented.

The analysis engine does not yet aggregate and publish the agreed annotation collection.

The analysis controller and chart engine therefore still require integration work.

### Required interaction

Selecting an annotation should reveal:

- Concept name.
- Symbol and timeframe.
- Direction.
- Lifecycle status.
- Price boundaries or relevant level.
- Detection reason.
- Evidence.
- Strategy associations.
- Mitigation and invalidation information.

Users should be able to filter annotation categories to avoid chart clutter.

A paper trade may reference an annotation only after the paper engine successfully records the simulated trade.

The annotation system must not independently create BUY or SELL signals.

---

## 15. Chart and Frontend Status

The frontend is located in `assets/`.

The application is designed as a mobile-first interface.

The chart engine currently:

- Supports EURUSD.
- Supports M5, M15, H1, H4 and D1.
- Retrieves stored candles from Cloudflare.
- Separates historical candle data from the latest live price.
- Displays tick-volume bars.
- Includes chart navigation and interaction features.
- Provides expanded chart functionality.
- Exposes a basic annotation API.
- Publishes candle updates to the analysis controller.

The analysis controller:

- Receives candle updates.
- Sends validated data to the analysis engine.
- Stores the latest analysis result.
- Publishes the `tensofx:analysis-updated` event.
- Renders structured analysis in the Analyst interface.
- Displays data freshness and Worker receipt age.

The existing application interface includes:

- Home dashboard.
- Markets.
- AI Analyst.
- Signals.
- Paper Trading.
- Profile and preferences.

The analyst mode selector and conversational question interface are not yet a complete AI-powered analytical service.

The interface must never present disconnected or stale data as a current trading opportunity.

---

## 16. Volume Data Interpretation

Forex is decentralised.

MT5 commonly provides tick volume, measuring price-update activity rather than centralised traded volume across the entire Forex market.

Therefore:

- Label the available data as tick volume.
- Do not represent it as total global Forex volume.
- Any cumulative volume delta calculation must be qualified as a broker-feed activity proxy.
- Volume must be supporting context, not an independent trade trigger.

---

## 17. Paper Trading Status

The current file is:

`assets/core/paper-engine.js`

It provides an initial risk calculator.

Existing functionality includes:

- Configurable starting balance.
- Fixed-dollar and percentage risk preferences.
- Structural stop-loss calculations.
- Optional take-profit calculations.
- Broker pip-size and pip-value checks.
- Lot-size calculations.
- Minimum-lot and lot-step validation.
- Risk warnings when broker minimum volume exceeds preferred risk.

Current default configuration includes:

- Starting balance: USD 15.
- Fixed risk preference: USD 1.50.
- Daily loss limit configuration: 10%.

These are software configuration defaults, not recommendations to trade live.

### Remaining development

The current engine is not a complete automated paper-trading system.

Pending features include:

- Automatic qualifying-setup detection.
- Simulated trade opening.
- Open-position tracking.
- Stop-loss and take-profit monitoring.
- Trade closure and outcome recording.
- Persistent trade journal.
- Win rate and performance statistics.
- Daily loss-limit enforcement.
- Strategy-specific performance reporting.
- Setup and annotation references in trade records.

Paper trading must remain separate from real MT5 execution.

---

## 18. News and Fundamental Analysis

The future news module should:

- Retrieve reliable economic-calendar or news information.
- Identify affected currencies.
- Classify expected directional impact when evidence supports it.
- Identify high-impact events.
- Distinguish expected impact from confirmed market reaction.
- Apply suitable risk restrictions around major releases.
- Explain the evidence behind its classification.

News must not independently force a BUY or SELL decision.

No news outcome or market reaction may be fabricated.

---

## 19. Separate MT5 DEMO Execution

Live order execution is not part of the current market-data bridge.

A separate MT5 execution Expert Advisor may be developed after the analytical and paper-trading systems are sufficiently validated.

It must include:

- DEMO-account verification.
- Mandatory risk controls.
- Maximum position limits.
- Duplicate-order prevention.
- Stop-loss validation.
- Execution reconciliation.
- Spread and slippage checks.
- Emergency disable functionality.

The market-data bridge must remain read-only.

No real-money execution should be introduced as part of the initial release.

---

## 20. Reference Materials

The following user-provided documents form the foundational reference library for strategy development:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

These sources should guide the terminology, concepts and rules of their respective analytical modules.

Do not claim that a source specifies a methodology when it does not.

ICT and SMC must remain distinct methodologies even where they share concepts.

CRT requires a separate agreed specification before implementation. An ICT three-bar swing must not automatically be treated as CRT.

---

## 21. Current Development Roadmap

### Stage 1 — Documentation and architecture alignment

- Maintain the established folder structure.
- Update the project-status document.
- Align the development plan with the latest decisions.
- Maintain the dedicated chart annotation contract.
- Define common strategy and annotation interfaces.
- Preserve existing Phase 2 functionality.

### Stage 2 — Analysis architecture integration

- Verify the current module registration sequence.
- Verify SMC execution through the analysis engine.
- Define optional setup and annotation outputs.
- Preserve context-only module compatibility.
- Implement central strategy-result aggregation.

### Stage 3 — SMC audit and improvement

- Correct structural classification.
- Improve CHoCH context.
- Improve order-block qualification.
- Correct FVG mitigation lifecycle.
- Expand liquidity analysis.
- Add missing SMC concepts.
- Validate against historical candles.

### Stage 4 — Independent strategy development

- Implement ICT.
- Define and implement CRT.
- Implement Trendline analysis.
- Implement Candlestick analysis.
- Implement Volume and Volatility analysis.
- Implement Session and News analysis.

Every strategy must be independently testable.

### Stage 5 — Adaptive recognition and confluence

- Identify available and developing strategies.
- Validate independent setup requirements.
- Identify primary opportunities automatically.
- Assess supporting evidence.
- Prevent double-counting.
- Handle simultaneous and opposing opportunities.
- Implement explainable confidence assessment.

### Stage 6 — Chart annotation integration

- Validate annotation objects.
- Implement shared annotation aggregation.
- Support all five geometries.
- Implement concept lifecycle transitions.
- Add annotation details and filtering.
- Link annotations to strategy setups.
- Link confirmed entries to paper trades only after successful paper execution.

### Stage 7 — Entry and risk evaluation

- Implement mandatory entry-trigger validation.
- Implement setup invalidation and expiry.
- Integrate position sizing and risk checks.
- Enforce WAIT conditions.
- Validate final decision logic.

### Stage 8 — Market-data verification

- Complete MT5 bridge integration checks.
- Perform historical EURUSD backfill.
- Verify all five timeframes.
- Validate timestamp continuity and OHLC.
- Confirm live-data freshness.

### Stage 9 — Automated paper trading

- Connect eligible opportunities to paper trading.
- Implement simulated trade lifecycles.
- Add trade journaling.
- Enforce risk limits.
- Produce performance statistics.

### Stage 10 — News, DEMO execution and forward testing

- Integrate reliable news information.
- Develop the separate MT5 DEMO execution EA.
- Verify execution safeguards.
- Forward-test strategies and risk controls.
- Measure drawdown, spread and slippage.
- Do not claim profitability without sufficient evidence.

---

## 22. Immediate Development Priorities

The next work should follow this order:

1. Reconcile this project-status document with the current repository and agreed architecture.
2. Align `docs/BUILD_PLAN.md` with the latest architecture and development sequence.
3. Retain `docs/CHART_ANNOTATION_CONTRACT.md` as the dedicated annotation specification.
4. Verify SMC registration and runtime output.
5. Define the common strategy setup output contract.
6. Define the optional annotation output contract.
7. Correct the existing SMC implementation using the audit findings.
8. Integrate validated annotations into the chart.
9. Continue with the remaining independent strategies.
10. Implement adaptive recognition and final evaluation only after the required strategy outputs are available.

Do not restructure the folder arrangement again.

Do not create duplicate SMC implementations.

Do not begin a second chart engine or duplicate existing functionality.

---

## 23. Permanent Safety and Engineering Rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force BUY or SELL.
- WAIT is the default when evidence is insufficient.
- Never use stale data as fresh market evidence.
- Never treat historical analysis as live confirmation.
- Never treat tick volume as total global Forex volume.
- Never claim direct access to institutional orders.
- Never use simple majority voting.
- Never double-count overlapping evidence.
- Never require supporting strategies to agree unless the primary methodology itself requires it.
- Never treat a detected concept as a qualified setup.
- Never treat a potential setup as a confirmed entry.
- Never treat a confirmed analytical entry as guaranteed profit.
- Never remove invalidation checks to increase signal frequency.
- Never mix market-data collection with order execution.
- Never mix paper trading with real order execution.
- Never overwrite existing authentication or database records.
- Never bulk-shift historical timestamps using assumptions.
- Preserve existing application interfaces unless an approved technical change requires modification.
- Test every integration before declaring it complete.
- Keep the initial release EURUSD-only until it is sufficiently validated.

---

## 24. Latest Verified Handover

As of 15 December 2026:

### Established

- GitHub `main` remains the source of truth.
- Cloudflare Worker infrastructure is established.
- Existing user and market-data database bindings are defined.
- The EURUSD-first configuration remains in place.
- The five agreed timeframes remain in scope.
- The frontend folder reorganisation has been completed.
- The analysis engine is present in `assets/engines/`.
- The market-context engine is present in `assets/engines/`.
- The SMC module is present in `assets/strategies/`.
- The frontend HTML contains the updated script paths and loads SMC after the analysis engine.
- SMC contains automatic registration logic.
- The analysis controller publishes `tensofx:analysis-updated`.
- The chart engine exposes a basic annotation API.
- The dedicated chart annotation contract has been committed.
- The adaptive strategy recognition and confluence architecture has been documented.

### Implemented but not fully verified

- SMC module runtime registration.
- Complete SMC execution through the analysis pipeline.
- Full chart-to-analysis integration under live MT5 data.
- End-to-end annotation rendering.

### Agreed but not yet implemented

- Common structured strategy setup records.
- Optional annotation aggregation in the analysis engine.
- Full adaptive strategy recognition.
- Independent setup qualification for each methodology.
- Supporting evidence and conflict evaluation.
- Central entry-readiness and execution-eligibility assessment.
- Full chart annotation geometry and lifecycle.
- Automated paper-trade execution and journaling.

### Still pending

- SMC audit corrections.
- ICT implementation.
- CRT specification and implementation.
- Trendline and Candlestick modules.
- Volume and Volatility analysis.
- Session and News analysis.
- Historical backfill verification.
- Coordinated PC-based MT5 bridge testing.
- Automated paper trading.
- Separate MT5 DEMO execution.
- Forward testing.

The current analysis engine still defaults to NEUTRAL bias and WAIT. No live BUY/SELL decision system or completed automated paper-trading system should be claimed.

**Next checkpoint:** Align `docs/BUILD_PLAN.md` with this status and the agreed architecture before making further application-code changes.

---

**Final principle:** TensoFx must identify what the market actually provides, allow each methodology to validate its own opportunity, explain the evidence, mark relevant concepts and apply independent risk controls. It must never force a trade merely because the system is expected to produce a signal.
