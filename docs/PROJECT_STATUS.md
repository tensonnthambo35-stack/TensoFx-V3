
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

- GitHub `main` is the source of truth.
- Work directly on `main`; avoid unnecessary branches.
- The user manually replaces files and commits changes.
- Provide complete-file replacements rather than partial patches.
- Fetch the latest complete file from GitHub before preparing a replacement.
- Preserve existing functionality, interfaces, authentication and database records.
- Work on one file at a time.
- Provide the exact file path in a copy-ready format.
- Provide the exact commit message separately.
- Wait for confirmation of the commit before proceeding to another file.
- Never claim a change is committed, deployed, compiled or tested without verification.
- Prefer zero-budget and free-tier solutions.
- Avoid workflows dependent on exhausted Netlify operational credits.
- The user currently works primarily from an Android phone. PC-based MT5 testing is performed when required.

Documentation must distinguish:

1. Implemented and runtime-verified.
2. Implemented in source code but not runtime-verified.
3. User-reported runtime observations.
4. Agreed architectural decisions.
5. Planned features.
6. Pending implementation or testing.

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

Existing resources must be preserved.

| Binding | Resource | Responsibility |
|---|---|---|
| `DB` | `tensofx-users` | Authentication, users, accounts and paper-trading records |
| `MARKET_DB` | `tensofx_market` | Market candles and latest prices |
| `MARKET_DATA` | Existing KV namespace | Retained market-data storage |

The market database contains:

- `market_candles`
- `market_latest_prices`

**Permanent database rule:** Never delete, reset or overwrite the existing user database or its records.

Market-data ingestion and retrieval must remain separate from authentication and paper-trading data.

---

## 4. Initial Instrument and Timeframe Scope

Only EURUSD is active in the initial release.

Supported timeframes:

- M5
- M15
- H1
- H4
- D1

Future instruments may include GBPUSD, USDJPY and USDCHF. These are deferred until EURUSD is sufficiently stable.

The architecture should support additional instruments without requiring a redesign.

---

## 5. Current Repository Structure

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

The folder reorganisation has been completed. Do not restructure these directories again without a specific technical requirement.

The current frontend script-loading sequence is:

1. `core/app.js`
2. `engines/analysis-engine.js`
3. `engines/market-context-engine.js`
4. `strategies/smc.js`
5. `core/analysis-controller.js`
6. `core/chart-engine.js`
7. `core/paper-engine.js`

The analysis engine loads before the modules that register with it. SMC contains automatic registration logic.

---

## 6. Current Source-Code Status

The following source identifiers were recorded during the 15 December 2026 repository inspection.

| File | Recorded version/status |
|---|---|
| `worker.js` | Market-data and backend implementation |
| `auth.js` | Better Auth integration |
| `wrangler.jsonc` | Cloudflare Worker and asset configuration |
| `mt5/TensoFxBridge.mq5` | Version 3.10 |
| `assets/core/app.js` | Mobile-first application interface |
| `assets/core/chart-engine.js` | Advanced chart engine |
| `assets/core/analysis-controller.js` | Version 1.2.0 |
| `assets/core/paper-engine.js` | Initial paper-risk calculator |
| `assets/engines/analysis-engine.js` | Version 1.2.0 |
| `assets/engines/market-context-engine.js` | Version 1.1.0 |
| `assets/strategies/smc.js` | SMC evidence module; recorded version 1.0.0 |
| `assets/index.html` | Frontend entry point |

Recorded source identifiers:

- Analysis engine: `c6940951da7579eabec5af826d5ea61cb975f8a1`
- Market Context Engine: `2e963641e1893569df889f34f3103646939cd11e`
- Analysis Controller: `7a7671c14cd86ab1672609a74f7b40b964e882be`
- Chart Engine: `2a2b7314f6e10b94a4f4bb70c448ed1a5de474a7`
- Application interface: `c52fbee45c52a1691633b58f4c509a0e1ea3286b`
- SMC module: `a559f772708eb8c750c412353dfd37c5ca722a4d`
- Frontend entry point: `fa3e042920ff4a1e15a1e29850c32572b443409a`
- Worker: `190f6f8d8060ac1164d2d445fdf1523dbd8e9c63`
- MT5 Bridge: `be6cd39353195e1deab85143bc2deebc5003b1f0`

These are historical inspection references. Always fetch the latest file before editing.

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
- Historical uploads must not overwrite the latest live price snapshot.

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

### User-reported runtime test results — 15 December 2026

The user tested MT5 Bridge v3.10 on the PC and reported:

