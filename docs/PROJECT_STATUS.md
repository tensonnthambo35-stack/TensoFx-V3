# TensoFx V3 â€” Project Status & Development Handover

**Status date:** 16 December 2026  
**Repository:** https://github.com/tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** `main`  
**Project:** TensoFx â€” Mobile-first Forex Trading Intelligence Assistant  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Hosting/backend:** Cloudflare Workers

---

## 1. Project purpose

TensoFx is a mobile-first Forex analysis assistant. It receives broker market data, evaluates market context and independent trading methodologies, identifies and explains potential setups, marks relevant chart evidence, and applies risk controls before any simulated trade is considered.

The initial release is EURUSD-only, with these timeframes:

- M5
- M15
- H1
- H4
- D1

The system is intended to:

- Analyse market structure, price action and market conditions.
- Run independent strategy modules using their own methodology and validation rules.
- Distinguish detected concepts, candidate setups, qualified setups, confirmed analytical entries and executable paper trades.
- Explain evidence, confluence, invalidation and reasons to wait.
- Display only chart annotations relevant to current setups while retaining the full analytical evidence internally.
- Support controlled paper trading and performance evaluation.
- Consider a separate, safeguarded MT5 DEMO execution component only after the analysis and paper-trading systems have been validated.

**Core principle:** TensoFx must not force BUY or SELL. WAIT is valid and expected whenever evidence, freshness, confirmation or risk conditions are insufficient.

A detected concept is not automatically a setup. A qualified setup is not automatically an entry. An analytical entry is not a guarantee of profit.

---

## 2. Collaboration and repository rules

- GitHub `main` is the source of truth.
- The user manually replaces files and commits changes through GitHub.
- Always fetch the latest complete file from `main` before preparing a replacement.
- Provide complete-file replacements, not line-by-line patches.
- Preserve existing functionality, interfaces, authentication and database records.
- Work on one file at a time unless the user explicitly requests a coordinated multi-file change.
- Give the exact file path and a separate copy-ready commit message.
- Wait for the user's confirmation before moving to the next file.
- When the user says â€œDoneâ€, verify the file on GitHub `main`; do not ask whether it was committed.
- Never claim a change was committed, deployed, compiled or runtime-tested without evidence.
- Prefer free/zero-budget services and avoid workflows requiring paid agent credits.
- Clearly distinguish source-verified implementation from user-reported runtime results and from planned work.

The user is not a programmer and prefers simple instructions and complete replacements suitable for the GitHub web editor.

---

## 3. Infrastructure and data protection

### Current infrastructure

- Repository: `tensonnthambo35-stack/TensoFx-V3`
- Branch: `main`
- Cloudflare Worker: `tensofx-v4`
- Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
- Frontend assets: repository `assets/` directory
- Market-data source: MT5 Expert Advisor
- Broker: TemplerFX

Netlify operational credits were exhausted. Do not make the development workflow dependent on Netlify Agent Runner or paid deployment credits. Cloudflare and GitHub remain the preferred low-cost route.

### Existing Cloudflare bindings

| Binding | Resource | Responsibility |
|---|---|---|
| `DB` | `tensofx-users` | Authentication, users, accounts and paper-trading records |
| `MARKET_DB` | `tensofx_market` | Market candles and latest prices |
| `MARKET_DATA` | Existing KV namespace | Market-data storage/cache responsibilities |

Existing databases and user records must be preserved. Never reset, delete or recreate them as a shortcut. Market-data ingestion must remain separate from authentication and paper-trading records.

### Market-data endpoints

- `POST /api/market-data` â€” authenticated live market-data upload.
- `POST /api/history-candles` â€” authenticated historical candle upload; must not update the latest live bid/ask snapshot.
- `GET /api/candles?symbol=EURUSD&timeframe=M5&limit=2000` â€” read-only candle retrieval.

Important backend rules:

- POST requests use the configured Bearer API key.
- Historical data must use `/api/history-candles`, never the live endpoint.
- Preserve the existing live-update guard.
- Do not treat attempted persistence counts as independently confirmed database writes.
- Validate timestamps, OHLC consistency and candle continuity; candle count alone does not prove complete history.

---

## 4. Active scope and application structure

