# TensoFx V3 — Project Status & Development Handover

**Status date:** 16 December 2026  
**Repository:** https://github.com/tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** `main`  
**Project:** TensoFx — Mobile-first Forex Trading Intelligence Assistant  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Hosting/backend:** Cloudflare Workers

---

## 1. Project purpose

TensoFx is a mobile-first Forex analysis and trading system. It receives broker market data, evaluates market context and independent trading methodologies, identifies and explains potential setups, displays relevant chart evidence, and applies risk controls before a simulated or demo trade can be considered.

The initial release is EURUSD-only, with these timeframes:

- M5
- M15
- H1
- H4
- D1

The long-term architecture is a hybrid intelligent trading system with controlled autonomous trading capability. Critical trading decisions and safeguards must remain deterministic, testable and auditable. AI may assist with interpretation and explanations, but must not bypass risk controls.

**Core principle:** TensoFx must not force BUY or SELL. WAIT is valid whenever evidence, freshness, confirmation or risk conditions are insufficient.

A detected concept is not automatically a setup. A qualified setup is not automatically an entry. An analytical entry is not a guarantee of profit.

No real-money execution is currently authorised.

---

## 2. Collaboration and repository rules

- GitHub `main` is the source of truth.
- The user manually edits and commits files through GitHub.
- GitHub access available to the assistant is read-only.
- Always fetch the latest complete file from `main` before preparing a replacement.
- Provide complete-file replacements, not patches or isolated snippets.
- If a file is long, divide it into consecutive parts with no missing or duplicated content.
- Give the exact repository path and a separate copy-ready commit message.
- Work on one file at a time and wait for confirmation before moving to the next file.
- When the user says "Done", verify the file on GitHub `main`.
- Never claim a file was committed, deployed, compiled or runtime-tested without evidence.
- Clearly distinguish source-verified implementation from user-reported runtime results and planned work.
- Prefer free/zero-budget infrastructure and avoid workflows requiring paid agent credits.

The user is not a programmer and primarily works from a mobile device. Instructions must be direct and suitable for the GitHub web editor.

---

## 3. Infrastructure and data protection

### Current infrastructure

- Repository: `tensonnthambo35-stack/TensoFx-V3`
- Branch: `main`
- Cloudflare Worker: `tensofx-v4`
- Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
- Frontend: repository `assets/` directory
- Market-data source: MT5 Expert Advisor
- Broker: TemplerFX

Netlify operational credits were exhausted. Do not make the development workflow dependent on Netlify Agent Runner or paid deployment credits. GitHub and Cloudflare are the preferred low-cost route.

### Cloudflare bindings

| Binding | Resource | Responsibility |
|---|---|---|
| `DB` | `tensofx-users` | Authentication, users, accounts and paper-trading records |
| `MARKET_DB` | `tensofx_market` | Market candles and latest prices |
| `MARKET_DATA` | Existing KV namespace | Market-data storage/cache responsibilities |

Existing databases and user records must be preserved. Never reset, delete or recreate them as a shortcut. Market-data ingestion must remain separate from authentication and paper-trading records.

### Market-data endpoints

- `POST /api/market-data` — authenticated live market-data upload.
- `POST /api/history-candles` — authenticated historical candle upload. It must not update the latest live bid/ask snapshot.
- `GET /api/candles?symbol=EURUSD&timeframe=M5&limit=2000` — read-only candle retrieval.

Backend rules:

- POST requests use the configured Bearer API key.
- Historical data must use `/api/history-candles`, never the live endpoint.
- Preserve the existing live-update guard.
- Validate timestamps, OHLC consistency and candle continuity.
- A reported candle count alone does not prove that historical data is complete.
- Never expose the bridge API key in chat or commit it to GitHub.

---

## 4. Active scope and application structure

EURUSD is the only active instrument in the initial release. GBPUSD, USDJPY and USDCHF may be considered later, after EURUSD is stable and validated.

The folder reorganisation is complete. Do not restructure the repository without a specific technical reason.

Relevant structure:

```text
TensoFx-V3/
├── assets/
│   ├── core/
│   │   ├── app.js
│   │   ├── chart-engine.js
│   │   ├── analysis-controller.js
│   │   ├── chart-annotation-display.js
│   │   └── paper-engine.js
│   ├── engines/
│   │   ├── analysis-engine.js
│   │   └── market-context-engine.js
│   ├── strategies/
│   │   └── smc.js
│   ├── index.html
│   └── styles.css
├── docs/
│   ├── PROJECT_STATUS.md
│   ├── BUILD_PLAN.md
│   ├── ANALYST_INTERFACE_SPEC.md
│   ├── CHART_ANNOTATION_CONTRACT.md
│   └── PAPER_TRADING_RISK_RULES.md
├── mt5/
│   └── TensoFxBridge.mq5
├── worker.js
├── auth.js
├── wrangler.jsonc
└── package.json

### Part 2 of 4

```markdown
---

## 7. Chart engine

**File:** `assets/core/chart-engine.js`  
**Version:** 2.0.0  
**Current GitHub `main` blob SHA:** `e58ff1632e1a20947809c377e65e013b51ba26a4`

The chart engine provides candle retrieval and rendering, live bid display, freshness validation, chart interaction and annotation rendering.

The chart supports:

- EURUSD.
- M5, M15, H1, H4 and D1.
- Candlestick rendering.
- Tick-volume display.
- Zoom and pan.
- Expanded chart view.
- Shared chart annotation rendering.

The chart engine exposes annotation methods including `setAnnotations`, `clearAnnotations` and `getState`.

### Chart-loading correction

A JavaScript syntax error previously prevented the chart engine from initialising. The extra closing brace was removed in the corrected chart-engine replacement.

**User-reported runtime result:** The chart loaded successfully afterward, the sell-side sweep marker appeared on M5, and all five timeframes switched correctly.

This is a user-reported application test, not an independent automated test.

### Current integration consideration

The chart engine emits `tensofx:candles-updated` after successful candle retrieval. It also maintains live-price information.

The source audit found that a candle API error does not currently guarantee that the annotation display controller receives an immediate event to mark retained annotations stale.

This must be addressed as part of the freshness and annotation event-path work. Do not create a second chart engine or duplicate the annotation system.

---

## 8. SMC strategy module

**File:** `assets/strategies/smc.js`  
**Version:** 1.2.2  
**Current GitHub `main` blob SHA:** `59a50a7cb0174c07f7bce0a6ebc2fca6e71a9283`  
**Source length:** 1,643 lines

The SMC module provides analysis for:

- Chronological swing structure.
- HH, HL, LH and LL classification.
- Body-close BOS and local CHoCH events.
- Equal highs and equal lows.
- Liquidity sweeps.
- Fair Value Gaps and their mitigation lifecycle.
- Cautious order-block candidates.
- Developing FORMING setups.
- Structured chart annotations.

### Completed source changes

Version 1.2.1 introduced explicit setup-to-annotation associations and setup relevance classification.

Version 1.2.2 added explicit `primary_evidence_ids` and improved the distinction between:

- `PRIMARY`
- `SUPPORTING`
- `NONE`

The module uses explicit evidence relationships rather than relying on chart proximity or human-readable labels to guess associations.

**Source status:** The version and association changes are verified on GitHub `main`.

**Still required:**

- Historical-candle validation of SMC detection and qualification methodology.
- Validation of swing and liquidity classification.
- Validation of FVG and Order Block lifecycle behaviour.
- Assessment of the current bounded lookback approach.
- Further work on historical context across multiple timeframes.

The source-level association changes do not, by themselves, prove that every detected setup is analytically correct.

Do not claim actual institutional orders are observed. SMC describes price-action evidence and analytical inference from broker candles.

---

## 9. Chart annotation display controller

**File:** `assets/core/chart-annotation-display.js`  
**Version:** 1.3.1  
**Current GitHub `main` blob SHA:** `b5a8067e4c8afc4fc79022e3ba1679dae33250a6`  
**Source length:** 479 lines

The controller selects and publishes chart annotations relevant to eligible setups.

### Implemented source behaviour

- Preserves fresh annotation and setup collections.
- Uses explicit setup IDs for annotation association.
- Respects setup lifecycle and annotation relevance.
- Displays eligible setup-related annotations.
- Retains historical annotation snapshots during interruptions.
- Preserves original annotation lifecycle and source timestamps.
- Does not modify the original analysis result.

Version 1.3.1 addresses the issue where analysis results from a closed market could replace the last good annotation snapshot with an empty collection. The controller requires fresh data from an open market before replacing the retained snapshot.

### Offline annotation-retention test

**Status: User-reported runtime success.**

The user tested the application while offline and confirmed that the historical chart and its previous information remained visible.