- MT5 bridge connection established successfully.
- Historical candle backfill completed successfully.
- Live fresh market data was retrieved.
- Data was being received by the Cloudflare Worker.
- The chart successfully rendered historical and incoming candles.
- Chart markings were visible while the bridge was connected.

The user also confirmed that EURUSD timeframe switching and chart zoom worked.

**Verification classification:** User-reported successful runtime testing. These results have not been independently reproduced by the assistant.

### Historical backfill requirements

1. Upload sequentially and resumably.
2. Keep each batch within configured limits.
3. Compare expected MT5 timestamps with stored timestamps.
4. Upload only missing timestamps when resuming.
5. Verify candle continuity for each timeframe.
6. Start live mode only after the required historical verification is complete.

Although the user reports successful backfill, a complete independent audit of all 7,500 target candles, timestamp continuity and OHLC consistency remains pending.

The bridge is a read-only market-data component. It must not become the live trade-execution system.

---

## 9. Offline and Stale-Data Behaviour

### User-performed offline test — 15 December 2026

After successfully testing the bridge, the user disconnected the PC from Wi-Fi while observing TensoFx.

The following behaviour was observed:

| Component | Observed result |
|---|---|
| MT5 connection | Disconnected |
| Data freshness | STALE |
| Historical candles | Continued displaying |
| Chart annotations/markings | No longer displayed |
| Price line | Yellow, indicating stale data |
| Worker log | `live update not confirmed` |
| Candle timestamp | Last known candle timestamp retained |

### Interpretation

The observations indicate that the application distinguishes between retained historical market information and confirmed live updates.

The retained candle timestamp is important because the system does not appear to invent a newer candle timestamp merely because the connection has been lost.

The yellow price line provides a visual stale-data indication.

**Verification classification:** User-observed offline behaviour. The observations are not yet proof that every component of the stale-data protection system is complete.

### Outstanding investigation

The disappearance of chart annotations after disconnection requires investigation.

Questions to resolve:

1. Are annotations cleared when the live connection is lost?
2. Are annotations dependent on a fresh analysis event?
3. Can previously calculated annotations remain visible while clearly labelled as historical or stale?
4. Does the application prevent stale analysis from being presented as a fresh opportunity?
5. Does the Analyst interface consistently communicate stale-data status?
6. Does the analysis controller suppress new analysis when market data is not sufficiently fresh?

### Required stale-data safety behaviour

- Retained candles may remain visible.
- Historical information must retain its original timestamps.
- The interface must visibly identify stale market data.
- A stale price must never be represented as a confirmed live price.
- A stale analysis must never be presented as a fresh trading opportunity.
- New signal confirmation must require valid and sufficiently fresh market data.
- Historical annotations may be retained if clearly labelled as historical/stale and if their lifecycle remains accurate.
- Loss of connectivity must not silently convert old data into fresh evidence.

These are required safety behaviours. Their complete implementation still needs verification.

---

## 10. Current Analysis Architecture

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

Recorded version: 1.1.0.

Its responsibilities include:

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

## 11. SMC Foundation and Audit

File:

`assets/strategies/smc.js`

Recorded version: 1.0.0.

The initial SMC implementation includes:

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

The module returns evidence, levels, invalidation information and notes. It does not yet return the agreed structured setup records or chart annotation objects.

The SMC module contains automatic registration logic.

### SMC audit findings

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

## 12. First Analyst Runtime Output

The user supplied the first complete analysis output generated by TensoFx on EURUSD H4 on 15 December 2026.

### Reported market and data status

- Instrument: EURUSD.
- Timeframe: H4.
- MT5 connection: MT5 LIVE.
- Market status reported by the application: OPEN.
- Session reported by the application: SYDNEY_TOKYO_OVERLAP.
- Active sessions reported: SYDNEY, TOKYO.
- Data status: FRESH DATA.
- Candles analysed: 250.
- Worker receipt age at the time of the report: 19 seconds.

These are values reported by the application, not independent verification of the market session or broker status.

### Analysis result

| Property | Reported result |
|---|---|
| Directional bias | NEUTRAL |
| Decision | WAIT |
| Evidence quality | INSUFFICIENT |
| Trend | DOWN |
| Market structure | RANGING |
| Volatility | NORMAL |
| Session context | UNASSESSED |
| Registered modules | 2 |
| Executed modules | 2 |
| Verified evidence items | 14 |

### Identified evidence

The output contained:

- One unresolved market-structure finding.
- Two equal-high findings.
- Three equal-low findings.
- Three bullish FVG findings.
- Four bearish FVG findings.

The seven FVG findings included:

- Fully mitigated bullish FVGs.
- A bearish FVG whose midpoint had been reached.
- Fully mitigated bearish FVGs.
- Partially mitigated bearish FVGs.
- One untouched bearish FVG reported around 1.07489–1.07497 with MEDIUM strength.

The untouched FVG is a detected market concept, not an independently qualified SELL setup.

### Initial observations requiring investigation

1. The application reported DOWN trend while market structure was RANGING. These classifications must be examined separately because they may represent different analytical dimensions.
2. The reported equal-low cluster around 1.09556 was above the reported equal-high cluster around 1.09254. This should be checked against the source candles and swing-classification logic.
3. FVG lifecycle and mitigation classifications require validation against historical OHLC data.
4. Session classification requires verification against the intended timezone and session boundaries.
5. The two executed modules indicate that analytical coverage remains limited.
6. The system appropriately returned WAIT when evidence quality was insufficient.

**Verification classification:** User-supplied runtime output. The result has been reviewed, but its underlying calculations have not yet been independently reproduced.

### Analysis safety

The system must not convert a detected FVG, EQH, EQL or other individual concept directly into a BUY or SELL signal.

WAIT remains appropriate when a complete setup and its mandatory entry conditions have not been established.

---

## 13. Adaptive Strategy Recognition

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

The evaluator must:

- Preserve each opportunity's identity.
- Retain its strategy and timeframe.
- Explain the supporting evidence.
- Identify shared evidence.
- Identify genuine conflicts.
- Avoid automatically selecting a winner through majority voting.

If opposing qualified opportunities cannot be safely resolved, the final decision must be WAIT.

---

## 14. Setup Data Contract and Confluence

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

The system must distinguish:

1. Setup validity.
2. Supporting strength.
3. Entry readiness.
4. Execution eligibility.

---

## 15. Signal Classification

### Potential BUY / SELL

A primary strategy independently qualifies its setup.

This is a strategy-level opportunity, not necessarily an executable entry.

### Strong Potential BUY / SELL

A qualified primary strategy receives meaningful additional confirmation from relevant and sufficiently independent evidence.

Strength must be based on quality, relevance, independence, timeframe alignment, market context and conflicts—not the number of strategies agreeing.

### Confirmed BUY / SELL

The primary strategy's required entry trigger has occurred, the setup remains valid, and mandatory risk and execution checks pass.

Confirmation does not guarantee profit.

### WAIT

WAIT is required when:

- No strategy has qualified.
- A setup is still forming.
- Mandatory entry conditions have not occurred.
- Market data is stale, unreliable or incomplete.
- The setup has expired or been invalidated.
- Critical risk restrictions prevent execution.
- Conflicting qualified opportunities cannot be safely resolved.

The first supplied runtime analysis returned NEUTRAL bias and WAIT.

A complete BUY/SELL decision system has not yet been verified.

---

## 16. Chart Annotation System

The user requires automatic chart marking of relevant concepts.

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

### Dedicated contract

The dedicated specification is:

`docs/CHART_ANNOTATION_CONTRACT.md`

It defines the proposed:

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

### Required geometries

- LINE
- ZONE
- MARKER
- RANGE
- TRENDLINE

### Required lifecycle

- DETECTED
- CANDIDATE
- QUALIFIED
- PARTIALLY_MITIGATED
- MIDPOINT_REACHED
- FULLY_MITIGATED
- INVALIDATED
- EXPIRED

### User-reported chart runtime results

The user reported that:

- The chart successfully rendered candles after connecting the MT5 bridge.
- Chart markings were visible while live data was being received.
- EURUSD timeframe switching worked.
- Chart zoom worked.
- After disconnecting the PC from Wi-Fi, the candles remained visible but annotations were no longer displayed.

These observations establish that chart rendering and annotation display were working during the connected test. They also identify an outstanding issue with annotation persistence or rendering after disconnection.

### Setup-focused annotation display — agreed design decision

The user has requested that the chart should not be overcrowded with every detected concept.

The system should separate:

1. Concept detection.
2. Evidence storage.
3. Setup qualification.
4. Annotation importance assessment.
5. Chart visibility and filtering.

Reducing visible markings must not delete, weaken or suppress the underlying analytical detection process.

### Default chart display

The default chart should prioritise:

- Qualified or active setup zones.
- Relevant entry areas.
- SL/TP levels only when supported by a validated setup and risk rules.
- Essential supporting market structure.
- Important invalidation levels.
- Relevant, high-quality supporting concepts.

