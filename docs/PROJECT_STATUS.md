
# TensoFX V3 — Project Status

Last updated: 19 December 2026

Repository: `tensonnthambo35-stack/TensoFx-V3`
Branch: `main`
Broker: TemplerFX
MT5 server: `TemplerSecuritiesJSC-Server 1`
Initial pair: EURUSD
Backend: Cloudflare Workers
Worker: `tensofx-v4`
Development approach: Zero-budget wherever practical.

---

## 1. Project Objective

TensoFX is a mobile-first Forex Trading Intelligence System designed to analyse market conditions, identify potential trading opportunities, explain its reasoning and manage risk.

The system must support:

- Independent trading strategies.
- Multi-timeframe analysis.
- Historical market evidence.
- Technical and fundamental analysis.
- Structured trading opportunities.
- Deterministic risk management.
- Paper trading and performance evaluation.

Core decision principle:

BUY and SELL must be evidence-based. WAIT is always acceptable when conditions are insufficient.

No real-money execution is authorised.

---

## 2. Current Architecture

- Frontend: HTML, CSS and JavaScript in `assets/`.
- Backend: Cloudflare Worker.
- Worker entry configuration: `timestamp/worker-entry.js`.
- Original Worker implementation: `worker.js`.
- Database: Cloudflare D1.
- Market data: MT5 read-only Expert Advisor bridge.
- Broker: TemplerFX.
- Supported timeframes: M5, M15, H1, H4 and D1.
- Initial instrument: EURUSD.

### Cloudflare resources

Worker:
` tensofx-v4 `

Worker endpoint:
`https://tensofx-v4.tensonnthambo35.workers.dev`

Market database:
`tensofx_market`

Market database ID:
`b7d921d7-6928-4170-8bf2-97687ced6211`

Market database binding:
`MARKET_DB`

User database:
`tensofx-users`

User database binding:
`DB`

KV binding:
`MARKET_DATA`

Important: Existing databases, authentication, market data and historical records must be preserved.

---

## 3. Implemented Components

### 3.1 Market Data and Charting

- MT5 market-data bridge and historical candle backfill.
- Cloudflare market-data API and historical retrieval.
- Independent market-data repository.
- Candlestick chart with zoom, pan and annotations.
- Progressive historical candle loading and chart navigation.
- Market Context Engine.
- Multi-timeframe analysis coordinator.
- Analysis controller and freshness safeguards.
- SMC strategy engine, version 1.2.3.
- Historical evidence database and initial lifecycle tracking.

Progressive historical loading was tested and confirmed to work.

### 3.2 Analysis Efficiency

File:
`assets/core/multi-timeframe-analysis.js`

Version: 1.1.0

Technical analysis caching has been implemented.

The coordinator:

- Caches technical analysis by symbol and timeframe.
- Reuses results when candle data and relevant dependencies remain unchanged.
- Refreshes dynamic metadata independently.
- Tracks cache entries, hits, misses and analysis run outcomes.

Runtime verification of cache hits and misses remains pending.

### 3.3 MT5 Bridge

File:
`mt5/TensoFxBridge.mq5`

Current version: 3.10

The bridge remains unchanged.

It currently calculates the server UTC offset during initialisation and reuses that offset for historical candles and live ticks.

This is a known historical timestamp limitation.

No bridge upgrade has been performed as part of the current timestamp-engine work.

---

## 4. Timestamp Engine — Current Implementation

Status: Independent resolver, chronology validator, diagnostic validator and diagnostic endpoint implemented and committed.

The timestamp engine is being developed separately from the production candle pipeline.

Its purpose is to resolve original MT5 server timestamps into reliable UTC timestamps using evidence-backed historical offset information.

No unverified offset may silently become a trusted conversion.

### 4.1 Historical Offset Evidence

TemplerFX documentation describes:

- UTC+2 during standard time.
- UTC+3 during daylight saving time.

However, dated broker announcements from 2026, including a November announcement showing GMT+3, create uncertainty about whether the broker follows the standard European daylight-saving schedule consistently.

The historical CSV structural audit also does not establish the actual historical offset schedule.

Therefore:

- Do not assume the European DST calendar is the broker's actual schedule.
- Do not assume the current offset applies to historical candles.
- Do not populate VERIFIED registry periods without adequate evidence.
- Do not bulk-shift production candle timestamps.
- Preserve original server timestamps for auditing.

Evidence documents:

- `timestamp/evidence/templerfx-server-1-offset-evidence.md`
- `timestamp/evidence/history-csv-structural-audit.md`
- `timestamp/evidence/bridge-v3.10-source-audit.md`

