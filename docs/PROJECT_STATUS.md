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

TensoFx is a mobile-first Forex analysis and trading system. It receives broker market data, evaluates market context and independent trading methodologies, identifies and explains potential setups, displays relevant chart evidence, and applies risk controls before a simulated trade can be considered.

The initial release is EURUSD-only, with these timeframes:

- M5
- M15
- H1
- H4
- D1

The long-term architecture is a hybrid intelligent trading system with autonomous trading capability. Critical trading decisions and safeguards must remain deterministic, testable and auditable. AI may assist with interpretation and explanations, but must not bypass risk controls.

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
│   ├── CHART_ANNOTATION_CONTRACT.md
│   └── PAPER_TRADING_RISK_RULES.md
├── mt5/
│   └── TensoFxBridge.mq5
├── worker.js
├── auth.js
├── wrangler.jsonc
└── package.json
```

The frontend script-loading order is important. The analysis engine and market-context engine must load before strategy modules; dependent controllers and chart components must load after their required engines. Preserve the established dependency order when changing `assets/index.html`.

---

## 5. MT5 bridge and market-data status

**File:** `mt5/TensoFxBridge.mq5`  
**Version:** 3.10  
**GitHub `main` blob SHA:** `be6cd39353195e1deab85143bc2deebc5003b1f0`

The bridge reads broker data from MT5, backfills historical candles and uploads live market updates. It is a **read-only market-data bridge**, not an order-execution EA.

### Historical backfill targets

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| **Total** | **7,500** |

These are targets only. Actual history depends on the data available in the broker's MT5 terminal.

### User-reported runtime results

The user reported that the bridge:

- Connected successfully.
- Completed historical backfill.
- Retrieved live market data.
- Sent data to the Cloudflare Worker.
- Enabled the chart to render candles and markings.
- Supported EURUSD timeframe switching and chart zoom.

The user later confirmed that the chart loaded again after a chart-engine syntax correction and that all five timeframes switched correctly.

**Evidence classification:** These are user-reported runtime results. They have not been independently reproduced by the assistant. A full audit of backfill completeness, timestamp continuity and OHLC validity remains outstanding.

The bridge must remain read-only during the current development stage.

---

## 6. Connection state and freshness

**File:** `assets/core/app.js`  
**Current GitHub `main` blob SHA:** `66a54ff51a8a095230d479f13dbaa16e7e1f8493`  
**Source length:** 695 lines

The application distinguishes the following connection/data states:

1. `CHECKING` — the application is checking the market-data service.
2. `LIVE` — the heartbeat and market ticks are fresh.
3. `STALE` — the service heartbeat is recent, but the latest market tick is too old during an open market.
4. `MARKET CLOSED` — the service is reachable and the Forex market is normally closed.
5. `DISCONNECTED` — the service heartbeat has timed out or the service is unavailable.

The current implementation uses a 15-second polling interval, a 180-second connection timeout and a 300-second live-tick age threshold.

The status indicator updates its label, description and visual state. The application also retains the existing stale-data safeguards.

**User-reported runtime result:** The user tested the updated connection-state behaviour and confirmed that it was working.

This does not mean every possible network interruption or reconnect scenario has been independently tested. Stale or cached prices must never be represented as confirmed live prices.

Historical candles may remain visible while disconnected, but their original timestamps must be preserved. No stale or unknown data may create fresh trade confirmation or authorise a new paper trade.

---

## 7. Chart engine

**File:** `assets/core/chart-engine.js`  
**Version:** 2.0.0  
**Current GitHub `main` blob SHA:** `e58ff1632e1a20947809c377e65e013b51ba26a4`

The chart engine provides candle retrieval and rendering, live bid display, freshness validation, chart interaction and annotation rendering.

The chart supports:

- EURUSD
- M5, M15, H1, H4 and D1
- Candlestick rendering
- Tick-volume display
- Zoom and pan
- Expanded chart view
- Shared chart annotation rendering

The chart engine exposes annotation methods including `setAnnotations`, `clearAnnotations` and `getState`.

### Chart-loading correction

A JavaScript syntax error previously prevented the chart engine from initialising. The extra closing brace was removed in the corrected chart-engine replacement.

**User-reported runtime result:** The chart loaded successfully afterward, the sell-side sweep marker appeared on M5, and all five timeframes switched correctly.

This is a user-reported application test, not an independent automated test.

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

The module now uses explicit evidence relationships rather than relying on chart proximity or human-readable labels to guess associations.

**Source status:** The version and association changes are verified on GitHub `main`.

**Still required:** Historical-candle validation of the SMC detection and qualification methodology. The source-level association changes do not, by themselves, prove that every detected setup is analytically correct.

Do not claim actual institutional orders are observed. SMC describes price-action evidence and analytical inference from broker candles.

---
## 9. Chart annotation display controller

**File:** `assets/core/chart-annotation-display.js`  
**Version:** 1.3.1  
**Current GitHub `main` blob SHA:** `b5a8067e4c8afc4fc79022e3ba1679dae33250a6`  
**Source length:** 479 lines

The controller is responsible for selecting and publishing chart annotations relevant to eligible setups.

### Implemented source behaviour

- Preserves fresh annotation and setup collections.
- Uses explicit setup IDs for annotation association.
- Respects setup lifecycle and annotation relevance.
- Displays eligible setup-related annotations.
- Retains safe historical annotation snapshots during interruptions.
- Preserves original annotation lifecycle and source timestamps.
- Does not modify the original analysis result.

Version 1.3.1 addresses the issue where analysis results from a closed market could replace the last good annotation snapshot with an empty collection. The controller now requires fresh data from an open market before replacing the retained snapshot.

### Important runtime qualification

The controller's source is verified on GitHub `main`. However, the complete offline annotation-retention behaviour still needs to be tested in the running application.

The desired result is to retain appropriate historical annotations during an interruption while clearly distinguishing them from fresh signals. Retained annotations must not become fresh trade confirmation.

---

## 10. Single chart-display policy

The chart must have **one Intelligent Setup-Focused Display**.

The product decision is to remove Advanced Analysis as a user-facing display mode. Do not reintroduce an Advanced Analysis selector or a second chart-display mode.

This decision does not mean deleting the underlying analytical evidence. TensoFx must continue collecting and retaining evidence internally while showing only the evidence relevant to eligible setups.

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

The chart should not be cluttered with technical explanatory messages during offline operation. Safe underlying behaviour is more important than adding unnecessary interface text.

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

The controller and annotation display controller still require an integration audit focused on disconnect and reconnect events.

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

Do not weaken the freshness safeguards while resolving annotation retention. Freshness must be checked when analysis is accepted and again before a paper trade can be opened.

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

## 12. Strategy development roadmap

Each methodology must retain its own rules, evidence, qualification and invalidation.

| Strategy/module | Scope | Status |
|---|---|---|
| SMC | Structure, liquidity, FVGs and order-block candidates | Foundation implemented; validation and refinement pending |
| ICT | ICT methodology and PD-array evidence | Pending |
| CRT | Candle-range framework and confirmation | Specification and implementation pending |
| Trendline | Trendlines, breaks, retests and confluence | Pending |
| Candlestick | Contextual candle patterns and rejection | Pending |
| Volume & Volatility | MT5 tick-volume activity and volatility context | Pending |
| Session & News | Session context and economic-event risk | Pending |

SMC and ICT are distinct methodologies even where they share terminology or concepts. Do not treat an ICT three-bar swing as CRT without a separately defined CRT rule.

A central evaluator should only be developed after independent strategy outputs are sufficiently reliable. It must not use simple majority voting or double-count overlapping evidence.

---

## 13. First Analyst output reviewed

The first user-supplied EURUSD H4 analysis output reported:

- Bias: `NEUTRAL`
- Decision: `WAIT`
- Evidence quality: `INSUFFICIENT`
- Trend: `DOWN`
- Market structure: `RANGING`
- Volatility: `NORMAL`
- Two registered and executed modules.
- Fourteen evidence items.

The evidence included market-structure, equal-high/equal-low and bullish/bearish FVG findings, including mitigated and unmitigated zones.

One untouched bearish FVG was reported around 1.07489–1.07497 with MEDIUM strength. This was a detected concept, not a qualified SELL setup.

Audit questions remain around swing/equal-high/equal-low classification, FVG lifecycle, session timezone boundaries and the apparent difference between trend and structure classifications.

The output appropriately returned WAIT with insufficient evidence.

These values came from the supplied application output. They are not independently recalculated market findings.

---

## 14. Paper-trading status and risk rules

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

The paper engine has initial risk-calculation functionality, but automated trade opening, position lifecycle, journal persistence, enforcement and statistics require further verification and development.

Paper trading must remain separate from real MT5 execution.

## 15. News, volume and execution boundaries

### News and fundamentals — planned

A future module should retrieve reliable economic-calendar and news information, identify affected currencies, and classify expected impact only where evidence supports it.

It must distinguish expected impact from actual market reaction. News must not independently force BUY or SELL decisions. Never fabricate events, forecasts or outcomes.

### Volume interpretation

MT5 Forex volume is generally tick volume: price-update activity from the broker feed, not total centralised global Forex traded volume.

Label it accurately. Any delta-style calculation must be described as a broker-feed activity proxy and treated as supporting context, not an independent trade trigger.

### Autonomous trading architecture

The long-term objective is a hybrid intelligent system with autonomous trading capability.

Autonomy must be controlled and auditable:

- Deterministic rules govern critical trading decisions and safeguards.
- Every trade decision must have traceable evidence and reasoning.
- Freshness, setup qualification, entry confirmation and risk checks must be enforced.
- WAIT must remain a valid outcome.
- The system must not bypass risk controls because the user is unavailable.
- AI interpretation must not override deterministic safety restrictions.

The system should eventually be capable of monitoring and managing approved trades while the user is away, but this capability must be earned through testing and validation.

### Separate MT5 DEMO execution — future only

The current MT5 bridge remains read-only.

A separate execution EA may be considered only after analytical and paper-trading validation. It must include:

- DEMO account verification.
- Strict risk limits.
- Duplicate-order prevention.
- Stop-loss validation.
- Spread and slippage controls.
- Order-result and transaction reconciliation.
- Emergency disable functionality.

No real-money execution is part of the current release.

---

## 16. Foundational reference library

The user supplied the following trading references:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

Use these as the foundation when developing their respective modules.

Preserve the source terminology, methodology and rules. Do not silently replace source rules with general trading knowledge. Where a source does not specify a rule, identify the gap and agree on a specification before implementation.

---

## 17. Current source inventory

These are the GitHub `main` blob SHAs fetched during this status update. Fetch each file again before preparing a replacement because SHAs change after commits.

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

The frontend entry point has already been updated to remove the redundant connection-status box while preserving the `MT5 LIVE` indicator and annotation display script. Its current source is verified on GitHub `main`.

---

## 18. Immediate development priorities

Proceed in this order. Work on one file at a time.

1. **Verify annotation retention in the running application.** The annotation display controller v1.3.1 is committed, but the complete offline-retention behaviour still needs a runtime test. Check that historical annotations remain visible with correct stale status and do not become fresh signals.
2. **Audit the annotation event path.** Inspect `assets/core/analysis-controller.js`, `assets/core/chart-annotation-display.js` and `assets/core/chart-engine.js` together. Determine whether disconnect, closed-market and reconnect events preserve and republish the last valid annotation snapshot correctly.
3. **Verify freshness safeguards across the application.** Ensure delayed data, disconnects, reconnects and unknown freshness cannot produce fresh entries or open paper trades.
4. **Validate chart annotation integration.** Check explicit setup IDs, symbol/timeframe matching, setup eligibility, lifecycle, importance and primary/supporting evidence.
5. **Reconcile `docs/BUILD_PLAN.md`** with the current implementation and the single Intelligent Setup-Focused Display decision. Remove outdated progress statements and completed tasks from its pending list.
6. **Continue SMC methodology validation** using historical candle examples before changing detection thresholds.
7. **Develop independent strategy modules** in a controlled sequence: ICT, CRT, Trendline, Candlestick, Volume/Volatility and Session/News.
8. **Build the central opportunity evaluator** after independent strategy outputs are sufficiently reliable.
9. **Complete automated paper trading**, including trade lifecycle, risk enforcement, journal and performance reporting.
10. **Consider MT5 DEMO execution** only after sustained analytical and paper-trading validation.

Do not create a second chart engine, duplicate the SMC module, reset databases or restructure the folder arrangement without a specific technical requirement.

---

## 19. Permanent safety and engineering rules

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
- Never mix paper trading with real-money execution.
- Never overwrite authentication or existing database records.
- Never bulk-shift historical timestamps based on assumptions.
- Preserve existing application interfaces unless an approved technical change requires modification.
- Validate every integration before describing it as complete.
- Keep EURUSD as the initial instrument until the complete workflow is sufficiently tested.

---

## 20. Handover summary

### Implemented and verified in source

- Cloudflare Worker infrastructure and separated market-data storage.
- MT5 Bridge v3.10 source and historical/live ingestion paths.
- Initial market-context and SMC analysis modules.
- SMC v1.2.1 and v1.2.2 explicit setup/evidence association improvements.
- Analysis engine metadata-preservation and freshness safeguards.
- Chart engine v2.0.0 and its annotation rendering API.
- Chart annotation display controller v1.3.1.
- STALE connection-state implementation in `app.js`.
- Single Intelligent Setup-Focused Display decision.
- Chart annotation contract.
- Paper-trading risk-rules specification.
- Frontend removal of redundant connection-status UI.

### User-reported runtime results

- MT5 bridge connected.
- Historical backfill completed.
- Live market data reached Cloudflare.
- EURUSD candles and chart markings rendered.
- Timeframe switching and zoom worked.
- Chart engine syntax correction restored chart loading.
- STALE connection indicator worked in the user's application test.

### Still requiring validation or development

- Offline retention and rendering of historical chart annotations after controller v1.3.1.
- Full stale-data safety verification across all event paths.
- Complete SMC methodology validation.
- ICT, CRT, Trendline, Candlestick, Volume/Volatility and Session/News modules.
- Central setup qualification and entry-readiness evaluation.
- Automated paper-trade lifecycle, risk enforcement and journal.
- Full independent audit of historical backfill continuity and OHLC integrity.
- Separate MT5 DEMO execution and forward testing.

**Next checkpoint:** Test the committed annotation-retention update in the application. If it works, audit the controller-to-display event path and then reconcile `docs/BUILD_PLAN.md`. Do not start another application-code change before these steps are complete.

---

**Final principle:** TensoFx must identify what the market data actually supports, allow each methodology to validate its own opportunity, explain and retain the evidence, display only relevant setup information, distinguish fresh from stale data and enforce independent risk controls. It must never manufacture a trade simply because a signal is expected.

