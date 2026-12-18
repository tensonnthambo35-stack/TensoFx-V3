# TensoFx V3 — Project Status

**Last updated:** 18 December 2026  
**Repository:** `tensonnthambo35-stack/TensoFx-V3`  
**Branch:** `main`  
**Broker:** TemplerFX  
**Initial pair:** EURUSD  
**Backend:** Cloudflare Workers  
**Worker:** `tensofx-v4`  
**Development approach:** Zero-budget wherever practical.

## 1. Project Objective

TensoFx is a mobile-first Forex Trading Intelligence System designed to analyse market conditions, identify potential trading opportunities, explain its reasoning and manage risk.

The system must support independent strategies, multi-timeframe analysis, historical market evidence and Paper trading.

**Core rule:** BUY and SELL must be evidence-based. WAIT is always acceptable when conditions are insufficient.

No real-money execution is authorised.

## 2. Current Architecture

- **Frontend:** HTML, CSS and JavaScript in `assets/`.
- **Backend:** Cloudflare Worker.
- **Database:** Cloudflare D1.
- **Market data:** MT5 read-only Expert Advisor bridge.
- **Broker:** TemplerFX.
- **Supported timeframes:** M5, M15, H1, H4 and D1.
- **Initial instrument:** EURUSD.

The existing databases, authentication and historical records must be preserved.

## 3. Implemented Components

- MT5 market-data bridge and historical candle backfill.
- Cloudflare market-data API and historical retrieval.
- Independent market-data repository.
- Multi-timeframe analysis coordinator.
- Analysis controller and freshness safeguards.
- Candlestick chart with zoom, pan and annotations.
- Market Context Engine.
- SMC strategy engine, currently version 1.2.3.
- Historical evidence database and initial lifecycle tracking.
- Historical candle pagination in the Worker.

These components have been inspected at source level. Full runtime and deployment verification remains outstanding where not explicitly recorded.

## 4. Current Issues

**A. MT5 timestamp conversion**

The bridge currently calculates its server UTC offset once during initialisation and reuses it.

TemplerFX uses GMT+2 during standard time and GMT+3 during daylight saving time. Applying one fixed offset to historical candles can therefore produce incorrect timestamps.

The historical timestamp audit identified this as an issue requiring correction.

**Important:** Existing database timestamps must not be bulk-shifted until the correct conversion method has been established.

**B. Historical data and chart navigation**

The analysis repository and multi-timeframe components are integrated, but progressive historical loading and chart navigation through older candles still need further development and verification.

**C. Analysis efficiency**

The analysis workflow needs further review to avoid unnecessary repeated calculations while preserving scheduled market-data refreshes.

## 5. Current Development Stage

<badge color="warning">In progress</badge> **Historical Data and Multi-Timeframe Intelligence Foundation**

The latest SMC chronological correction (version 1.2.3) is committed to `main`.

Latest relevant commit: `6611c0d4b7ff1b55c5b3a551bbc437f5a13816af`

## 6. Immediate Next Task

**Correct the MT5 bridge timestamp conversion.**

Before changing the EA:

1. Inspect the complete current bridge.
2. Establish a reliable GMT+2/GMT+3 historical conversion method.
3. Account for daylight-saving transitions and ambiguous timestamps.
4. Prepare test cases.
5. Preserve the existing database and bridge functionality.

After that, verify database timestamps, optimise multi-timeframe scheduling and continue improving historical chart navigation.

## 7. Future Development

- Complete and validate independent trading strategies.
- Central opportunity evaluation.
- Automated entry, stop-loss and take-profit proposals.
- Deterministic risk management.
- Paper trading and performance evaluation.
- Separate MT5 DEMO execution adapter.
- Long-term statistical learning and controlled strategy improvement.

These are future objectives, not claims of completed functionality.

## 8. Development Rules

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

**Project principle:** Build carefully, verify every change and protect the integrity of the trading system.
