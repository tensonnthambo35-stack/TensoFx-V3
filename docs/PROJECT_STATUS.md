TensoFx V3 — Project Status

Project: TensoFx Trading Intelligence
Repository: TensoFx-V3
Primary branch: main
Status date: 14 December 2026
Current development stage: Stage 1 — Data Integrity
Current issue: H4/D1 historical candle timestamp inconsistency

---

1. Project Vision

TensoFx is an automated Forex Trading Intelligence Assistant designed to analyse financial markets, identify high-quality trading opportunities, validate trading setups and manage simulated and demo trading operations.

The long-term objective is to develop a reliable trading assistant capable of:

- Monitoring selected Forex markets continuously.
- Performing multi-timeframe technical analysis.
- Combining conventional technical analysis with SMC, ICT and CRT concepts.
- Identifying and validating high-probability trading setups.
- Automatically recording qualifying setups as internal paper trades.
- Automatically executing confirmed qualifying setups in a connected TemplerFX MT5 DEMO account.
- Managing demo positions and recording their complete lifecycle.
- Measuring strategy performance through historical testing, forward testing and demo execution results.

TensoFx must prioritise data integrity, risk management, disciplined execution and evidence-based performance.

No profitability claims may be made without sufficient testing.

---

2. Core Project Configuration

Component| Configuration
Project name| TensoFx
Platform| Mobile-first web application
Frontend| Existing TensoFx V4 interface
Backend| Cloudflare Workers
Database| Cloudflare D1
Source control| GitHub
Repository| TensoFx-V3
Market-data source| MetaTrader 5
Broker| TemplerFX
Execution account| TemplerFX MT5 DEMO
Market-data bridge| MT5 Expert Advisor
Future execution bridge| Separate MT5 execution EA
Initial instruments| EURUSD, GBPUSD, USDJPY, USDCHF
Timeframes| M5, M15, H1, H4, D1

The project should remain compatible with a zero-budget or minimal-budget infrastructure wherever technically practical.

Preserve working infrastructure and avoid unnecessary redesign.

---

3. Current Infrastructure

3.1 Frontend

The existing TensoFx V4 mobile-first interface includes:

- Dashboard and market monitoring.
- Market workspace and interactive candlestick charts.
- Analyst section.
- Signals section.
- Paper-trading section.
- Profile section.

3.2 Backend

- Cloudflare Workers handles API requests and market-data processing.
- Cloudflare D1 stores structured market and application data.
- Worker endpoints provide market snapshots and historical candle information.
- Existing authentication and API security mechanisms must be preserved.

3.3 Source control

GitHub is the single source of truth for project code.

Repository:

"https://github.com/tensonnthambo35-stack/TensoFx-V3"

Before modifying existing project files:

1. Inspect the current GitHub source.
2. Inspect "docs/PROJECT_STATUS.md".
3. Understand existing dependencies and integrations.
4. Preserve working functionality.
5. Provide complete replacement files when replacing existing files.
6. Never claim a change has been committed or deployed unless verified.

---

4. MT5 Market-Data Bridge

Current implementation

TensoFxBridge v2.11

The market-data bridge connects the user's MT5 terminal to the Cloudflare Worker.

Configured instruments:

- EURUSD
- GBPUSD
- USDJPY
- USDCHF

Configured timeframes:

- M5
- M15
- H1
- H4
- D1

Configuration:

- Historical request: 250 candles per symbol/timeframe.
- Upload interval: 5 seconds.
- Four instruments.
- Five timeframes.
- Twenty candle groups.

Verified milestones

- Bridge v2.11 compiled with zero errors and zero warnings.
- Initial history retrieval was improved to require the requested number of candles before accepting initial history.
- Incomplete initial history is retried rather than prematurely advancing the last-sent candle timestamp.
- Incremental candle transmission is preserved.
- Successful HTTP 200 responses and Worker save confirmations were observed.
- Logs showed candle groups prepared with 250 bars.
- Subsequent one-bar uploads were consistent with incremental updates.

Important architecture rule

The market-data bridge remains READ-ONLY.

It must never execute trading orders.

Its responsibilities are limited to:

- Retrieving market prices.
- Retrieving historical candles.
- Transmitting market snapshots.
- Transmitting forming candle updates.
- Reporting connection and transmission status.

The market-data bridge and future execution bridge must remain separate components.

---

5. Live Chart Synchronisation — VERIFIED

Previous problems

The project previously experienced:

