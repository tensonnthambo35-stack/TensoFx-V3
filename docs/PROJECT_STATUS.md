# Project Status Reconciliation — Historical Intelligence and Architecture Audit

**Update date:** 17 December 2026  
**Branch reviewed:** `main`  
**Status:** Audit consolidated; user commitment pending.

This update supplements the existing project status. It does not replace the original project purpose, safety rules, runtime test record or mandatory working agreement.

## A. Worker Historical Candle Pagination

**Status: IMPLEMENTED — SOURCE VERIFIED; LIVE ENDPOINT TEST PENDING**

The Worker now supports progressive historical candle retrieval through the `GET /api/candles` endpoint.

Supported behaviour:

- Initial retrieval using the existing endpoint.
- Optional `before` timestamp for retrieving older candles.
- Exclusive timestamp filtering to avoid returning the cursor candle again.
- One additional database row requested to determine whether more history exists.
- `has_more` response field.
- `oldest_time` and `newest_time` response fields.
- Chronological candle ordering.
- Existing response fields retained for compatibility.

Example requests:

```text
GET /api/candles?symbol=EURUSD&timeframe=M5&limit=500
GET /api/candles?symbol=EURUSD&timeframe=M5&limit=500&before=TIMESTAMP
```

The Worker implementation has been fetched from GitHub `main` and source-verified.

**Not yet verified:** Actual live HTTP responses, deployed Worker behaviour and progressive chart integration.

## B. Historical Candle Database Verification

**Status: PREVIOUS DATABASE AUDIT RECORDED; FRESH QUERY NOT YET PERFORMED**

The previous database inspection recorded the following `market_candles` structure:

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

The composite primary key is `(symbol, timeframe, bar_time)`.

The lookup index is `idx_market_candles_lookup` on `(symbol, timeframe, bar_time DESC)`.

Previously recorded EURUSD results:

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

These findings describe the previous audit, not guaranteed current database totals or complete historical continuity.

The MT5 Bridge v3.10 backfill targets were recorded as:

- M5: 2,000
- M15: 2,000
- H1: 1,500
- H4: 1,000
- D1: 1,000

The bridge retrieves missing candles in batches of 500. Do not rewrite the working bridge without a verified defect.

## C. Historical Evidence Database

**Status: MIGRATION APPLIED; INITIAL LIFECYCLE TEST RECORDED**

Migration `migrations/0001_historical_evidence.sql` was previously applied to `MARKET_DB`.

Created tables:

- `market_evidence`
- `market_evidence_events`

Six supporting indexes were also created.

Previous archive inspection recorded 129 evidence records:

| Status | Records |
|---|---:|
| DETECTED | 72 |
| CANDIDATE | 25 |
| FULLY_MITIGATED | 21 |
| QUALIFIED | 7 |
| PARTIALLY_MITIGATED | 2 |
| MIDPOINT_REACHED | 2 |

One FVG lifecycle was tested:

- One DETECTED event was recorded.
- One STATUS_CHANGED event was recorded.
- Repeated analysis did not create a duplicate record or reset the original detection and transition timestamps.

This is an initial lifecycle test. It does not establish that every evidence type or lifecycle transition has been validated.

Known limitations:

1. Evidence source-candle references currently represent timestamp roles rather than validated candle records.
2. Evidence writes and event inserts are separate database operations, not one transaction.
3. `GET /api/evidence` supports filters but is capped at 200 records.
4. Evidence retrieval does not yet provide cursor pagination or price-range relevance filtering.
5. Historical evidence is an archive of observations, not automatically a live signal or entry confirmation.
6. The archive has no automatic expiry or deletion.

These limitations must be addressed during the Historical Intelligence Foundation.

## D. Historical Timestamp Audit

**Status: CSV AUDIT INSPECTED; BROKER TIMEZONE/DST VALIDATION PENDING**

The uploaded `TensoFx_History_Time_Audit.csv` was inspected.

Recorded findings:

- 500 rows inspected.
- 250 H4 candles and 250 D1 candles.
- All rows used a recorded offset of 10,800 seconds.
- Candidate UTC timestamps matched the arithmetic conversion of server time minus three hours.
- No duplicate timestamps were found within either timeframe.
- No invalid OHLC rows were found.
- Larger observed gaps were consistent with market closures, but did not independently establish historical completeness.

The current MT5 bridge calculates the server UTC offset during EA initialization and applies that offset when converting candle timestamps.

Further investigation is required to establish whether the broker's historical timezone and daylight-saving behaviour permits one fixed offset to be applied across the entire historical dataset.

**Permanent safeguard:** Do not bulk-shift existing database timestamps based on an assumed timezone correction. Establish the timestamp convention first and preserve original source information.

## E. Independent Market-Data Repository and Analysis Decoupling

**Status: REPOSITORY FILE EXISTS; APPLICATION INTEGRATION INCOMPLETE**

The file `assets/core/market-data-repository.js` exists in the project.

Its intended independent history targets are:

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |

It exposes `window.TensoFxMarketDataRepository` and provides methods including:

- `getSeries`
- `getSnapshot`
- `refreshSnapshot`
- `getStatus`

The repository expects the existing candle API response contract.

However:

- The repository script is not currently loaded by `assets/index.html`.
- The Analysis Controller still listens to `tensofx:candles-updated`.
- Chart candle updates still drive the current analysis workflow.
- The application does not yet use one shared, independent multi-timeframe analysis snapshot.
- Repository integration and its actual independent dataset semantics require further source inspection.
- The repository does not yet provide the complete progressive historical retrieval workflow.

The analysis engine's `maxCandles` ceiling is not equivalent to independent historical data retrieval.