The reported test output included:

- MT5: `DISCONNECTED`.
- Market: `OPEN`.
- Session: `NEW_YORK`.
- Data state: `STALE DATA`.
- Historical chart: 250 candles retained.
- Latest candle age: approximately 1 hour 25 minutes.
- Worker receipt age: approximately 11 minutes.
- Analysis decision: `WAIT`.
- Evidence quality: `INSUFFICIENT`.
- Setup assessment: no confirmed setup identified.
- Freshness warnings correctly indicated that the historical data was not suitable for current trading decisions.

The user confirmed that the offline chart remained present.

**Evidence classification:** This is a user-reported runtime test. It has not been independently reproduced by the assistant.

The retention test is therefore no longer pending. However, the broader event-path and stale-data safety audit remains outstanding.

### Remaining controller work

The source audit found that the controller listens to analysis updates, analysis errors, candle updates and browser online/offline events, but does not directly receive the app-level MT5 connection state.

It must eventually respond correctly to:

- MT5 `LIVE`.
- MT5 `STALE`.
- MT5 `DISCONNECTED`.
- `MARKET CLOSED`.
- Unknown connection state.
- Candle API errors.
- Browser offline and online transitions.
- Successful recovery after reconnection.

Retained annotations must remain identifiable as historical or stale information. They must never be treated as fresh entry confirmation.

---

## 10. Single chart-display policy

The chart must have **one Intelligent Setup-Focused Display**.

The product decision is to remove Advanced Analysis as a user-facing display mode. Do not reintroduce an Advanced Analysis selector or a second chart-display mode.

This does not mean deleting underlying analytical evidence. TensoFx must continue collecting and retaining evidence internally while showing only the evidence relevant to eligible setups.

### Display priorities

- Qualified or active setup components.
- Relevant liquidity levels and zones.
- Primary evidence supporting the setup.
- Essential supporting evidence.
- Critical invalidation levels.
- Validated entry and risk levels when available.

Unrelated historical concepts, unqualified observations, minor swings and repetitive chart noise should remain hidden by default.

### Annotation geometry

- `LINE`
- `ZONE`
- `MARKER`
- `RANGE`
- `TRENDLINE`

### Lifecycle values

- `DETECTED`
- `CANDIDATE`
- `QUALIFIED`
- `PARTIALLY_MITIGATED`
- `MIDPOINT_REACHED`
- `FULLY_MITIGATED`
- `INVALIDATED`
- `EXPIRED`

### Importance levels

| Importance | Typical examples |
|---|---|
| CRITICAL | Setup invalidation, confirmed entry triggers, major structural breaks |
| HIGH | Qualified FVGs, relevant OBs, significant liquidity |
| MEDIUM | Supporting BOS/CHoCH, relevant swings and confluence |
| LOW | Minor swings, unqualified FVGs and ordinary observations |

Importance must be based on validity, lifecycle, setup association and analytical significance, not visual prominence alone.

### Chart interaction

Selecting an annotation should expose relevant details such as:

- Concept and strategy.
- Symbol and timeframe.
- Direction.
- Lifecycle.
- Price or coordinates.
- Reason and evidence.
- Setup association.
- Invalidation or mitigation information.
- Freshness and source timestamp where applicable.

The authoritative annotation schema, association, lifecycle, display and freshness requirements remain in `docs/CHART_ANNOTATION_CONTRACT.md`.

---
## 11. Analysis controller and analysis engine

### Analysis controller

**File:** `assets/core/analysis-controller.js`  
**Version:** 1.2.0  
**Current GitHub `main` blob SHA:** `7a7671c14cd86ab1672609a74f7b40b964e882be`

The controller coordinates candle updates, analysis execution and publication of structured results to the application.

Its responsibilities include:

- Receiving candle updates from the chart engine.
- Sending validated data to the analysis engine.
- Publishing structured analysis.
- Rendering readable results in the Analyst interface.
- Reporting candle and Worker receipt ages.

**Current limitation:** It processes a single timeframe context per analysis update. It does not yet build a shared multi-timeframe analysis snapshot.

It also does not currently receive the app-level MT5 tick freshness state. This is part of the first implementation priority.

### Analysis engine

**File:** `assets/engines/analysis-engine.js`  
**Version:** 1.3.0  
**Current GitHub `main` blob SHA:** `484cdb34687fe2b074dfdebcab83c6062a4d3632`