- Incomplete historical candle transmission.
- Candle groups containing only one historical candle.
- Stale-history warnings.
- Live price lines moving ahead of candlesticks.
- Forming candles failing to progress correctly.
- Uncertainty about timestamp alignment.

Resolution and verification

The MT5 bridge was upgraded to v2.11.

The following were subsequently observed:

1. Initial candle-history loading improved.
2. Live market snapshots contained four instrument prices and twenty candle groups.
3. Current forming candles were transmitted.
4. Historical candle API responses showed updated OHLC values.
5. API receipt timestamps advanced during subsequent checks.
6. Live tick timestamps aligned with their corresponding candle intervals.
7. The chart's live-price overlay and current candle progressed together.
8. The dashboard changed from "STALE HISTORY" to "FRESH HISTORY".

User verification

The user manually tested all four configured currency pairs across all five configured timeframes.

The mobile chart workspace displayed historical candlesticks and live candle progression consistent with the MT5 desktop chart.

A live EURUSD quote was observed with approximately two seconds of age.

Current assessment

The live chart synchronisation milestone is VERIFIED through user testing.

However, visual chart verification does not independently prove that all 5,000 requested historical bars are correctly persisted in D1.

The following backend checks remain necessary:

- Verify historical record counts for all twenty groups.
- Verify candle continuity and timestamp ordering.
- Detect duplicate records and missing intervals.
- Verify OHLC integrity.
- Verify historical and live data freshness independently.
- Confirm that the Analyst receives validated candle data.

The stale-history mechanism must remain active and evidence-based.

Do not hide freshness warnings to make the interface appear healthy.

---

6. H4/D1 Timestamp Integrity Investigation — IN PROGRESS

Investigation date: 14 December 2026
Priority: High
Affected timeframes: H4 and D1
Affected instruments: EURUSD, GBPUSD, USDJPY and USDCHF

6.1 Problem identified

Database inspection revealed historical candle timestamp inconsistencies.

The same OHLC and tick-volume records appear under different timestamps separated by exactly three hours.

Examples include:

- H4 records with identical market values at timestamps such as 17:00 and 20:00.
- D1 records with identical market values under timestamps such as 21:00 and 00:00.

These patterns were observed across all four configured currency pairs.

Additional interval analysis showed:

- H4: 492 of 501 checked intervals were shorter than four hours; the minimum interval was one hour.
- D1: 448 of 500 checked intervals were shorter than 24 hours; the minimum interval was three hours.
- M5, M15 and H1 did not show the same short-interval pattern in that particular audit.

The findings indicate that H4/D1 historical timestamps are not consistently represented in the database.

They do not yet establish the exact cause.

6.2 Database duplicate investigation

A database self-join was used to identify records with identical OHLC and tick-volume values separated by 10,800 seconds (three hours).

The results showed repeated matching records across all four instruments.

The records also showed different ingestion/update timestamps.

Two recurring "updated_at" values in the examined results were:

- "2026-12-14T03:16:58.627Z"
- "2026-12-13T22:37:35.176Z"

The evidence suggests that the same market candles may have entered the database through different timestamp representations or ingestion passes.

This remains an investigation finding, not a confirmed explanation.

6.3 Historical MT5 audit

The separate "TensoFx_H4_TimestampAudit.mq5" diagnostic script was used to inspect EURUSD H4 history from 15–21 October 2026.

The original MT5 server-time sequence showed regular four-hour spacing:

- 00:00
- 04:00
- 08:00
- 12:00
- 16:00
- 20:00

The observed sequence did not contain the same one-hour or three-hour spacing found in the database.

The audit script used an assumed UTC offset of +3 hours.

Important: The audit script's assumed +3-hour value was not independent proof of the broker's UTC offset.

6.4 Current bridge timestamp implementation

The current bridge calculates the server offset using:

"TimeTradeServer() - TimeGMT()"

The resulting offset is rounded to 15-minute increments.

The bridge then converts candle timestamps using:

"serverTime - ServerUtcOffsetSeconds"

The current implementation applies the calculated offset to candle timestamps, including historical candle timestamps.

This behaviour must be investigated carefully.

A current offset may not necessarily represent the correct historical offset for every old candle, particularly when broker server-time rules have changed.

However, the observed three-hour duplicate pattern has not yet been conclusively attributed to this conversion.

6.5 Actual broker UTC offset verification — COMPLETED