EURUSD is the only active instrument in the initial release. GBPUSD, USDJPY and USDCHF may be considered later, after EURUSD is stable and validated.

The folder reorganisation is complete. Do not restructure the repository without a specific technical reason.

Relevant structure:

```text
TensoFx-V3/
â”œâ”€â”€ assets/
â”‚   â”œâ”€â”€ core/
â”‚   â”‚   â”œâ”€â”€ app.js
â”‚   â”‚   â”œâ”€â”€ chart-engine.js
â”‚   â”‚   â”œâ”€â”€ analysis-controller.js
â”‚   â”‚   â”œâ”€â”€ chart-annotation-display.js
â”‚   â”‚   â””â”€â”€ paper-engine.js
â”‚   â”œâ”€â”€ engines/
â”‚   â”‚   â”œâ”€â”€ analysis-engine.js
â”‚   â”‚   â””â”€â”€ market-context-engine.js
â”‚   â”œâ”€â”€ strategies/
â”‚   â”‚   â””â”€â”€ smc.js
â”‚   â”œâ”€â”€ index.html
â”‚   â””â”€â”€ styles.css
â”œâ”€â”€ docs/
â”‚   â”œâ”€â”€ PROJECT_STATUS.md
â”‚   â”œâ”€â”€ BUILD_PLAN.md
â”‚   â”œâ”€â”€ CHART_ANNOTATION_CONTRACT.md
â”‚   â””â”€â”€ PAPER_TRADING_RISK_RULES.md
â”œâ”€â”€ mt5/
â”‚   â””â”€â”€ TensoFxBridge.mq5
â”œâ”€â”€ worker.js
â”œâ”€â”€ auth.js
â”œâ”€â”€ wrangler.jsonc
â””â”€â”€ package.json
```

The current frontend loading sequence in `assets/index.html` places the analysis engine and market-context engine before SMC, then loads the analysis controller and chart engine, followed by the annotation display controller and paper engine. Preserve dependency order when changing script loading.

---

## 5. MT5 bridge and market-data test status

File: `mt5/TensoFxBridge.mq5`  
Version: **3.10**  
Recorded GitHub `main` blob SHA: `be6cd39353195e1deab85143bc2deebc5003b1f0`

The bridge reads broker data from MT5, backfills historical candles and uploads live market updates. It is a **read-only market-data bridge**, not an order-execution EA.

Historical backfill targets:

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| **Total** | **7,500** |

These are targets only; actual history depends on data available in the broker's MT5 terminal.

### User-reported successful runtime tests

The user reported that MT5 Bridge v3.10:

- Connected successfully.
- Completed historical backfill.
- Retrieved fresh live market data.
- Sent data successfully to the Cloudflare Worker.
- Enabled the chart to render candles and chart markings.
- Supported EURUSD timeframe switching and chart zoom.

**Evidence classification:** User-reported runtime results. They have not been independently reproduced by the assistant. A full audit of all target candles, timestamp continuity and OHLC validity remains outstanding.

The bridge API key is private. Do not ask the user to post it in chat or commit it to GitHub. The configured input should contain only the actual key value; the bridge adds the Bearer prefix itself.

---

## 6. Offline and stale-data observations

During the user's offline test, the PC was disconnected from Wi-Fi. The user observed:

| Component | Observed result |
|---|---|
| MT5 connection | Disconnected |
| Data freshness | STALE |
| Historical candles | Remained visible |
| Chart annotations/markings | Disappeared |
| Price line | Turned yellow to indicate stale data |
| Worker log | `live update not confirmed` |
| Last candle timestamp | Retained |

These are user-observed results, not a complete verification of all stale-data protections.

### Required behaviour

- Historical candles may remain visible after disconnection.
- Original candle timestamps must be retained.
- Stale prices must not be presented as confirmed live prices.
- Stale or unknown data must not create fresh BUY/SELL confirmation or open a new paper trade.
- Existing historical analysis may be retained only if its stale/historical status is clear and its lifecycle remains accurate.
- A reconnect must trigger proper freshness validation before new signals are considered.

### Outstanding issue

Annotations disappeared when the connection was lost. Investigate the annotation display/controller event path and determine why previously calculated annotations are no longer rendered. The desired outcome is to retain safe historical annotations with correct stale status, not to display them as fresh signals. Do not ask the user to repeat the timing test unless a specific missing measurement becomes essential.