The analysis engine includes:

- Candle-based freshness validation.
- Independent Worker receipt-time validation.
- CAT Forex session detection.
- Session overlap detection.
- Weekly Forex market status.
- Timeframe-aware candle freshness.
- Safe strategy-module execution.
- Setup and annotation metadata preservation.

The engine preserves annotation metadata such as importance, lifecycle, setup IDs, setup relevance, display metadata and market-data context.

**Source status:** The file and its recorded version are verified on GitHub `main`. Complete runtime behaviour and integration with every strategy and controller path have not been independently verified.

### Important live-tick freshness limitation

The source audit established:

1. `app.js` calculates connection state and latest tick age.
2. That state is not currently passed to `analysis-controller.js`.
3. The controller does not pass live-tick freshness to `analysis-engine.js`.
4. The analysis engine currently gates live strategy execution using candle freshness and market status.
5. Its candle freshness limits can be longer than the app's 300-second live-tick threshold.

Consequently, a strategy can remain eligible under the analysis engine's candle freshness checks even when the connection indicator has already changed to `STALE`.

**Required correction:** Live strategy evidence, setup qualification and entry confirmation must require a valid fresh tick state as well as fresh candles, fresh Worker receipt and an open market.

When tick freshness is stale, disconnected or unknown, the system may retain or calculate historical context, but it must not present that information as a fresh trading opportunity or confirm a new entry.

Do not weaken existing freshness safeguards while implementing this correction.

### Market Context Engine

**File:** `assets/engines/market-context-engine.js`  
**Version:** 1.1.0  
**Current GitHub `main` blob SHA:** `2e963641e1893569df889f34f3103646939cd11e`

The engine provides supporting context including:

- SMA trend and ATR-based volatility.
- Confirmed swing highs and lows.
- HH/HL and LH/LL classification.
- Close-confirmed BOS and CHoCH.
- Basic liquidity sweeps and equal highs/lows.
- Recent dealing range and premium/discount context.
- Explanatory notes and relevant price levels.

Market context must support strategy evaluation. It must not independently force a final BUY or SELL decision.

---

## 12. Strategy registration and current implementation

The current source audit found two registered analysis modules:

1. `market-context`
2. `smc`

The following strategy engines are not yet registered as operational modules:

- ICT
- CRT
- Trendline
- Candlestick
- Volume and Volatility
- Session and News

The project must not display an unimplemented strategy as though it is already analysing the market.

### Independent methodology requirements

Each methodology must retain its own:

- Detection rules.
- Qualification rules.
- Evidence.
- Supported timeframes.
- Historical lookback requirements.
- Entry conditions.
- Invalidation conditions.
- Mitigation and expiry rules where applicable.
- Methodology version.

SMC and ICT are distinct methodologies even where they share terminology or concepts. CRT must have its own separately defined rules. An ICT three-bar swing must not automatically be classified as a CRT setup.

### Strategy relationships

The central evaluator must distinguish:

- `NO_OPINION`
- `CONTEXTUAL`
- `SUPPORTING`
- `CONFLICTING`
- `INVALIDATION`
- `OPPOSING_SETUP`

A strategy reporting no setup is not automatically contradicting another strategy.

A contextual observation is not automatically a confirmation or invalidation.

A valid SMC setup must not be rejected merely because CRT has no setup. Independently qualified opposing setups must be preserved and assessed separately.

The central evaluator must not use simple majority voting or double-count overlapping evidence.

---

## 13. Historical market intelligence

The current SMC implementation uses bounded candle windows for parts of its analysis. It does not yet provide the complete durable, cross-timeframe historical-zone lifecycle required by the approved design.

### Required future capability

TensoFx must learn from the available historical price sequence, not only the most recent candles.

Where supported by the responsible methodology, it should identify and maintain:

- Fair Value Gaps.
- Order Blocks.
- Support and Resistance zones.
- Trendlines.
- Swing highs and lows.
- Liquidity pools and sweeps.
- CRT reference ranges.
- Other methodology-specific historical structures.

Each historical finding should retain:

- Strategy identity and methodology version.
- Source symbol and timeframe.
- Original detection timestamp.
- Source candle references.
- Price boundaries or coordinates.
- Detection and qualification explanation.
- Lifecycle.
- Mitigation and invalidation information.
- Relationship to current price.
- Association with any relevant setup.

### Historical relevance

A historical zone is not automatically a trading setup or entry.