Historical offset verification remains pending.

### 4.2 Database Audit Storage

Status: Initial database setup and UTC-based registry migration completed.

Database:
`tensofx_market`

Migrations:

- `migrations/0002_timestamp_engine_audit.sql`
- `migrations/0003_utc_based_offset_registry.sql`

Tables:

- `timestamp_offset_registry`
- `timestamp_conversion_audit`

The registry uses UTC-based effective period boundaries.

The audit table preserves conversion observations separately from production market data.

Indexes include:

- `idx_timestamp_registry_period`
- `idx_timestamp_registry_confidence`
- `idx_timestamp_audit_series`
- `idx_timestamp_audit_candidate`
- `idx_timestamp_audit_status`
- `idx_timestamp_audit_batch`

Verification confirmed the tables and indexes.

The registry has no VERIFIED historical offset periods.

No production market candles have been shifted or modified.

The diagnostic endpoint has not yet been deployed, so live diagnostic collection has not started.

### 4.3 Independent Timestamp Resolver

File:
`timestamp/timestamp-resolver.js`

Version: 1.1.0

Status: Implemented.

The resolver:

- Accepts original MT5 server timestamps.
- Matches timestamps against the historical offset registry.
- Uses UTC-based effective period boundaries.
- Produces candidate UTC timestamps.
- Preserves the original server timestamp.
- Rejects ambiguous or unsupported registry matches.
- Does not assume a broker offset or DST calendar.
- Requires VERIFIED entries to contain a rule version and evidence reference.

Only one unambiguous VERIFIED registry match can be accepted.

Unresolved records remain unresolved rather than receiving guessed timestamps.

The resolver performs no database reads or writes and does not modify production candles.

Test file:
`timestamp/timestamp-resolver.test.js`

### 4.4 Chronology and Timeframe Validator

File:
`timestamp/chronology-validator.js`

Version: 1.2.0

Status: Implemented.

Supported timeframes:

- M5
- M15
- H1
- H4
- D1

The validator checks:

- Invalid timestamps.
- Duplicate timestamps.
- Out-of-order candles.
- Unexpected timeframe intervals.
- Missing intervals and gaps.
- Short intervals.
- Offset-adjusted chronology.

Offset-adjusted chronology requires complete accepted VERIFIED resolver provenance.

The resolver's candidate UTC timestamp must match the candle timestamp being validated.

Unverified offset observations cannot influence interval calculations.

Test file:
`timestamp/chronology-validator.test.js`

### 4.5 Diagnostic Payload Validator

File:
`timestamp/diagnostic-payload-validator.js`

Version: 1.0.0

Status: Implemented.

The validator checks diagnostic observations before persistence.

It validates:

- Broker/server identifier.
- Symbol and supported timeframe.
- Original server timestamp.
- Candidate UTC timestamp.
- Applied offset.
- Offset measurement time.
- Timestamp source.
- Conversion-rule version.
- Source payload size.
- Diagnostic batch size.

It performs no database writes and makes no timestamp conversion assumptions.

Unverified observations remain diagnostic only.

Test file:
`timestamp/diagnostic-payload-validator.test.js`

### 4.6 Diagnostic Collection Endpoint

File:
`timestamp/diagnostic-endpoint.js`

Version: 1.1.0

Status: Implemented and committed; live deployment pending.

Endpoint:

`POST /api/timestamp-diagnostics`

Security:

- Uses existing `TENSOFX_API_KEY` Bearer authentication.
- Validates incoming payloads.
- Enforces request-size limits.
- Rejects malformed JSON.
- Uses the existing `MARKET_DB` binding.

Persistence:

- Writes only to `timestamp_conversion_audit`.
- Uses D1 batch persistence.
- Preserves original server timestamps.
- Stores candidate timestamps and conversion observations.
- Uses `UNKNOWN` confidence and `PENDING` validation status for incoming diagnostic observations.
- Does not automatically create historical registry entries.

The endpoint does not write to:

- `market_candles`
- `market_latest_prices`
- `timestamp_offset_registry`

Test file:
`timestamp/diagnostic-endpoint.test.js`

### 4.7 Worker Routing Integration

File:
`timestamp/worker-entry.js`

Version: 1.0.1

Status: Committed.

The entry point:

- Routes `/api/timestamp-diagnostics` requests to the isolated diagnostic handler.
- Handles browser OPTIONS preflight requests.
- Forwards all other requests to the original `worker.js`.

This preserves existing Worker routes.

File:
`wrangler.jsonc`

The configured main entry point is now:

`./timestamp/worker-entry.js`

Existing asset, KV and D1 bindings are preserved.

Important: The routing and configuration changes are committed, but the updated Worker has not yet been deployed or tested live.

---

## 5. Timestamp Engine Automated Verification

Workflow:

`.github/workflows/timestamp-tests.yml`

Runtime:
Node.js 22

Test command:

`node --test timestamp/*.test.js`

The workflow runs automatically for relevant timestamp code changes on `main` and pull requests.

Latest verified workflow:

- Run number: 22
- Run ID: `50467834080`
- Commit: `6bb2735683401fc25e5983fcf44c4b74e7cdeeb4`
- Result: SUCCESS

The workflow completed its checkout, Node.js setup and timestamp test steps successfully.

The test suite covers the independent timestamp modules.

This CI result does not prove that the Cloudflare Worker has been deployed or that the live endpoint works.

---

## 6. Current Development Stage

Stage: Historical Data Integrity and Multi-Timeframe Intelligence.

The timestamp engine's independent components and diagnostic collection code have been implemented.

The immediate focus is now:

1. Keep production market data protected.
2. Deploy the diagnostic endpoint only after deployment approval.
3. Test the live diagnostic route and authentication.
4. Verify safe D1 audit persistence.
5. Collect real MT5 timestamp observations.
6. Establish reliable historical broker offset periods.
7. Validate candidate UTC conversions independently.

No production timestamp correction has been performed.

---

## 7. Immediate Next Tasks

### Priority 1 — Diagnostic Endpoint Deployment and Verification

1. Review the final Worker entry point and configuration.
2. Confirm the deployment target and existing bindings.
3. Obtain explicit approval before deploying.
4. Deploy the updated Worker.
5. Verify the existing health and market-data routes remain functional.
6. Test diagnostic OPTIONS preflight handling.
7. Test authentication and invalid payload rejection.
8. Submit a controlled diagnostic observation.
9. Verify that the observation is stored only in `timestamp_conversion_audit`.
10. Confirm that production market candles remain unchanged.

### Priority 2 — Historical Broker Offset Verification

1. Collect original MT5 server timestamps and measured UTC offsets.
2. Preserve measurement timestamps and source information.
3. Compare observations against dated broker evidence.
4. Establish historical UTC offset periods only when evidence is sufficient.
5. Keep unsupported periods UNKNOWN.
6. Do not infer historical offsets from current observations alone.

### Priority 3 — Timestamp Engine Integration

1. Validate resolver output against actual diagnostic observations.
2. Validate chronology across M5, M15, H1, H4 and D1.
3. Test offset transitions and ambiguous timestamps.
4. Compare candidate conversions against original MT5 data.
5. Upgrade the MT5 bridge only after the conversion method is established.
6. Prepare a controlled migration plan.
7. Require explicit approval before any production timestamp migration.

### Priority 4 — Analysis Efficiency Verification

Complete runtime testing of technical caching.

Verify that:

- Repeated analysis on unchanged candle data produces cache hits.
- Changed candle data triggers recalculation.
- Changed dependencies trigger recalculation.
- Dynamic metadata continues to refresh.

### Priority 5 — Continued Intelligence Development

Continue improving:

- Independent strategy analysis.
- Multi-timeframe interpretation.
- Central opportunity evaluation.
- Entry, stop-loss and take-profit proposals.
- Deterministic risk management.
- Paper trading and performance evaluation.

---

## 8. Future Development

- Complete and validate independent trading strategies.
- Central opportunity evaluation.
- Automated entry, stop-loss and take-profit proposals.
- Deterministic risk management.
- Paper trading and performance evaluation.
- Separate MT5 DEMO execution adapter.
- Long-term statistical learning and controlled strategy improvement.

These are future objectives, not claims of completed functionality.

No real-money execution is authorised.

---

## 9. Development Rules

1. Read this document at the beginning of every new TensoFX development session.
2. Fetch the latest source from GitHub before proposing changes.
3. Work on one file at a time.
4. Provide complete, copy-ready replacement files.
5. Include the exact file path and a copy-ready commit message.
6. The user performs GitHub commits.
7. Verify each committed change before proceeding.
8. Preserve working functionality, databases and existing records.
9. Never claim deployment, compilation or runtime success without verification.
10. Keep implementation lightweight and avoid paid development services.
11. Never promote unverified timestamp conversions into production data.
12. Keep original server timestamps available for auditing and future correction.
13. Obtain explicit approval before production data migrations or real-money execution changes.

Project principle:

**Build carefully, verify every change and protect the integrity of the trading system.**
