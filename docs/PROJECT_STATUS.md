
# TensoFx V3 — Current Project Status & Development Handover

**Status date:** 15 December 2026  
**Repository:** https://github.com/tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** `main`  
**Project:** TensoFx — Mobile-first Forex Trading Intelligence Assistant  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD

---

## 1. Project Vision

TensoFx is a mobile-first Forex analysis assistant designed to provide structured, evidence-based market analysis using verified broker data.

The initial release focuses exclusively on EURUSD while retaining an extensible architecture for future currency pairs.

The application is intended to:

- Analyse market structure and price action.
- Identify potential trading opportunities.
- Explain the evidence supporting or rejecting a setup.
- Classify market conditions and trading sessions.
- Provide explicit WAIT decisions when evidence is insufficient.
- Support automatic paper trading and performance tracking.
- Eventually support a separate, safeguarded MT5 DEMO execution system.

TensoFx must never fabricate market data, force trading signals or claim profitability without adequate testing.

---

## 2. Development and Collaboration Rules

- GitHub `main` is the source of truth.
- Work directly on `main`; do not create feature branches.
- The user manually replaces files and commits changes.
- Provide complete-file replacements rather than partial code patches.
- Before replacing a file, fetch its latest complete version from GitHub.
- Preserve existing functionality, interfaces, authentication and database records.
- Work on one file at a time.
- Provide the exact file path and a copy-ready commit message.
- Wait for confirmation of the commit before moving to another file.
- Never claim a change is committed, deployed, compiled or tested without verification.
- Prioritise zero-budget and free-tier solutions.
- The user currently works primarily from an Android phone. PC-based MT5 testing will take place when the development stage requires it.

---

## 3. Hosting and Infrastructure

### Application infrastructure

- Source control: GitHub.
- Repository: `tensonnthambo35-stack/TensoFx-V3`.
- Branch: `main`.
- Hosting/backend: Cloudflare Workers.
- Worker name: `tensofx-v4`.
- Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
- Frontend: Existing TensoFx V4 mobile-first interface.
- Market-data source: MT5 Expert Advisor.
- Broker: TemplerFX.

Netlify is no longer the primary deployment route because its operational credits were exhausted. Avoid relying on Netlify Agent Runner credits.

### Cloudflare database bindings

Preserve these existing bindings:

| Binding | Resource | Responsibility |
|---|---|---|
| `DB` | `tensofx-users` | Authentication, users, accounts and paper trading |
| `MARKET_DB` | `tensofx_market` | Market candles and latest prices |
| `MARKET_DATA` | Existing KV namespace | Retained market-data storage |

The `tensofx_market` database contains:

- `market_candles`
- `market_latest_prices`

**Permanent rule:** Never delete, reset or overwrite the existing user database. Keep market-data ingestion and retrieval separate from authentication and paper-trading records.

---

## 4. Instrument and Timeframe Scope

### Initial release

Only EURUSD is active.

Supported timeframes:

- M5
- M15
- H1
- H4
- D1

Future instruments:

- GBPUSD
- USDJPY
- USDCHF

These pairs are deferred until the EURUSD implementation is stable.

The architecture must allow future instruments to be activated without redesigning the application.

---

## 5. Current Repository Structure

The following structure was verified on GitHub `main` on 15 December 2026.

```text
TensoFx-V3/
│
├── assets/
│   ├── strategies/
│   │   └── smc.js
│   │
│   ├── analysis-controller.js
│   ├── analysis-engine.js
│   ├── app.js
│   ├── chart-engine.js
│   ├── icon.svg
│   ├── index.html
│   ├── login.html
│   ├── manifest.webmanifest
│   ├── market-context-engine.js
│   ├── paper-engine.js
│   ├── styles.css
│   └── sw.js
│
├── docs/
│   ├── BUILD_PLAN.md
│   └── PROJECT_STATUS.md
│
├── mt5/
│   └── TensoFxBridge.mq5
│
├── auth.js
├── package.json
├── README.md
├── worker.js
└── wrangler.jsonc
```

The `assets/strategies/` directory has been created and the SMC module has been committed there.

Further folder organisation may be introduced as the architecture develops. Do not move existing files without first checking their references, script-loading paths and dependencies.

---

## 6. Current Source-Code Status

The following versions and GitHub file identifiers were checked during this handover.