The system must monitor relevant price interaction as price approaches, enters, reacts to, mitigates or invalidates a zone.

Relevance must not be determined by age alone or by one universal fixed candle lookback. Each strategy must define its own historical coverage and lifecycle rules.

Relevant higher-timeframe zones should be available for lower-timeframe chart overlays, with their source strategy and timeframe identified.

Historical context, developing opportunities, qualified setups and confirmed entries must remain distinct.

The full requirements are specified in `docs/ANALYST_INTERFACE_SPEC.md` and `docs/CHART_ANNOTATION_CONTRACT.md`.

---

## 14. Analyst interface design

**Specification:** `docs/ANALYST_INTERFACE_SPEC.md`  
**GitHub `main` commit:** `c9345d714712cef6da9fce8a798fc9e7fa959110`  
**Status:** Approved design baseline; implementation pending.

The Analyst interface is designed around six permanent main tabs:

1. Overview
2. Structure
3. Liquidity
4. Setups
5. Risk
6. Strategy Explorer

### Original Overview layout

The original Overview design must be preserved. It includes:

- TensoFx Analyst heading.
- EURUSD and multi-strategy intelligence context.
- Shared market status.
- Higher-timeframe bias.
- Central decision.
- Multi-timeframe alignment.
- Strategy engine contributions.

Default timeframe hierarchy:

- D1 — major directional context.
- H4 — primary structure and analysis.
- H1 — refined structure.
- M15 — primary entry confirmation.
- M5 — optional entry refinement.

Strategy-specific timeframe exceptions must remain possible.

### Strategy Explorer

Strategy Explorer is the sixth main tab. It contains nested pages generated from registered strategy engines.

ICT and CRT must remain separate identities.

Each strategy page should expose its own summary, timeframe analysis, evidence, active setups, methodology and historical context.

Selecting a strategy page is for inspection. It must not disable other strategies, change the central decision or authorise a trade.

### Shared analysis architecture

The six tabs are different views of one shared analysis snapshot. Switching tabs must not trigger a separate analysis or change the underlying decision.

The central pipeline should eventually coordinate:

1. Market-data validation and freshness.
2. Multi-timeframe context.
3. Independent strategy analysis.
4. Historical evidence and lifecycle.
5. Central opportunity evaluation.
6. Risk assessment.
7. Presentation across the six Analyst tabs.

The Analyst interface must not become a collection of disconnected analysis engines.

**Important:** The six-tab interface is specified but is not yet implemented. The current Analyst view remains the older interface.

---
## 15. Paper trading and risk rules

**File:** `assets/core/paper-engine.js`  
**Current GitHub `main` blob SHA:** `7d71c886582d49e69aefe693d05a18e1682308ac`  
**Source length:** 765 lines

**Specification:** `docs/PAPER_TRADING_RISK_RULES.md`  
**Recorded GitHub `main` blob SHA:** `715e61ae27231413e49877f551c1c0baa16efe91`

The risk-rules document is a design specification. Do not assume every rule is already implemented in the paper engine.

### Agreed risk rules

- Three consecutive losing trades lock new orders for the rest of the trading day.
- A win resets the consecutive-loss count.
- A break-even outcome interrupts the losing streak.
- A separate daily monetary or percentage loss limit locks new positions when reached.
- Whichever limit is reached first applies.
- Existing open trades continue to be managed after a lockout.
- The scanner may continue monitoring, but cannot open new positions while locked.
- No arbitrary maximum number of winning trades.
- No martingale or recovery-based risk increases.
- Counters reset on the next trading day using the configured broker/account timezone.
- Counters are independent for each virtual account.
- The journal retains the lockout reason and trade context.

### Agreed execution architecture

Paper and MT5 DEMO must use the same intelligence, decision and risk engine, with separate execution adapters and separate account records.

**Paper adapter:**

- Simulated execution.
- Virtual balance.
- Simulated open positions.
- Stop-loss and take-profit monitoring.
- Risk enforcement.
- Trade journal and performance reporting.

**MT5 DEMO adapter:**

- Actual broker demo order handling.
- Execution confirmations.
- Spread, slippage and rejection handling.
- Stop management.
- Duplicate-order prevention.
- Recovery and emergency shutdown.

Paper is the lightweight test harness. DEMO is the intended forward-operating environment after Paper validation.