---

## 7. Analysis architecture

The intended pipeline separates:

1. Market-data validation and freshness.
2. Market-condition/context analysis.
3. Independent strategy analysis.
4. Strategy-specific setup construction and qualification.
5. Evidence aggregation and confluence assessment.
6. Primary opportunity selection and conflict handling.
7. Entry-readiness assessment.
8. Risk and paper-trade eligibility.

No simple majority voting. No double-counting overlapping evidence. Supporting strategies must not be forced to agree unless the primary strategy's own methodology requires that confirmation.

### Market Context Engine

File: `assets/engines/market-context-engine.js`  
Recorded version in earlier source inspection: 1.1.0.

Its context responsibilities include trend and moving-average context, ATR volatility, confirmed swing structure, HH/HL and LH/LL classification, close-confirmed BOS/CHoCH, equal highs/lows, liquidity-sweep context, dealing-range premium/discount/equilibrium and explanatory notes. It provides supporting context and must not independently force a final BUY or SELL.

### Strategy roadmap

| Strategy/module | Scope | Status |
|---|---|---|
| SMC | Structure, liquidity, FVGs, order-block candidates and related concepts | Implemented foundation; audit/integration work pending |
| ICT | ICT methodology and PD-array evidence | Pending |
| CRT | Candle-range framework and confirmation | Requires a separate agreed specification |
| Trendline | Trendlines, breaks, retests and confluence | Pending |
| Candlestick | Contextual candle patterns and rejection | Pending |
| Volume & Volatility | MT5 tick-volume activity and volatility context | Pending |
| Session & News | Session context and economic-event risk | Pending |

Each methodology must retain its own rules, evidence, qualification and invalidation. SMC and ICT are distinct methodologies even where they share terminology or concepts. Do not treat an ICT three-bar swing as CRT without a separately defined CRT rule.

---

## 8. SMC module â€” current audit state

File: `assets/strategies/smc.js`  
Current source version: 1.2.0  
GitHub `main` blob SHA: `032032a2888fa769268fe3658ff7d20ba8013954`

The module includes detection for swing structure, HH/HL/LH/LL, BOS/CHoCH, equal highs/lows, liquidity sweeps, three-candle FVGs and order-block candidates. It also builds a developing setup record and annotation objects.

### Current source-level findings

- `buildSetups()` currently builds a FORMING setup using structural breaks, liquidity sweeps, order-block candidates and aligned FVG evidence when available.
- The setup's evidence identifiers include values such as `SMC_BOS`, `SMC_CHOCH`, liquidity-sweep identifiers and directional OB/FVG identifiers.
- `buildAnnotations()` produces concept/evidence identifiers for swings, equal highs/lows, sweeps, BOS/CHoCH, FVGs and OB candidates.
- Some setup evidence identifiers do not align directly with annotation evidence identifiers.
- Setup `supporting_concepts` contains human-readable labels, while the annotation display association logic expects stable machine identifiers/evidence relationships.
- Annotation metadata currently assigns `setup_ids: []` and `setup_relevance: 'NONE'` in the SMC metadata builder.
- The SMC source still includes `ADVANCED_ANALYSIS` in annotation display metadata, although the product decision is to remove Advanced Analysis as a user-facing mode.

These mismatches can prevent annotations from being associated with the active setup and can leave relevant evidence hidden. Fix the stable identifiers/associations rather than guessing relationships from chart proximity or display labels.

### SMC work still required

- Correct setup-to-annotation association using stable IDs and evidence references.
- Remove obsolete Advanced Analysis display metadata and align SMC annotations with the single intelligent display policy.
- Validate coherent chronological swing sequences and structure classification.
- Refine CHoCH with timeframe/context awareness.
- Strengthen OB qualification using relevant structure, liquidity, displacement and mitigation.
- Validate FVG lifecycle and mitigation against OHLC candles.
- Expand internal/external liquidity and multi-timeframe evidence.
- Validate historical examples before changing detection thresholds.

Do not claim actual institutional orders are observed. SMC describes price-action evidence and analytical inference from broker candles.

---

## 9. Chart annotation system