### Hidden by default

The default view should avoid displaying:

- Fully mitigated FVGs that no longer matter to the active setup.
- Minor swing points.
- Unqualified liquidity clusters.
- Concepts unrelated to an active setup.
- Repetitive or low-importance observations.

### Advanced Analysis mode

An optional Advanced Analysis mode may display:

- All detected concepts.
- Historical FVGs and lifecycle information.
- EQH/EQL clusters.
- Additional structure markings.
- Supporting and lower-priority observations.

### Annotation importance categories

| Importance | Examples |
|---|---|
| CRITICAL | Setup invalidation, confirmed entry triggers, major structural breaks |
| HIGH | Qualified FVGs, relevant OBs, significant liquidity |
| MEDIUM | Supporting BOS/CHoCH, relevant swings, confluence |
| LOW | Minor swings, unqualified FVGs, ordinary observations |

Importance must be based on relevance, validity, lifecycle, setup association and analytical significance.

A concept must not be labelled CRITICAL simply because it is visually prominent.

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

The annotation system must not independently create BUY or SELL signals.

### Implementation status

The chart engine exposes a basic annotation API.

The complete shared annotation contract, setup-focused filtering, annotation lifecycle integration and reliable offline annotation behaviour remain pending verification and implementation.

---

## 17. Chart and Frontend Status

The frontend is located in `assets/`.

The application is designed as a mobile-first interface.

### User-reported successful runtime behaviour

- EURUSD candles render when data is available.
- Timeframe switching works.
- Chart zoom works.
- Chart annotations render during the connected MT5 test.
- Historical candles remain visible after the PC disconnects.
- The price line changes to yellow in the observed stale-data state.

### Existing chart and application responsibilities

The chart engine:

- Retrieves stored candles from Cloudflare.
- Separates historical candle data from the latest live price.
- Displays tick-volume bars.
- Provides chart navigation and interaction.
- Exposes an annotation API.
- Publishes candle updates to the analysis controller.

The analysis controller:

- Receives candle updates.
- Sends validated data to the analysis engine.
- Stores the latest analysis result.
- Publishes `tensofx:analysis-updated`.
- Renders structured analysis in the Analyst interface.
- Displays data freshness and Worker receipt age.

### Existing application sections

- Home dashboard.
- Markets.
- AI Analyst.
- Signals.
- Paper Trading.
- Profile and preferences.

The analyst mode selector and conversational question interface are not yet a complete AI-powered analytical service.

### Outstanding frontend checks

- Investigate annotation disappearance after disconnection.
- Confirm stale-data labelling across all relevant screens.
- Confirm old analysis is not presented as fresh.
- Confirm annotation filtering does not interfere with concept detection.
- Verify that chart and Analyst freshness indicators remain consistent.

---

## 18. Volume Data Interpretation

Forex is decentralised.

MT5 commonly provides tick volume, measuring price-update activity rather than centralised traded volume across the entire Forex market.

Therefore:

- Label the available data as tick volume.
- Do not represent it as total global Forex volume.
- Any cumulative volume delta calculation must be qualified as a broker-feed activity proxy.
- Volume must be supporting context, not an independent trade trigger.

---

## 19. Paper Trading Status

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

## 20. News and Fundamental Analysis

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

## 21. Separate MT5 DEMO Execution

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

## 22. Reference Materials

The following user-provided documents form the foundational reference library for strategy development:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

These sources should guide terminology, concepts and rules for their respective analytical modules.

Do not claim that a source specifies a methodology when it does not.

ICT and SMC must remain distinct methodologies even where they share concepts.

CRT requires a separate agreed specification before implementation. An ICT three-bar swing must not automatically be treated as CRT.

---

## 23. Current Development Roadmap

### Stage 1 — Documentation and architecture alignment

- Maintain the established folder structure.
- Update the project-status document.
- Align the development plan with the latest decisions.
- Maintain the dedicated chart annotation contract.
- Define common strategy and annotation interfaces.
- Preserve existing functionality.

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
- Implement setup-focused default display.
- Add optional Advanced Analysis display.
- Resolve offline annotation behaviour.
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
- Audit historical EURUSD backfill.
- Verify all five timeframes.
- Validate timestamp continuity and OHLC.
- Confirm live-data freshness.
- Test disconnected and stale-data behaviour.
- Confirm stale-data protection prevents fresh signal confirmation.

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

## 24. Immediate Development Priorities

The next work should follow this order:

1. Update and verify this project-status document.
2. Update `docs/CHART_ANNOTATION_CONTRACT.md` with the setup-focused display, importance categories, filtering and offline behaviour requirements.
3. Align `docs/BUILD_PLAN.md` with the updated architecture and runtime test results.
4. Investigate why annotations disappear when MT5 disconnects.
5. Verify stale-data handling and protection against fresh signal generation from stale data.
6. Verify SMC registration and runtime output.
7. Define the common strategy setup output contract.
8. Define optional annotation output aggregation.
9. Correct the existing SMC implementation using the audit findings.
10. Integrate validated annotations into the chart.
11. Continue with the remaining independent strategies.
12. Implement adaptive recognition and final evaluation only after the required strategy outputs are available.

Do not restructure the folder arrangement again.

Do not create duplicate SMC implementations.

Do not begin a second chart engine or duplicate existing functionality.

---

## 25. Permanent Safety and Engineering Rules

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

## 26. Latest Verified Handover

**Status date: 15 December 2026**

### A. User-reported runtime verified

The user reported successful testing of:

- MT5 Bridge v3.10 connection.
- Historical candle backfill.
- Live market-data retrieval.
- Cloudflare Worker data receipt.
- EURUSD chart candle rendering.
- EURUSD timeframe switching.
- Chart zoom.
- Chart annotation rendering while connected to MT5.

These results are user-reported runtime evidence and have not been independently reproduced by the assistant.

### B. User-observed offline behaviour

After the PC was disconnected from Wi-Fi, the user observed:

- MT5 connection displayed as disconnected.
- Data freshness displayed as STALE.
- Historical candles remained visible.
- Chart annotations disappeared.
- Price line changed to yellow to indicate stale data.
- Worker log reported `live update not confirmed`.
- Last known candle timestamp was retained.

This confirms the reported offline observations, but does not establish that every stale-data safety mechanism is complete.

### C. First Analyst output reviewed

The first supplied EURUSD H4 analysis reported:

- Directional bias: NEUTRAL.
- Decision: WAIT.
- Evidence quality: INSUFFICIENT.
- Trend: DOWN.
- Market structure: RANGING.
- Volatility: NORMAL.
- Two registered and executed modules.
- Fourteen evidence items.

The output and its initial audit observations are recorded in Section 12.

### D. Established project foundations

- GitHub `main` remains the source of truth.
- Cloudflare Worker infrastructure is established.
- Existing user and market-data database bindings are defined.
- EURUSD remains the initial instrument.
- Five agreed timeframes remain in scope.
- Frontend folder reorganisation is complete.
- Analysis engine and market-context engine are present.
- SMC module is present.
- Frontend HTML contains the updated script paths.
- Analysis controller publishes `tensofx:analysis-updated`.
- Chart engine exposes an annotation API.
- Dedicated chart annotation documentation exists.
- Adaptive strategy recognition and confluence architecture have been documented.

### E. Agreed but not yet implemented or fully verified

- Common structured strategy setup records.
- Optional annotation aggregation in the analysis engine.
- Full adaptive strategy recognition.
- Independent setup qualification for each methodology.
- Supporting evidence and conflict evaluation.
- Central entry-readiness and execution-eligibility assessment.
- Full chart annotation geometry and lifecycle.
- Setup-focused annotation filtering.
- Advanced Analysis annotation display.
- Reliable offline annotation persistence or historical rendering.
- Complete stale-data protection verification.
- Automated paper-trade execution and journaling.

### F. Still pending

- Investigation of annotation disappearance after disconnection.
- Stale-data safety validation.
- SMC audit corrections.
- ICT implementation.
- CRT specification and implementation.
- Trendline and Candlestick modules.
- Volume and Volatility analysis.
- Session and News analysis.
- Independent historical backfill audit.
- Automated paper trading.
- Separate MT5 DEMO execution.
- Forward testing.

The first supplied analysis returned NEUTRAL bias and WAIT. A complete live BUY/SELL decision system or automated paper-trading system must not be claimed as completed.

**Next checkpoint:** Update `docs/CHART_ANNOTATION_CONTRACT.md` to formalise setup-focused annotation visibility, importance filtering, Advanced Analysis mode and offline/stale-data behaviour before making chart-engine changes.

---

**Final principle:** TensoFx must identify what the market actually provides, allow each methodology to validate its own opportunity, explain the evidence, mark relevant concepts, distinguish fresh from stale information and apply independent risk controls. It must never force a trade merely because the system is expected to produce a signal.