On 14 December 2026, the user attached the running "TensoFxBridge.mq5" Expert Advisor to an MT5 EURUSD chart and inspected the Toolbox → Experts logs.

The bridge repeatedly reported:

"Broker UTC offset: 3 hours"

The reported value remained consistent across consecutive readings.

The user also compared the MT5 Market Watch clock with the PC clock.

Synchronized readings:

Clock| Time
MT5 Market Watch| 08:38
PC local time| 07:38
Difference| 1 hour

The PC clock was consistent with Malawi local time (UTC+2).

The broker clock was therefore one hour ahead of the PC clock, consistent with UTC+3.

6.6 Current conclusion

The running bridge's reported UTC+3 offset is consistent with the observed broker-versus-PC clock difference.

An unstable or obviously incorrect current broker offset is therefore less likely to explain the timestamp problem.

However:

- This does not prove that every historical candle conversion is correct.
- This does not establish whether another terminal or ingestion process contributed records.
- This does not establish whether older records were stored using a different timestamp convention.
- This does not identify the exact source of the duplicate H4/D1 records.

The H4/D1 timestamp issue remains OPEN.

6.7 Worker behaviour inspected

The current "worker.js" implementation was inspected.

The Worker:

- Validates incoming candle groups.
- Sorts incoming candles by time.
- Rejects duplicate timestamps within an incoming group.
- Stores "Math.floor(candle.time)" as received.
- Uses "(symbol, timeframe, bar_time)" as the UPSERT conflict key.
- Does not independently subtract or add three hours to candle timestamps.
- Does not automatically deduplicate candles that have different timestamps.
- Returns stored candles in ascending timestamp order.

The Worker therefore appears to preserve the timestamps received from the bridge rather than creating the observed three-hour shifts itself.

The investigation should continue upstream and across the complete ingestion path.

6.8 Next diagnostic actions

The next investigation must:

1. Inspect the exact running bridge logs and confirm the offset remains stable.
2. Compare actual MT5 server timestamps with the timestamps transmitted by the bridge.
3. Trace one identifiable candle from MT5 through the bridge into the Worker and D1.
4. Confirm whether more than one MT5 terminal, bridge instance or ingestion process is uploading data.
5. Check whether historical and live candles use the same timestamp convention.
6. Inspect the handling of current and completed H4/D1 candles.
7. Determine whether historical broker UTC-offset changes are relevant.
8. Repeat the duplicate and interval audits after the source of the inconsistency is identified.

6.9 Data protection rules during investigation

Until the cause is confirmed:

- Do not delete existing market-candle records.
- Do not bulk-shift timestamps.
- Do not apply an assumed three-hour correction.
- Do not change the current bridge offset calculation without evidence.
- Do not fabricate missing candles.
- Do not hide duplicate or continuity warnings.
- Do not redesign the working frontend or backend.
- Preserve the existing live market-data connection.

Any eventual correction must be tested against identifiable MT5 source candles before historical database repair is considered.

---

7. Market Context Engine

Current implementation

"assets/market-context-engine.js"

Version: 1.0.0

Implemented functionality:

- SMA20/SMA50 trend context.
- Moving-average alignment and slope.
- ATR14 volatility context.
- Relative ATR assessment against historical ATR median.
- Minimum historical candle requirement of 120 candles.
- Insufficient-evidence handling.

The engine is connected to the analysis engine and has been tested in context-only mode.

It does not independently issue BUY or SELL decisions.

When evidence is insufficient, the decision remains WAIT.

Remaining work

The Market Context Engine is a foundation, not the complete technical-analysis system.

The remaining technical modules are listed in Section 9.

The Analyst must not treat unvalidated H4/D1 history as reliable evidence.

---

8. New Trading Architecture — Dual Automated Trading System

Strategic decision

TensoFx will retain internal automatic paper trading and introduce fully automated execution on the user's TemplerFX MT5 DEMO account.

These systems serve different purposes and must operate independently.

System A: Internal Paper Trading

TensoFx automatically records qualifying confirmed trading setups as simulated trades.

Purpose:

- Strategy validation.
- Performance measurement.
- Historical and forward testing.
- Drawdown analysis.
- Expectancy measurement.
- Strategy comparison.

No broker order execution is required.

System B: Automated TemplerFX DEMO Trading

TensoFx automatically sends qualifying confirmed trading setups to the user's connected MT5 DEMO account.

Purpose:

- Actual MT5 order-placement testing.
- Broker execution validation.
- Spread and slippage measurement.
- Stop-loss and take-profit execution testing.
- Position-management testing.
- Automated trade-lifecycle verification.

The two systems must record their results independently.

Required workflow

1. MT5 transmits live market data.
2. TensoFx validates data freshness and integrity.
3. The analysis engine evaluates the market.
4. Technical modules identify potential setups.
5. Deterministic confluence and validation rules evaluate the setup.
6. Early or incomplete setups remain informational.
7. Once a setup meets all confirmation requirements, TensoFx automatically creates an internal paper trade.
8. The same qualifying setup is passed to the DEMO execution system when demo execution is enabled and all execution safeguards pass.
9. The execution system submits the corresponding order to the TemplerFX MT5 DEMO account.
10. TensoFx monitors the resulting position and records its complete lifecycle.
11. Paper and demo results are evaluated independently.

Automation requirement

The intended DEMO workflow is fully automated.

The user should not have to approve every individual qualifying trade.

Initial account configuration, execution enablement and risk-limit configuration must be completed before automation starts.

Once enabled, every qualifying confirmed setup should be processed automatically without repeated manual approval.

Early alerts must never trigger automatic orders.

Duplicate prevention

The execution system must prevent the same confirmed setup from opening duplicate positions because of:

- Repeated API requests.
- Repeated Worker polling.
- Network retries.
- EA reconnections.
- Repeated signal generation.
- Delayed broker responses.

Every executable setup must have a unique and traceable identifier.

The execution system must reconcile its internal execution records against actual MT5 positions and orders.

---

9. Phase 2 — Technical Analysis Modules

The following ten technical-analysis modules are required.

1. Trend and Market Structure.
2. Break of Structure (BOS) and Change of Character (CHoCH).
3. Support and Resistance.
4. Volatility Analysis.
5. Trading Sessions.
6. Candlestick Analysis.
7. Smart Money Concepts (SMC).
8. Inner Circle Trader (ICT) Concepts.
9. Trendline Strategy.
10. Candle Range Theory (CRT).

Implementation requirements

Each module must:

- Have a clearly defined responsibility.
- Use validated market data.
- Support multi-timeframe analysis where appropriate.
- Produce structured evidence.
- Report when evidence is insufficient.
- Avoid unsupported directional conclusions.
- Be independently testable.
- Integrate with the main analysis engine through a consistent interface.

No module should force a BUY or SELL decision.

The combined analysis engine must evaluate confluence before confirming a setup.

---

10. Automated Trade Validation

A potential setup must pass a structured validation process before becoming executable.

Required checks include:

- Market-data freshness.
- Historical candle integrity.
- Trend context.
- Market structure.
- Relevant liquidity and price-action evidence.
- Support and resistance context.
- Volatility conditions.
- Trading-session conditions.
- Entry confirmation.
- Stop-loss validity.
- Take-profit validity.
- Risk/reward assessment.
- Spread and execution conditions.
- Account risk limits.

A setup that fails required checks must not be executed.

When evidence is incomplete or contradictory, the system must return WAIT or REJECT rather than forcing a trade.

The system must distinguish:

- Early setup.
- Developing setup.
- Confirmed setup.
- Rejected setup.
- Expired setup.

Only a qualifying confirmed setup can automatically open a paper trade or enter the DEMO execution workflow.

---

11. Automated DEMO Execution Engine

Planned component

A dedicated MT5 execution Expert Advisor must be developed.

This EA will be separate from "TensoFxBridge.mq5".

Responsibilities

- Receive authenticated execution instructions.
- Validate each instruction.
- Confirm the connected account is the authorised TemplerFX DEMO account.
- Check symbol availability and trading conditions.
- Calculate or validate permitted position volume.
- Submit demo orders.
- Apply mandatory stop-loss and take-profit.
- Report order submission results.
- Track open positions.
- Report modifications and closures.
- Reconcile broker-side positions with TensoFx records.
- Report execution failures and rejection reasons.

Execution safeguards

The following safeguards are mandatory:

1. Maximum permitted lot size.
2. Mandatory stop-loss.
3. Maximum open positions.
4. Maximum daily loss.
5. Maximum trades per day.
6. Duplicate-order prevention.
7. Maximum permitted spread.
8. Slippage and execution-deviation controls.
9. Account identity verification.
10. Global emergency stop.
11. Connection-loss protection.
12. Stale-data execution lock.
13. Complete execution logging.