The current paper engine has initial risk-calculation functionality, but automated trade opening, position lifecycle, journal persistence, enforcement and statistics require further development and verification.

Future LIVE execution is a separate stage. It must only be considered after sustained performance evaluation, explicit approval and additional safeguards.

---

## 16. News, volume and execution boundaries

### News and fundamentals — planned

A future module should retrieve reliable economic-calendar and news information, identify affected currencies, and classify expected impact only where evidence supports it.

It must distinguish expected impact from actual market reaction. News must not independently force BUY or SELL decisions. Never fabricate events, forecasts or outcomes.

### Volume interpretation

MT5 Forex volume is generally tick volume: price-update activity from the broker feed, not total centralised global Forex traded volume.

Label it accurately. Any delta-style calculation must be described as a broker-feed activity proxy and treated as supporting context, not an independent trade trigger.

### Autonomous trading architecture

Autonomy must be controlled and auditable:

- Deterministic rules govern critical trading decisions and safeguards.
- Every trade decision must have traceable evidence and reasoning.
- Freshness, setup qualification, entry confirmation and risk checks must be enforced.
- WAIT must remain a valid outcome.
- The system must not bypass risk controls because the user is unavailable.
- AI interpretation must not override deterministic safety restrictions.

The current MT5 bridge remains read-only. A separate execution EA may be considered for DEMO only after analytical and paper-trading validation.

No real-money execution is part of the current release.

---

## 17. Foundational reference library

The user supplied the following trading references:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

Use these as the foundation when developing their respective modules.

Preserve the source terminology, methodology and rules. Do not silently replace source rules with general trading knowledge. Where a source does not specify a rule, identify the gap and agree on a specification before implementation.

---

## 18. Current source inventory

These are the GitHub `main` blob SHAs recorded during the current project audit. Fetch each file again before preparing a replacement because SHAs change after commits.

| File | Current `main` blob SHA |
|---|---|
| `assets/core/app.js` | `66a54ff51a8a095230d479f13dbaa16e7e1f8493` |
| `assets/core/chart-engine.js` | `e58ff1632e1a20947809c377e65e013b51ba26a4` |
| `assets/core/chart-annotation-display.js` | `b5a8067e4c8afc4fc79022e3ba1679dae33250a6` |
| `assets/core/analysis-controller.js` | `7a7671c14cd86ab1672609a74f7b40b964e882be` |
| `assets/core/paper-engine.js` | `7d71c886582d49e69aefe693d05a18e1682308ac` |
| `assets/engines/analysis-engine.js` | `484cdb34687fe2b074dfdebcab83c6062a4d3632` |
| `assets/engines/market-context-engine.js` | `2e963641e1893569df889f34f3103646939cd11e` |
| `assets/strategies/smc.js` | `59a50a7cb0174c07f7bce0a6ebc2fca6e71a9283` |
| `assets/index.html` | `b95196b8bc6b312e79471a67c0318f993203a7fa` |
| `mt5/TensoFxBridge.mq5` | `be6cd39353195e1deab85143bc2deebc5003b1f0` |
| `worker.js` | `190f6f8d8060ac1164d2d445fdf1523dbd8e9c63` |

### Current documentation baselines

| Document | Recorded GitHub reference | Status |
|---|---|---|
| `docs/PROJECT_STATUS.md` | Existing SHA `7daace5ad44603de632a2915ccb8a02236780581` | This replacement is pending |
| `docs/BUILD_PLAN.md` | Commit `d1ade0d936f1b00eb2ade1db9cf5c74e43de4836` | Updated and verified |
| `docs/ANALYST_INTERFACE_SPEC.md` | Commit `c9345d714712cef6da9fce8a798fc9e7fa959110` | Approved design baseline |
| `docs/CHART_ANNOTATION_CONTRACT.md` | Existing project specification | Authoritative annotation contract |
| `docs/PAPER_TRADING_RISK_RULES.md` | Recorded SHA `715e61ae27231413e49877f551c1c0baa16efe91` | Risk specification |

No source-code files were modified during the latest source audit.

---

## 19. Ordered implementation roadmap

Implementation must follow dependencies. Do not start a later phase while an earlier safety dependency remains unresolved.

### Phase 1 — Close the live-tick freshness gap

**Priority: Immediate**