Dedicated specification: `docs/CHART_ANNOTATION_CONTRACT.md`  
Current GitHub `main` blob SHA: `dfb6ae76fc676454b1307915f77b872aaf42dffa`

The contract has been updated as a foundation specification. It defines shared annotation identity and metadata, geometry, lifecycle, importance, setup association, filtering, interaction, stale-data handling, integration and reliability requirements. Its status is **updated specification; implementation and runtime verification remain in progress**.

### Agreed product decision

The chart must have **one Intelligent Setup-Focused Display**. Remove the Advanced Analysis mode and its selector. The chart should be clean and show only evidence relevant to current eligible setups. Do not delete or weaken the underlying detection/evidence collection merely to reduce chart clutter.

The pipeline must distinguish:

- Detection.
- Evidence retention.
- Setup qualification.
- Relevance and importance assessment.
- Chart visibility.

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

Importance must be based on validity, lifecycle, setup association and analytical significanceâ€”not visual prominence alone.

### Display policy

Prioritise qualified or active setup components, relevant zones and levels, essential supporting evidence, critical invalidation and validated entry/risk levels. Hide unrelated historical concepts, unqualified observations, minor swings and repetitive noise by default. Keep complete evidence internally for analysis and audit.

### UI decisions

- Remove the Advanced Analysis tab/mode and selector.
- Remove the redundant Connection Status box below the chart; the existing `MT5 LIVE` indicator is sufficient.
- Do not show technical explanatory text such as â€œhistorical annotations retainedâ€ in offline mode. Perform the safe underlying behaviour without cluttering the chart.
- Annotation selection should expose concept, symbol/timeframe, direction, lifecycle, price/coordinates, reason, evidence, strategy association and invalidation/mitigation information.

### Source implementation status

`assets/core/chart-annotation-display.js`  
Version: 1.2.0  
SHA: `239b7dd44c16af746aec97d72bd78d5b77d59681`

The current display controller implements one `INTELLIGENT` mode, keeps last-fresh annotation/setup snapshots, filters display around eligible setups, and handles stale/offline state without a visible technical stale message. It attempts setup association using annotation evidence IDs against setup evidence IDs, or annotation concept IDs against setup supporting concepts.

`assets/core/chart-engine.js`  
SHA: `3d87580bd6be3dde15f546c95cb13678f0143627`

The chart engine exposes `setAnnotations`, `clearAnnotations`, `refresh` and `getState`. It replaces the active annotation collection when `setAnnotations` is called and listens for analysis updates. Its candle-update handler filters existing annotations for the active symbol/timeframe and redraws them.

`assets/core/analysis-controller.js`  
SHA: `7a7671c14cd86ab1672609a74f7b40b964e882be`

The controller coordinates candle updates, analysis and chart/UI events. It requires further inspection alongside the display controller to resolve the offline annotation disappearance.

**Important integration gap:** The SMC setup/annotation identifiers are not yet consistently associated. The current display filter can therefore hide annotations that should be relevant. Correct the identifiers and associations explicitly; do not use proximity or text-label guessing.

---

## 10. Analysis engine and freshness safeguards

File: `assets/engines/analysis-engine.js`  
Source version: 1.3.0  
GitHub `main` blob SHA: `484cdb34687fe2b074dfdebcab83c6062a4d3632`

The current source includes setup symbol normalisation and preserves annotation metadata including importance, lifecycle, setup IDs, setup relevance, display metadata and `market_data`. Annotation merging aggregates metadata, strategy IDs, evidence IDs and setup IDs.

The source also contains stale/market-closed gating intended to prevent strategy execution from stale data and return conservative neutral/wait output when fresh evidence is unavailable.

**Classification:** Source-level implementation verified by fetching the current file from GitHub. Complete runtime behaviour and integration with every strategy/controller path have not been independently verified.

Do not remove or weaken the existing stale-data safeguards while fixing annotations. A stale display must never become a fresh signal. Validate freshness at the point where analysis is accepted and again before a paper trade can be opened.

---

## 11. First Analyst output reviewed

The first user-supplied EURUSD H4 analysis output reported:

- Bias: `NEUTRAL`
- Decision: `WAIT`
- Evidence quality: `INSUFFICIENT`
- Trend: `DOWN`
- Market structure: `RANGING`
- Volatility: `NORMAL`
- Two registered and executed modules
- Fourteen evidence items