No order may be submitted if required risk information is missing.

The execution system must fail safely when:

- Market data becomes stale.
- The Worker cannot authenticate an instruction.
- The account cannot be verified.
- Risk limits are exceeded.
- A stop-loss cannot be applied.
- Duplicate execution is detected.
- The EA loses its connection.
- Broker execution conditions are invalid.

The system must not silently retry an uncertain order without first reconciling whether the broker already accepted it.

Account restrictions

The first automated execution integration is exclusively for the user's TemplerFX DEMO account.

The execution EA must verify the account identity and reject live-account connections.

No live-account execution is authorised by this project status.

The market-data bridge remains read-only.

The market-data bridge must not submit trading orders. Algo Trading settings must be managed carefully and must never be treated as permission for this bridge to execute trades. Automated DEMO execution will use a separately controlled MT5 execution environment after its safeguards have been implemented and tested.

---

12. Paper-Trading System

Internal paper trading remains a permanent part of TensoFx.

It must operate independently of the broker execution system.

Requirements

- Automatically open simulated trades for qualifying confirmed setups.
- Record entry, stop-loss and take-profit.
- Track price movement and trade status.
- Apply the configured trade-management rules.
- Record exit conditions.
- Calculate profit or loss.
- Calculate results in R.
- Record applicable simulated trading costs.
- Track drawdown and strategy performance.
- Preserve a complete trade history.

Required trade record

Each paper trade must include:

- Unique trade identifier.
- Currency pair.
- Timeframe.
- Strategy and setup type.
- Confirmation evidence.
- Entry price.
- Stop-loss.
- Take-profit.
- Risk/reward ratio.
- Position size or simulated risk.
- Opening timestamp.
- Closing timestamp.
- Opening reason.
- Closing reason.
- Final result in R.
- Account-currency result.
- Applicable trading costs.
- Drawdown information.

Paper trades and broker demo trades must never be confused or combined into one performance record.

---

13. Performance Evaluation

TensoFx must measure performance using evidence rather than assumptions.

Required metrics include:

- Total trades.
- Winning trades.
- Losing trades.
- Win rate.
- Average reward-to-risk.
- Profit factor.
- Expectancy.
- Maximum drawdown.
- Consecutive losses.
- Average holding time.
- Results by currency pair.
- Results by timeframe.
- Results by strategy.
- Results by trading session.
- Spread and slippage.
- Order rejection rate.
- Execution failure rate.

Performance should be evaluated separately for:

1. Historical testing.
2. Forward paper trading.
3. Automated DEMO execution.

A profitable historical or paper result must not automatically be treated as evidence of successful broker execution.

No arbitrary win-rate or trade-count threshold should be assumed. Readiness criteria must be defined using adequate evidence and documented testing.

---

14. Security and Operational Rules

- Never expose API keys or credentials in source code.
- Never commit secrets to GitHub.
- Use authenticated and authorised communication between TensoFx and MT5.
- Protect the execution endpoint against unauthorised requests.
- Validate all incoming execution instructions.
- Preserve account identity restrictions.
- Record important execution events.
- Avoid duplicate orders.
- Use safe failure behaviour.
- Preserve working infrastructure.
- Avoid unnecessary paid services and operational credits.
- Never claim successful deployment without verification.

The execution system must never accept an instruction simply because it appears in a database or API response. It must validate its authenticity, uniqueness, account target and risk parameters.

---

15. Current Verified Checkpoint — 14 December 2026

Completed and verified

- Market Context Engine v1.0.0 implemented.
- MT5 Bridge v2.11 compiled successfully with zero errors and warnings.
- Four configured currency pairs tested.
- Five configured timeframes tested.
- Live MT5 market snapshots received by Cloudflare.
- Twenty candle groups observed in a successful upload.
- Initial candle-history loading improved.
- Forming candle updates observed.
- Historical candle API values updated.
- Live tick and candle timestamp alignment inspected.
- Mobile candlestick chart rendering verified.
- Live candlestick progression verified by the user.
- Dashboard changed to FRESH HISTORY.
- User confirmed chart behaviour was consistent with the MT5 desktop chart.
- Current bridge logs consistently reported broker UTC offset +3 hours.
- Market Watch and PC clock comparison showed a one-hour difference, consistent with broker UTC+3 and Malawi UTC+2.
- Current Worker candle-storage behaviour inspected.
- H4/D1 duplicate and timestamp-spacing investigations performed.

In progress