| File | Current version/status | GitHub SHA |
|---|---|---|
| `worker.js` | Market-data and backend implementation | `190f6f8d8060ac1164d2d445fdf1523dbd8e9c63` |
| `mt5/TensoFxBridge.mq5` | Version 3.10 | `be6cd39353195e1deab85143bc2deebc5003b1f0` |
| `assets/analysis-engine.js` | Version 1.2.0 | `c6940951da7579eabec5af826d5ea61cb975f8a1` |
| `assets/market-context-engine.js` | Version 1.1.0 | `2e963641e1893569df889f34f3103646939cd11e` |
| `assets/analysis-controller.js` | Version 1.2.0 | `7a7671c14cd86ab1672609a74f7b40b964e882be` |
| `assets/chart-engine.js` | Existing chart engine | `2a2b7314f6e10b94a4f4bb70c448ed1a5de474a7` |
| `assets/app.js` | Existing application interface | `c52fbee45c52a1691633b58f4c509a0e1ea3286b` |
| `assets/index.html` | Existing frontend entry point | `fa3e042920ff4a1e15a1e29850c32572b443409a` |
| `assets/paper-engine.js` | Initial paper-risk calculator | `7d71c886582d49e69aefe693d05a18e1682308ac` |
| `assets/strategies/smc.js` | SMC evidence module 1.0.0 | `a559f772708eb8c750c412353dfd37c5ca722a4d` |

These SHAs are reference identifiers, not permanent guarantees. Always fetch the latest version before editing.

---

## 7. Market-Data Backend

The Worker separates market-data storage from user and paper-trading data.

### Main endpoints

**Live market-data upload**

`POST /api/market-data`

Receives live market updates and persists candle data and the latest price snapshot.

**Historical candle upload**

`POST /api/history-candles`

Persists historical candles only. It must never update the latest live bid/ask snapshot.

**Candle retrieval**

`GET /api/candles?symbol=EURUSD&timeframe=M5&limit=2000`

Retrieves stored candles chronologically, with a maximum retrieval limit of 2,000 candles.

Expected response includes:

- `status`
- `symbol`
- `timeframe`
- `count`
- `received_at`
- `bars`

When no candles are available, the endpoint returns a waiting state with an empty bars array.

### Backend safety rules

- GET candle retrieval remains public and read-only.
- POST endpoints require the configured Bearer API key.
- Historical backfill must use `/api/history-candles`.
- Never upload historical candles through `/api/market-data`.
- Preserve the existing 30-second live-update guard.
- Historical uploads bypass the live-update guard.
- Do not assume that a returned candle count proves timestamp continuity.
- Verify timestamps, OHLC consistency and expected candle sequences.

Current configured limits:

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

Its responsibilities are:

- Read broker data from MT5.
- Support EURUSD and the five agreed timeframes.
- Upload historical candles.
- Verify stored history through the Worker.
- Start live market-data uploads after the historical verification process.

### Historical backfill target

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| Total | 7,500 |

These are targets, not guaranteed available history. Actual uploads depend on the history available in the broker's MT5 terminal.

### Backfill rules

1. Upload sequentially and resumably.
2. Keep each batch within the configured limits.
3. Compare expected MT5 timestamps with stored database timestamps.
4. Upload only missing timestamps when resuming.
5. Verify candle continuity for every timeframe.
6. Start live mode only after the required historical verification is complete.

The PC-based coordinated test and final bridge verification have not yet been completed.

---

## 9. Market-Analysis Architecture

TensoFx will use independent analytical modules rather than relying on a single indicator or strategy.

The architecture separates:

1. Evidence collection.
2. Evidence validation.
3. Confluence evaluation.
4. Setup classification.
5. Risk evaluation.
6. Paper-trade execution.

Individual strategy modules must not issue final BUY or SELL decisions.

They should return structured evidence, relevant levels, invalidation conditions and explanatory notes.

### Planned independent strategy modules

| Module | Responsibility | Status |
|---|---|---|
| Market Context | Trend, structure, volatility and session context | Implemented |
| SMC | Structure, liquidity, FVG and order-block candidates | Initial module committed |
| ICT | ICT concepts and PD-array evidence | Pending |
| CRT | Candle-range framework and confirmation | Pending specification |
| Trendline | Major/minor trendlines and break evidence | Pending |
| Candlestick | Contextual candlestick patterns | Pending |
| Volume & Volatility | Tick-volume activity and volatility evidence | Pending |
| Session & News | Trading sessions and news impact classification | Pending |

### Market Context Engine

Version 1.1.0 currently provides:

- SMA20 and SMA50 trend context.
- ATR volatility.
- Confirmed swing highs and lows.
- HH/HL and LH/LL classification.
- Close-confirmed BOS and CHoCH.
- Equal highs and equal lows.
- Basic liquidity-sweep detection.
- Dealing-range premium, discount and equilibrium.
- Structural levels and explanatory notes.

The module collects evidence and does not issue trade signals.

### SMC module

File:

`assets/strategies/smc.js`

Version: 1.0.0

The committed module currently includes:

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
- Explanatory analysis notes.

The module explicitly treats order blocks and liquidity as price-action inferences. It does not claim to observe institutional orders directly.

**Integration status:** The file is committed, but the current `assets/index.html` script list does not yet load `strategies/smc.js`. Its registration and runtime integration must be completed and verified.

### ICT and CRT distinction

ICT and CRT must remain separate analytical modules.

The uploaded ICT reference material includes concepts such as:

- Fair Value Gaps.
- Order blocks.
- Breaker and mitigation blocks.
- Premium and discount.
- Dealing ranges.
- Liquidity.
- Power of Three.
- Time-based concepts and killzones.

The uploaded references do not provide a complete, independently specified CRT methodology.

An ICT three-bar swing must not be treated as equivalent to CRT. Define and agree on CRT rules before implementing that module.

---

## 10. Confluence and Setup Evaluation

A simple strategy-voting system is not acceptable.

Not every strategy must agree before a setup can qualify.

The evaluator must distinguish:

- Mandatory setup conditions.
- Supporting evidence.
- Conflicting evidence.
- Major invalidation conditions.
- Missing evidence.
- Data freshness and market availability.

A strong invalidation condition may reject a setup even when several supporting conditions agree.

### Planned setup states

- WAIT
- EARLY
- DEVELOPING
- CONFIRMED
- REJECTED
- EXPIRED

The evaluator must explain why a setup qualifies, remains incomplete or is rejected.

WAIT remains the default whenever evidence is insufficient, contradictory or stale.

BUY and SELL decisions are not yet enabled.

---

## 11. Chart and Frontend Status

The existing chart engine:

- Supports EURUSD.
- Supports M5, M15, H1, H4 and D1.
- Retrieves stored candles from Cloudflare.
- Separates the latest live bid from historical candle data.
- Displays tick-volume bars.
- Sends validated candle updates to the analysis controller.

The analysis controller:

- Receives chart candle updates.
- Submits data to the analysis engine.
- Publishes structured analysis.
- Renders analytical results.
- Displays data freshness and Worker receipt age.

The frontend retains its existing mobile-first interface.

The analyst mode selector currently changes UI state but does not independently change analytical logic. The analyst question form is not yet a fully implemented conversational analytical assistant.

The frontend must not display stale or disconnected data as a live trading opportunity.

---

## 12. Volume Data Interpretation

Forex is decentralised. MT5 commonly supplies tick volume, which measures price-update activity rather than centralised traded volume across the entire Forex market.

Therefore:

- Label the available data as tick volume.
- Do not represent it as total global Forex traded volume.
- Any cumulative volume delta calculation must be clearly qualified as a broker-feed activity proxy.
- Volume evidence must be supporting context, not an independent trade trigger.

---

## 13. Paper Trading Status

The current `assets/paper-engine.js` provides an initial risk calculator.

Existing functionality includes:

- Configurable starting balance.
- Fixed-dollar and percentage risk preferences.
- Structural stop-loss calculations.
- Optional take-profit calculations.
- Broker pip-size and pip-value checks.
- Lot-size calculations.
- Minimum-lot and lot-step validation.
- Risk warnings when broker minimum volume exceeds preferred risk.

Current default settings include:

- Starting balance: USD 15.
- Fixed risk preference: USD 1.50.
- Daily loss limit configuration: 10%.

These are configuration defaults, not recommendations to trade live.

### Still required

The current engine is not yet a complete automated paper-trading system.

Pending features include:

- Automatic qualifying-setup detection.
- Simulated trade opening.
- Open-position tracking.
- Stop-loss and take-profit monitoring.
- Trade closure and outcome recording.
- Trade journal.
- Win rate and performance statistics.
- Daily loss-limit enforcement.
- Strategy-specific performance reporting.

Paper trading must remain separate from real MT5 execution.

---

## 14. News and Fundamental Analysis

A future news module should:

- Retrieve a reliable economic calendar or news feed.
- Identify the affected currencies.
- Classify expected directional impact where evidence supports it.
- Distinguish expected impact from confirmed market reaction.
- Identify high-impact events.
- Apply appropriate restrictions around major releases.
- Avoid inventing news or predicting an outcome with certainty.

News classification must be evidence-based and should not independently force a trade.

---

## 15. Separate MT5 DEMO Execution

Live order execution is not part of the current market-data bridge.

A separate MT5 execution Expert Advisor may be developed after the analysis and paper-trading systems are sufficiently validated.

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

## 16. Reference Materials

The following user-provided documents form the foundational reference library for strategy development:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

These sources should guide the terminology, concepts and rules of their respective analytical modules.

Do not claim that a source specifies a methodology when it does not.

In particular, CRT requires its own agreed specification before implementation.

---

## 17. Development Roadmap

### Stage 1 — Architecture and strategy foundation

- Maintain the EURUSD-first configuration.
- Organise analytical modules into appropriate folders.
- Integrate the SMC module into the analysis engine.
- Validate module registration and output.
- Implement the remaining independent strategy modules.
- Define the CRT methodology.
- Preserve the separation between evidence and final decisions.

### Stage 2 — Confluence and setup evaluation

- Define mandatory conditions.
- Define supporting evidence.
- Define invalidation rules.
- Implement setup lifecycle states.
- Implement explicit WAIT handling.
- Validate the evaluator against historical market data.

### Stage 3 — Market-data ingestion

- Complete the MT5 bridge integration checks.
- Perform historical EURUSD backfill.
- Verify all five timeframes.
- Validate continuity, timestamps and OHLC.
- Resume live uploads only after successful verification.

### Stage 4 — Automatic paper trading

- Connect confirmed setups to paper trading.
- Implement simulated trade lifecycles.
- Add trade journaling.
- Enforce daily and per-trade risk limits.
- Produce strategy performance statistics.

### Stage 5 — News and market intelligence

- Integrate reliable news/calendar data.
- Implement impact classification.
- Integrate session and event restrictions.
- Validate news handling.

### Stage 6 — Separate MT5 DEMO execution

- Develop the execution EA independently.
- Implement mandatory safeguards.
- Verify DEMO-account restrictions.
- Test order handling and reconciliation.

### Stage 7 — Forward testing

- Compare analytical and paper-trading results.
- Evaluate DEMO execution independently.
- Measure spread, slippage and drawdown.
- Test reliability across market conditions.
- Do not claim profitability without sufficient evidence.

---

## 18. Immediate Development Priorities

The next development work should follow this order:

1. Confirm the final `assets/` folder organisation.
2. Update and maintain this project-status document.
3. Inspect the latest `assets/index.html`.
4. Integrate `assets/strategies/smc.js` into the correct script-loading sequence.
5. Verify that SMC registers with the analysis engine.
6. Verify that the analysis engine receives and safely handles SMC evidence.
7. Test that stale data and closed-market conditions cannot produce live trade opportunities.
8. Continue with the next independent strategy module.

Do not begin a second SMC implementation or create a duplicate SMC file.

---

## 19. Permanent Safety and Engineering Rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force BUY or SELL.
- WAIT is the default decision.
- Never use stale data as fresh market evidence.
- Never treat historical analysis as a live opportunity.
- Never treat tick volume as total global Forex volume.
- Never assume a strategy module proves institutional activity.
- Never allow one strategy module to make the final trade decision.
- Never remove invalidation checks to increase signal frequency.
- Never mix market-data collection with order execution.
- Never overwrite existing user or paper-trading database records.
- Never bulk-shift historical timestamps using assumptions.
- Preserve authentication and existing working infrastructure.
- Test every integration before declaring it complete.
- Keep the initial release EURUSD-only until it is validated.

---

## 20. Latest Verified Handover

As of 15 December 2026:

- EURUSD remains the only active initial-release instrument.
- Five timeframes remain in scope.
- Cloudflare Worker and database architecture are established.
- The market-context engine is implemented.
- The SMC module has been committed to `assets/strategies/smc.js`.
- The SMC module is not yet loaded by the frontend script sequence.
- The confluence evaluator is not yet implemented.
- BUY/SELL decisions remain disabled.
- The paper-trading engine is still an initial risk calculator, not a complete automated trading system.
- Historical backfill and coordinated PC bridge verification remain pending.
- CRT requires a separate agreed methodology.
- No claim of profitability or live-trading readiness is justified.

**Next action:** Complete the assets folder organisation, then integrate and validate the committed SMC module without duplicating existing code.