**Architectural decision:** Do not simply increase the chart's candle limit and assume the analysis architecture is complete. Analysis data must be independent of the amount of history currently displayed on the chart.

## F. Progressive Chart History — Approved Behaviour, Not Yet Implemented

The agreed chart behaviour is:

1. Retrieve an initial batch of 500 candles.
2. Display approximately 100 candles initially.
3. Allow zooming and backward/forward navigation.
4. When the user approaches the oldest loaded candle, request another batch of 500 older candles using the Worker `before` cursor.
5. Merge the older candles chronologically.
6. Deduplicate by candle timestamp.
7. Preserve the user's chart viewport when older candles are prepended.
8. Continue retrieving history until the stored database history is exhausted.
9. Retain existing chart data during temporary API/network interruptions.
10. Keep analysis history independent from chart display history.

The current chart engine still initially retrieves 250 candles and pans only within loaded candles.

Worker pagination is implemented, but the chart's progressive loading and viewport-preservation behaviour remain outstanding.

## G. Revised Candlestick and Strategy Classification

**ARCHITECTURAL DECISION: CANDLESTICK ANALYSIS IS FOUNDATIONAL INTELLIGENCE, NOT SIMPLY A STANDALONE STRATEGY.**

Candlestick knowledge applies across trading methodologies. It provides shared price-action information that other strategy engines can consume.

The foundational candlestick intelligence layer should identify and interpret:

- Candle anatomy: open, high, low and close.
- Body and wick relationships.
- Bullish and bearish pressure.
- Rejection.
- Momentum and loss of momentum.
- Indecision.
- Consolidation and compression.
- Recognised candlestick formations and patterns.

Pattern recognition must remain separate from trade qualification.

Examples include engulfing patterns, hammer and shooting-star formations, doji and inside bars. Their significance depends on context, location, candle completion and subsequent price behaviour.

Selected candle formations may also support independent price-action setups without requiring ICT, SMC or CRT to identify an opportunity first.

The architecture must therefore distinguish:

1. **Candlestick Foundation:** Shared interpretation of candle behaviour and formations.
2. **Candlestick Pattern Recognition:** Identification and classification of individual formations.
3. **Price-Action Setup Rules:** Independent setup qualification using selected candle formations and their own explicit conditions.
4. **Central Opportunity Evaluator:** Assessment of those setups alongside opportunities from other strategies.

A recognised candle pattern must not automatically become a qualified setup or confirmed entry.

The foundational layer must be reusable by ICT, SMC, CRT, trendline and other applicable methodologies. It must not duplicate the same candle evidence across multiple engines.

## H. Revised Strategy and Intelligence Architecture

TensoFx must distinguish foundational intelligence, independent strategy engines and central evaluation.

### Foundational intelligence

- Candlestick anatomy and interpretation.
- Candlestick pattern recognition.
- Market Context Engine.
- Trend and volatility context.
- Shared market structure observations.
- Historical evidence and timeframe context.
- Data freshness and integrity.

### Independent strategy engines

- SMC.
- ICT.
- CRT.
- Trendline strategy.
- Other independently specified methodologies.

### Independent price-action setups

Selected candle formations may qualify as price-action opportunities through explicit setup rules.

These are not a requirement for every strategy and must not be confused with general candlestick knowledge.

### Central opportunity evaluator

The evaluator receives independently qualified opportunities and shared evidence.

It must:

- Preserve independent opportunities.
- Identify supporting, conflicting and opposing evidence.
- Avoid majority voting.
- Prevent duplicate evidence counting.
- Preserve strategy-specific requirements.
- Distinguish detection, qualification and entry confirmation.
- Return WAIT whenever evidence, freshness, confirmation or risk is insufficient.

No strategy must depend on another strategy to recognise its own valid opportunity.

## I. Immediate Development Direction

The next major deliverable remains the Historical and Multi-Timeframe Intelligence Foundation.

The work must proceed in this order:

1. Complete source audit of the Worker pagination, repository, chart engine, Analysis Controller and analysis engine.
2. Verify the current API response contract and repository behaviour.
3. Design and integrate one independent shared multi-timeframe snapshot.
4. Remove the Analysis Controller's dependency on chart candle updates without breaking existing freshness safeguards.
5. Integrate progressive chart history using the existing Worker cursor.
6. Preserve viewport position and timestamp deduplication.
7. Validate historical evidence identity, source-candle references, lifecycle and relevance.
8. Validate timestamp handling and broker timezone assumptions.
9. Continue runtime testing when safe and practical.

Do not begin a chart replacement before the repository and analysis decoupling design is established.

## J. Status Evidence Classification

Future project updates must label claims using the following distinctions:

- **Implemented — source verified:** The relevant code exists and has been inspected.
- **Database verified — historical audit:** A previous database query or inspection supports the stated result; it is not necessarily current.
- **User-reported runtime test:** The user observed the result in the running application.
- **Independently reproduced runtime test:** The behaviour has been reproduced and verified separately.
- **Approved — not implemented:** The design or requirement has been agreed but code is not complete.
- **Partially implemented:** Some required components exist but integration or validation is incomplete.
- **Unverified / deferred:** Evidence is insufficient to claim completion.

A source-level implementation must not be described as deployed or runtime-tested without separate evidence.

## K. Handover

The current project remains on GitHub `main`, with Cloudflare Workers as the preferred low-cost hosting and backend platform.

No GitHub files, branches, commits, databases or deployments were changed as part of this audit.

The user controls all GitHub edits and commits. The existing mandatory working agreement in this document remains in force.

The next checkpoint is source-level architecture reconciliation before any new code replacement.