1. Update `assets/core/app.js` to publish validated connection and tick-freshness state through a defined application event.
2. Update `assets/core/analysis-controller.js` to retain that state and pass it into each analysis request.
3. Update `assets/engines/analysis-engine.js` so live strategy eligibility requires:
   - Market open.
   - Fresh Worker receipt.
   - Fresh candles for the selected timeframe.
   - Fresh live tick within the accepted threshold.
4. Preserve historical/context analysis when fresh live data is unavailable, but prevent stale or unknown data from producing fresh setup or entry confirmation.
5. Keep the existing 300-second live-tick threshold consistent unless a deliberate, tested specification change is approved.

**Acceptance condition:** The analysis engine cannot treat candle freshness alone as proof that live market data is fresh.

### Phase 2 — Complete annotation and connection event handling

1. Update `assets/core/chart-annotation-display.js` to respond to the validated connection-state event.
2. Mark retained annotations stale when MT5 becomes stale, disconnected or unknown.
3. Handle candle API errors without silently presenting retained annotations as fresh.
4. Restore fresh annotation status only after valid fresh market data and analysis return.
5. Preserve the existing offline annotation-retention behaviour.

**Acceptance condition:** Historical annotations remain available, visibly stale when appropriate, and cannot become fresh entry confirmation during interruptions.

### Phase 3 — End-to-end freshness and recovery testing

Test the complete path across:

- Live operation.
- Stale ticks while the service heartbeat continues.
- MT5 disconnection.
- Browser offline.
- Market closed.
- Candle API errors.
- Reconnection and recovery.
- Unknown or invalid timestamps.

Verify that:

- Historical candles remain available where appropriate.
- Original timestamps are preserved.
- Stale data cannot qualify a fresh entry.
- Existing positions, if any, remain subject to their management rules.
- No new Paper trade can open without fresh data and valid risk checks.

Do not mark this phase complete based only on source inspection. Record actual runtime results separately.

### Phase 4 — Validate the existing SMC foundation

Use historical EURUSD candle examples to validate:

- Swing classification.
- BOS and CHoCH.
- Equal highs and equal lows.
- Liquidity sweeps.
- FVG detection and mitigation.
- Order Block qualification.
- Setup lifecycle.
- Primary and supporting evidence relationships.

Do not adjust detection thresholds merely to increase the number of signals.

### Phase 5 — Strengthen historical and multi-timeframe intelligence

1. Define the historical evidence and lifecycle data contract.
2. Preserve strategy-specific historical lookback requirements.
3. Track relevant zones and levels as new candles arrive.
4. Maintain source timeframe, timestamps and candle references.
5. Monitor current-price interaction with historical findings.
6. Support higher-timeframe context on lower-timeframe charts.
7. Build a shared multi-timeframe analysis snapshot.

Do not assume that one universal lookback period or one strategy's lifecycle rules apply to every methodology.

### Phase 6 — Implement independent strategy engines

Develop and validate each methodology separately, using the supplied reference library and approved specifications.

Recommended sequence:

1. ICT.
2. CRT.
3. Trendline.
4. Candlestick.
5. Volume and Volatility.
6. Session and News.

Each strategy must be registered only when its output contract and methodology are sufficiently defined.

### Phase 7 — Build the central opportunity evaluator

After the independent strategy outputs and shared multi-timeframe data are sufficiently reliable:

- Preserve each strategy's independent setup.
- Relate evidence without double-counting.
- Distinguish no opinion from disagreement.
- Identify supporting, conflicting and invalidating evidence.
- Preserve independently qualified opposing setups.
- Evaluate entry readiness and risk.
- Return WAIT whenever conditions are insufficient.

Do not use majority voting.

### Phase 8 — Implement the six-tab Analyst interface

Implement the approved design in `docs/ANALYST_INTERFACE_SPEC.md`:

1. Overview.
2. Structure.
3. Liquidity.
4. Setups.
5. Risk.
6. Strategy Explorer.

Preserve the original Overview layout. Generate Strategy Explorer nested pages from registered strategy engines.

The interface must display the shared analysis snapshot, not create separate analysis engines.

### Phase 9 — Complete automated Paper trading

Implement and verify:

- Automated Paper trade opening.
- Position lifecycle.
- Stop-loss and take-profit monitoring.
- Risk enforcement.
- Consecutive-loss lockout.
- Daily loss limit.
- Journal persistence.
- Account-specific statistics.
- Recovery and audit history.

### Phase 10 — MT5 DEMO execution

Only after the analytical and Paper workflow is validated:

- Develop a separate MT5 execution EA.
- Verify the DEMO account.
- Enforce shared risk limits.
- Prevent duplicate orders.
- Validate stops and position sizing.
- Handle spread, slippage and rejected orders.
- Reconcile order and transaction results.
- Provide emergency disable functionality.
- Forward-test and record results.

The existing MT5 Bridge v3.10 remains read-only.

### Phase 11 — Performance evaluation

Evaluate sustained forward performance, execution quality, drawdown, risk compliance and failure recovery.

Do not use a short profitable period as sufficient evidence of robustness.

### Phase 12 — Future LIVE consideration

LIVE execution is not authorised by this roadmap alone.

It requires sustained evaluation, explicit approval, separate configuration, strict initial risk limits and a verified emergency shutdown process.

---

## 20. Immediate next action

The next code task is **Phase 1: live-tick freshness propagation**.

Work in this order, one complete file at a time:

1. `assets/core/app.js`
2. `assets/core/analysis-controller.js`
3. `assets/engines/analysis-engine.js`

After those changes are verified, proceed to:

4. `assets/core/chart-annotation-display.js`

Before replacing any file, fetch its latest complete version from GitHub `main`.

Do not modify the MT5 bridge, Cloudflare Worker or unrelated interface files to solve this specific freshness gap unless the source audit establishes a necessary dependency.

The user must confirm each file is committed before the next file is prepared.

---

## 21. Handover summary

### Implemented and source-verified

- Cloudflare Worker infrastructure and separated market-data storage.
- MT5 Bridge v3.10 read-only market-data architecture.
- Initial market-context and SMC analysis modules.
- SMC v1.2.1 and v1.2.2 explicit setup/evidence association improvements.
- Analysis engine metadata preservation and candle/Worker freshness checks.
- Chart engine v2.0.0 and annotation rendering API.
- Chart annotation display controller v1.3.1.
- STALE connection-state implementation in `app.js`.
- Single Intelligent Setup-Focused Display decision.
- Chart annotation contract.
- Paper-trading risk-rules specification.
- Updated development build plan.
- Approved six-tab Analyst interface specification.

### User-reported runtime results

- MT5 bridge connected.
- Historical backfill completed.
- Live market data reached Cloudflare.
- EURUSD candles and chart markings rendered.
- Timeframe switching and zoom worked.
- Chart engine syntax correction restored chart loading.
- STALE connection indicator worked in the user's application test.
- Offline chart and historical annotations remained visible during the user's retention test.

These are user-reported results, not independently reproduced tests.

### Still requiring validation or development

- Live-tick freshness propagation into the analysis engine.
- Full stale-data safety across all event paths.
- Annotation stale-state handling during MT5 and API interruptions.
- Reconnection and recovery testing.
- Complete SMC methodology validation.
- Durable historical zone lifecycle and cross-timeframe intelligence.
- Shared multi-timeframe analysis snapshot.
- ICT, CRT, Trendline, Candlestick, Volume/Volatility and Session/News engines.
- Central opportunity evaluator.
- Six-tab Analyst interface.
- Automated Paper trade lifecycle and risk enforcement.
- Independent audit of historical backfill continuity and OHLC integrity.
- Separate MT5 DEMO execution and forward testing.

---

## 22. Permanent safety and engineering rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force a BUY or SELL signal; WAIT is a valid result.
- Never use stale or unknown data as fresh evidence.
- Never treat historical analysis as live confirmation.
- Never treat tick volume as total global Forex volume.
- Never claim direct observation of institutional orders.
- Never use simple majority voting or double-count overlapping evidence.
- Never confuse a detected concept with a qualified setup.
- Never confuse a qualified setup with a confirmed entry.
- Never treat an analytical entry as guaranteed profit.
- Never remove invalidation checks to increase signal frequency.
- Never mix market-data collection with order execution.
- Never mix Paper trading with real-money execution.
- Never overwrite authentication or existing database records.
- Never bulk-shift historical timestamps based on assumptions.
- Preserve existing application interfaces unless an approved technical change requires modification.
- Validate every integration before describing it as complete.
- Keep EURUSD as the initial instrument until the complete workflow is sufficiently tested.

---

**Final principle:** TensoFx must identify what the market data actually supports, allow each methodology to validate its own opportunity, explain and retain the evidence, display only relevant setup information, distinguish fresh from stale data and enforce independent risk controls. It must never manufacture a trade simply because a signal is expected.
