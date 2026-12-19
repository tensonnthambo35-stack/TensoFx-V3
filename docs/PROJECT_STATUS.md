TensoFx V3 — Project Status

Last updated: 19 December 2026
Repository: "tensonnthambo35-stack/TensoFx-V3"
Branch: "main"
Broker: TemplerFX
Initial pair: EURUSD
Backend: Cloudflare Workers
Worker: "tensofx-v4"
Development approach: Zero-budget wherever practical.

1. Project Objective

TensoFx is a mobile-first Forex Trading Intelligence System designed to analyse market conditions, identify potential trading opportunities, explain its reasoning and manage risk.

The system must support independent strategies, multi-timeframe analysis, historical market evidence and Paper trading.

Core rule: BUY and SELL must be evidence-based. WAIT is always acceptable when conditions are insufficient.

No real-money execution is authorised.

2. Current Architecture

- Frontend: HTML, CSS and JavaScript in "assets/".
- Backend: Cloudflare Worker.
- Database: Cloudflare D1.
- Market data: MT5 read-only Expert Advisor bridge.
- Broker: TemplerFX.
- Supported timeframes: M5, M15, H1, H4 and D1.
- Initial instrument: EURUSD.

The existing databases, authentication and historical records must be preserved.

3. Implemented Components

- MT5 market-data bridge and historical candle backfill.
- Cloudflare market-data API and historical retrieval.
- Independent market-data repository.
- Multi-timeframe analysis coordinator.
- Analysis controller and freshness safeguards.
- Candlestick chart with zoom, pan and annotations.
- Market Context Engine.
- SMC strategy engine, currently version 1.2.3.
- Historical evidence database and initial lifecycle tracking.
- Progressive historical candle loading and chart navigation.
- Technical analysis caching in the multi-timeframe coordinator, version 1.1.0.

Verification notes:

- Progressive historical loading was tested and confirmed to work.
- Technical caching has been implemented and committed. Runtime verification of cache hits and misses remains pending.

4. Current Issues and Engineering Decisions

A. MT5 Historical Timestamp Conversion

Status: Design approved; implementation pending.

The MT5 bridge ("mt5/TensoFxBridge.mq5", version 3.10) currently calculates the server UTC offset once during initialisation and reuses that offset for historical candles and live ticks.

This is unsuitable for historical data spanning different server-time offsets.

TemplerFX documentation describes server time as GMT+2 during standard time and GMT+3 during daylight saving time. However, dated broker announcements from 2026, including a November announcement showing GMT+3, create uncertainty about whether the broker follows the standard European daylight-saving schedule consistently.

Therefore:

- Do not assume the European DST calendar is automatically the broker's actual historical schedule.
- Do not assume the current server offset applied to historical candles.
- Do not bulk-shift existing D1 database timestamps.
- Do not overwrite original market records before independent validation.

4.1 Timestamp Engine Design

Introduce an independent TensoFX Timestamp Engine responsible for resolving MT5 server timestamps into UTC.

The conversion authority must be centralised rather than relying exclusively on the MT5 EA.

4.2 Historical Offset Registry

Maintain a versioned historical offset registry containing:

- Broker/server identifier.
- Period start and end.
- Applicable UTC offset in seconds.
- Evidence/source reference.
- Confidence status.
- Conversion-rule version.

Possible offset values include:

- UTC+2 = 7200 seconds.
- UTC+3 = 10800 seconds.

Important: These are possible offset values, not confirmation that either offset applies to a particular historical period. Each period must be supported by evidence.

Confidence states:

- VERIFIED
- PROVISIONAL
- UNKNOWN

Unverified periods must not silently produce trusted UTC timestamps.

4.3 Conversion Process

For each historical candle:

1. Receive the original MT5 server timestamp.

2. Identify the applicable historical offset period.

3. Resolve the offset using the historical registry.

4. Calculate UTC using:
   
   "UTC = Server Timestamp - UTC Offset"

5. Validate chronological order and timeframe consistency.

6. Record the conversion method, offset and rule version.

7. Accept validated records or quarantine unresolved records.

4.4 Ambiguous and Invalid Timestamps

The engine must detect:

- Ambiguous timestamps during clock rollback.
- Nonexistent local times during clock advancement.
- Duplicate timestamps.
- Chronological inconsistencies.
- Missing candles and unexpected timeframe gaps.

The engine must not silently guess an offset for ambiguous or unsupported periods.

Where the correct UTC instant cannot be established, the record must be marked unresolved.

4.5 Preserve Original Data

The existing "market_candles" table and production records must remain untouched during initial implementation.

Proposed additional audit storage should record:

- Original server timestamp.
- Candidate UTC timestamp.
- Applied UTC offset.
- Broker/server identifier.
- Conversion-rule version.
- Evidence reference.
- Validation status.
- Conversion confidence.

Corrected candidate records must be compared against existing records before any production migration.

4.6 Live and Historical Conversion

Historical candles must use the historical offset registry.

Live ticks must use a dynamically measured server-to-UTC relationship, with appropriate freshness checks.

Recent candles should be cross-checked against live timing where possible.

The startup-only offset must not remain the universal conversion method.

4.7 Timestamp Engine Test Requirements

Before production use, test:

1. UTC+2 conversion.
2. UTC+3 conversion.
3. Daylight-saving forward transition.
4. Daylight-saving backward transition.
5. Ambiguous timestamps.
6. Weekend gaps.
7. Missing candles.
8. Duplicate timestamps.
9. Chronological consistency across M5, M15, H1, H4 and D1.
10. Live tick conversion after a server offset change.

B. Historical Data and Chart Navigation

Progressive historical candle loading has been implemented and tested.

Older candles load when navigating left, while preserving the user's chart position.

Further verification and improvements should preserve this behaviour.

C. Analysis Engine Efficiency

Technical caching has been implemented in:

"assets/core/multi-timeframe-analysis.js"

Version: 1.1.0

The coordinator caches technical analysis by symbol and timeframe, reusing results when candle data and relevant dependencies remain unchanged.

Dynamic metadata such as freshness, market session and connection status is refreshed independently.

Runtime verification is still pending.

5. Current Development Stage

Stage: Historical Data Integrity and Multi-Timeframe Intelligence.

The current focus is protecting the accuracy of historical market data while improving analysis efficiency.

The timestamp conversion issue is a design and implementation priority. No production timestamp correction has been performed.

6. Immediate Next Tasks

Priority 1 — Timestamp Engine

1. Establish reliable historical TemplerFX server offsets using dated evidence.
2. Resolve the discrepancy between the documented GMT+2/GMT+3 arrangement and dated broker announcements.
3. Inspect the current D1 schema and design separate timestamp audit storage.
4. Implement the timestamp resolver independently of the production candle pipeline.
5. Prepare automated conversion and transition test cases.
6. Validate candidate conversions against MT5 source data.
7. Upgrade the bridge only after the conversion method is established.
8. Perform a controlled database migration only after validation and explicit approval.

Priority 2 — Analysis Efficiency Verification

Complete the pending runtime test for technical caching.

Verify that repeated analysis on unchanged candle data produces cache hits and that changed data or dependencies correctly trigger recalculation.

Priority 3 — Continued Intelligence Development

Continue improving independent strategy analysis, multi-timeframe interpretation and evidence-based opportunity evaluation.

7. Future Development

- Complete and validate independent trading strategies.
- Central opportunity evaluation.
- Automated entry, stop-loss and take-profit proposals.
- Deterministic risk management.
- Paper trading and performance evaluation.
- Separate MT5 DEMO execution adapter.
- Long-term statistical learning and controlled strategy improvement.

These are future objectives, not claims of completed functionality.

8. Development Rules

1. Read this document at the beginning of every new TensoFx development session.
2. Fetch the latest source from GitHub before proposing changes.
3. Work on one file at a time.
4. Provide complete, copy-ready replacement files.
5. Include the exact file path and a copy-ready commit message.
6. The user performs GitHub commits.
7. Verify each committed change before proceeding.
8. Preserve working functionality, databases and existing records.
9. Never claim deployment, compilation or runtime success without verification.
10. Keep the implementation lightweight and avoid paid development services.
11. Never promote unverified timestamp conversions into production data.
12. Keep original server timestamps available for auditing and future correction.

Project principle: Build carefully, verify every change and protect the integrity of the trading system.
4.5.1 Timestamp Audit Database — Initial Setup Complete

Status: Database schema created and verified in Cloudflare D1.

Database: tensofx_market
Migration: migrations/0002_timestamp_engine_audit.sql

Created tables:
- timestamp_offset_registry
- timestamp_conversion_audit

Created indexes:
- idx_timestamp_registry_period
- idx_timestamp_registry_confidence
- idx_timestamp_audit_series
- idx_timestamp_audit_candidate
- idx_timestamp_audit_status
- idx_timestamp_audit_batch

Verification:
- Both tables confirmed in sqlite_master.
- All six requested indexes confirmed.
- Primary-key auto-indexes confirmed.
- Offset registry entries: 0.
- Timestamp audit records: 0.

No historical offset assumptions have been inserted.
No production market candles have been modified.
No existing timestamps have been shifted.

This completes the initial audit-storage database setup only.
The resolver, evidence-backed offset registry population, validation tests and controlled migration remain pending.