- Identify the exact cause of H4/D1 timestamp inconsistencies.
- Trace a source MT5 candle through bridge transmission and D1 storage.
- Determine whether multiple ingestion passes or timestamp conventions are involved.
- Verify historical timestamp conversion.
- Establish a safe correction strategy only after the cause is confirmed.

Not yet fully verified

- Complete historical database persistence across all twenty groups.
- Full candle continuity and OHLC integrity.
- Independent Analyst input freshness.
- Complete strategy-module validation.
- Automatic internal paper-trading lifecycle.
- Dedicated MT5 DEMO execution EA.
- Automated demo order placement and management.
- Broker execution reconciliation.
- Performance comparison between paper and demo trading.

The live chart milestone is complete, but the entire automated trading system is not yet complete.

The H4/D1 timestamp-integrity issue is still open and must be resolved before relying on those historical candles for higher-timeframe analysis.

---

16. Immediate Development Roadmap

Development must proceed in the following order.

Stage 1 — Data integrity

1. Resolve H4/D1 timestamp inconsistency.
2. Verify historical candle persistence across all twenty groups.
3. Verify the number of stored records.
4. Check missing candles, duplicate records and timestamp ordering.
5. Validate OHLC values.
6. Verify current-candle and completed-candle handling.
7. Confirm the Analyst receives fresh, validated data.

Current position: Step 1 is under investigation. Do not advance to higher-timeframe strategy implementation using unvalidated data.

Stage 2 — Technical analysis

1. Validate the Market Context Engine.
2. Implement and test the ten Phase 2 modules.
3. Integrate structured analysis outputs.
4. Implement confluence and setup confirmation rules.
5. Implement explicit WAIT and REJECT handling.
6. Validate multi-timeframe analysis.

Stage 3 — Automatic internal paper trading

1. Implement confirmed-setup detection.
2. Automatically create qualifying paper trades.
3. Track complete trade lifecycles.
4. Record performance metrics.
5. Test duplicate prevention.
6. Validate simulated risk management.

Stage 4 — Automated TemplerFX DEMO integration

1. Design the separate MT5 execution EA.
2. Define secure Worker-to-EA communication.
3. Implement demo-account identity verification.
4. Implement risk and execution safeguards.
5. Implement idempotent order submission.
6. Implement order and position reconciliation.
7. Test order placement and rejection handling.
8. Test stop-loss and take-profit management.
9. Test connection-loss and emergency-stop behaviour.

Stage 5 — Dual-system forward testing

1. Run automatic paper trading.
2. Run automated DEMO execution.
3. Compare corresponding setup records.
4. Compare simulated and actual execution prices.
5. Measure spread, slippage and execution delays.
6. Compare paper and demo performance.
7. Investigate discrepancies.
8. Document readiness before considering any future live-account discussion.

---

17. Permanent Project Rules

1. Preserve existing working infrastructure.
2. GitHub remains the single source of truth.
3. Inspect current project files before changing them.
4. Keep market-data collection separate from order execution.
5. Never fabricate market data or trading evidence.
6. Never force BUY or SELL decisions.
7. Return WAIT when evidence is insufficient.
8. Only confirmed qualifying setups may trigger automated trades.
9. Early alerts remain informational.
10. Paper trades and DEMO trades must be recorded independently.
11. Automated broker execution is initially restricted to the verified TemplerFX DEMO account.
12. Never allow the execution EA to operate on a live account.
13. Enforce mandatory risk controls.
14. Preserve an emergency stop.
15. Never claim profitability without adequate historical, forward and execution testing.
16. Never remove safety controls merely to make the system appear functional.
17. Never repair historical timestamps using assumptions.
18. Preserve original market data until a verified repair procedure exists.
19. Validate the complete market-data pipeline before relying on higher-timeframe analysis.

---

18. Long-Term Objective

Build TensoFx into a reliable, disciplined and evidence-driven Forex Trading Intelligence Assistant.

The intended system will combine:

- Reliable live market data.
- Historical market analysis.
- Multi-timeframe technical analysis.
- SMC, ICT and CRT concepts.
- Automated setup validation.
- Automatic internal paper trading.
- Fully automated TemplerFX DEMO execution.
- Risk management.
- Performance measurement.
- Continuous system improvement.

The priority is not to generate as many trades as possible.

The priority is to identify valid opportunities, reject poor setups, manage risk and build a trading system whose decisions and performance can be independently evaluated.