The evidence included market-structure, equal-high/equal-low and bullish/bearish FVG findings, including mitigated and unmitigated zones. One untouched bearish FVG was reported around 1.07489â€“1.07497 with MEDIUM strength. This was a detected concept, not a qualified SELL setup.

Audit questions remain around swing/equal-high/equal-low classification, FVG lifecycle, session timezone boundaries and the apparent difference between trend and structure classifications. The output appropriately returned WAIT with insufficient evidence.

These values are from the supplied application output; they are not independently recalculated market findings.

---

## 12. Paper-trading risk rules

Specification: `docs/PAPER_TRADING_RISK_RULES.md`  
GitHub `main` blob SHA: `715e61ae27231413e49877f551c1c0baa16efe91`

The risk-rules document is committed as a design specification. The rules are **not yet confirmed as implemented in the paper engine**.

Key agreed rules:

- Three consecutive losing trades lock new orders for the rest of the trading day.
- A win resets the consecutive-loss count.
- A break-even outcome interrupts the losing streak.
- A separate daily monetary/percentage loss limit locks new positions when reached; whichever limit is reached first applies.
- Existing open trades continue to be managed after a lockout.
- The scanner may continue monitoring, but it cannot open new positions while locked.
- No arbitrary maximum number of winning trades.
- No martingale or recovery-based risk increases.
- Counters reset on the next trading day using the configured broker/account timezone.
- Counters are independent for each virtual account and the journal retains the lockout reason and trade context.

The paper engine currently has initial risk-calculation functionality, but automated trade opening, position lifecycle, journal persistence, enforcement and statistics remain incomplete. Paper trading must remain separate from real MT5 execution.

---

## 13. News, volume and execution boundaries

### News and fundamentals â€” planned

A future module should retrieve reliable economic-calendar/news information, identify affected currencies, classify expected impact only where evidence supports it, distinguish expected impact from actual market reaction, and apply risk restrictions around major releases. News must not independently force BUY or SELL. Never fabricate events or outcomes.

### Volume interpretation

MT5 Forex volume is generally tick volume: price-update activity from the broker feed, not total centralised global Forex traded volume. Label it accurately. Any delta-style calculation must be described as a broker-feed activity proxy and treated as supporting context, not an independent trigger.

### Separate MT5 DEMO execution â€” future only

The current bridge remains read-only. A separate execution EA may be considered only after analytical and paper-trading validation. It must verify DEMO account status and include strict risk limits, duplicate-order prevention, stop-loss checks, spread/slippage controls, reconciliation and emergency disable. No real-money execution is part of the current release.

---

## 14. Foundational reference library

User-provided strategy references:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

Use these as the foundation when developing their respective modules. Preserve the source terminology and methodology. Do not silently replace the source's rules with general trading knowledge. Where a source does not specify a rule, identify the gap and agree a specification before implementation.

---

## 15. Current source inventory and latest recorded identifiers

The following identifiers were checked against GitHub `main` during this handover. Always fetch again before editing because SHAs change after commits.

| File | Current recorded SHA / status |
|---|---|
| `docs/PROJECT_STATUS.md` | `35470069ac5afcbe37f6a117276d3c7aa5c18967` (before this replacement) |
| `docs/CHART_ANNOTATION_CONTRACT.md` | `dfb6ae76fc676454b1307915f77b872aaf42dffa` |
| `docs/PAPER_TRADING_RISK_RULES.md` | `715e61ae27231413e49877f551c1c0baa16efe91` |
| `assets/core/chart-annotation-display.js` | `239b7dd44c16af746aec97d72bd78d5b77d59681` |
| `assets/core/analysis-controller.js` | `7a7671c14cd86ab1672609a74f7b40b964e882be` |
| `assets/core/chart-engine.js` | `3d87580bd6be3dde15f546c95cb13678f0143627` |
| `assets/engines/analysis-engine.js` | `484cdb34687fe2b074dfdebcab83c6062a4d3632` |
| `assets/strategies/smc.js` | `032032a2888fa769268fe3658ff7d20ba8013954` |
| `assets/index.html` | `b95196b8bc6b312e79471a67c0318f993203a7fa` |
| `mt5/TensoFxBridge.mq5` | `be6cd39353195e1deab85143bc2deebc5003b1f0` |
| `docs/BUILD_PLAN.md` | `9e0c0eda0aaf94530ecd535935c9aeaa8b28ed4b` |

### Frontend entry point

`assets/index.html` has already been updated to remove the redundant connection-status button while preserving the `MT5 LIVE` indicator, profile connection details and annotation display script. The user confirmed the replacement was pasted; the current file was verified on GitHub `main` with SHA `b95196b8bc6b312e79471a67c0318f993203a7fa`.

---

## 16. Immediate next development steps

Proceed in this order, one file at a time:

1. **Audit and correct `assets/strategies/smc.js`.** Align setup evidence IDs with annotation evidence IDs using explicit stable identifiers. Remove obsolete `ADVANCED_ANALYSIS` metadata and align SMC annotation metadata with the single intelligent setup-focused display. Avoid unnecessary changes to detection thresholds or methodology while fixing the association contract.
2. **Inspect `assets/core/analysis-controller.js` and `assets/core/chart-annotation-display.js`.** Trace offline/disconnect events and determine why the last fresh annotations are not retained/rendered as safe historical annotations.
3. **Verify stale-data transitions.** Ensure disconnect, reconnect, delayed data and unknown freshness cannot create fresh entries or open paper trades. Preserve the existing analysis-engine safeguards.
4. **Validate chart annotation integration.** Check setup eligibility, symbol/timeframe matching, lifecycle, importance and stable setup/evidence associations.
5. **Align `docs/BUILD_PLAN.md`** with the updated contract and current implementation status after the technical audit.
6. Continue SMC methodology improvements using historical candle validation.
7. Add independent strategy modules in a controlled sequence: ICT, CRT, Trendline, Candlestick, Volume/Volatility, Session/News.
8. Build central opportunity/confluence and entry-readiness evaluation only when independent strategy outputs are sufficiently reliable.
9. Complete automated paper trading, enforce the documented risk rules and build the journal/performance reporting.
10. Consider separate MT5 DEMO execution only after sustained validation. Do not introduce live-money execution.

Do not create a second chart engine, duplicate the SMC module, reset databases or restructure the folder arrangement without a specific requirement.

---

## 17. Permanent safety and engineering rules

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
- Keep EURUSD as the initial instrument until the full workflow is sufficiently tested.

---

## 18. Handover summary

### Implemented in source / documented

- Cloudflare Worker infrastructure and separated market-data storage.
- MT5 Bridge v3.10 source and historical/live ingestion paths.
- Initial market-context and SMC analysis modules.
- Analysis engine metadata-preservation updates.
- Chart engine annotation API.
- Intelligent setup-focused annotation display foundation.
- Updated chart annotation contract.
- Paper-trading risk-rules specification.
- Frontend removal of redundant connection-status UI.

### User-reported runtime results

- MT5 bridge connected.
- Historical backfill completed.
- Fresh live market data reached Cloudflare.
- EURUSD candles and chart markings rendered.
- Timeframe switching and zoom worked.
- On disconnection, candles remained, stale status appeared, price line turned yellow and the last candle timestamp remained.
- Annotations disappeared on disconnection; this is an outstanding issue.

### Not yet complete or fully verified

- Reliable historical annotation retention/rendering while offline.
- Full stale-data safety verification across all event paths.
- Consistent SMC setup-to-annotation association.
- Full SMC methodology validation.
- ICT, CRT, Trendline, Candlestick, Volume/Volatility and Session/News modules.
- Complete central setup qualification and entry-readiness logic.
- Automated paper-trade lifecycle, risk enforcement and journal.
- Full independent audit of historical backfill continuity and OHLC integrity.
- Separate MT5 DEMO execution and forward testing.

**Next checkpoint:** Fix the explicit SMC setup/annotation identifier mismatch, then trace the controller/display disconnect path. Keep the chart in one clean Intelligent Setup-Focused Display and preserve stale-data safety throughout.

---

**Final principle:** TensoFx should identify what the market data actually supports, allow each methodology to validate its own opportunity, explain and retain the evidence, display only relevant setup information, distinguish fresh from stale data and enforce independent risk controls. It must never manufacture a trade simply because a signal is expected.
