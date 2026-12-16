# TensoFx V3 — Development and Implementation Plan

**Project:** TensoFx V3  
**Repository:** tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** main  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Initial timeframes:** M5, M15, H1, H4 and D1  
**Backend:** Cloudflare Workers  
**Market-data source:** MT5  
**Development approach:** Incremental, modular and independently testable  
**Budget objective:** Zero-budget implementation wherever practical

---

## 1. Project Vision

TensoFx is a mobile-first Forex Trading Intelligence and Autonomous Trading System.

Its purpose is to:

- Receive and validate broker market data.
- Recognise market conditions.
- Evaluate independent trading methodologies.
- Identify and explain potential trading opportunities.
- Assess setup validity, entry readiness and risk.
- Display relevant chart evidence without unnecessary clutter.
- Simulate trades through a Paper execution adapter.
- Execute and manage trades on an MT5 DEMO account through a separate execution adapter.
- Eventually support LIVE trading only after a formal performance and safety evaluation.

The system must adapt to market conditions rather than force a predetermined strategy onto the market.

The initial release remains EURUSD-only.

Supported timeframes:

- M5
- M15
- H1
- H4
- D1

TensoFx must remain transparent, explainable and conservative whenever evidence or data quality is insufficient.

**WAIT is a valid and necessary decision.** The system must never manufacture a trade merely because it is expected to produce a signal.

## 2. Core Architectural Decisions

The following decisions are approved and must guide future development.

### 2.1 Hybrid intelligent trading system

TensoFx will use a hybrid architecture:

- Deterministic software rules govern strategy qualification, entry conditions, position sizing, risk restrictions and execution safeguards.
- AI-assisted interpretation may help explain market conditions and analytical evidence.
- AI must never bypass mandatory deterministic restrictions.
- Every trade decision must be traceable to market data, strategy evidence, risk checks and execution records.

The long-term objective is fully autonomous trading within approved account and risk limits.

Autonomy means the system can scan, evaluate, open eligible trades, manage open positions and record outcomes without requiring the user to approve every individual trade.

It does not mean uncontrolled trading.

### 2.2 One shared intelligence and risk engine

Paper and DEMO must not become two separate trading brains.

They must use the same:

- Market-data validation.
- Market Context Engine.
- Independent strategy modules.
- Setup qualification.
- Central opportunity evaluator.
- Entry-readiness rules.
- Position-sizing logic.
- Risk policy.
- Trade-decision records.

Only the execution and account-management adapters differ.

### 2.3 Two execution adapters

**Paper adapter**

- Simulates trade execution.
- Uses a virtual balance.
- Maintains independent virtual positions.
- Simulates stop-loss and take-profit outcomes.
- Records simulated execution and performance.
- Provides a lightweight diagnostic and testing environment.

**MT5 DEMO adapter**

- Sends actual orders to the broker's DEMO account through a separate MQL5 Expert Advisor.
- Receives execution confirmations and broker responses.
- Handles rejected, partially filled or failed orders.
- Monitors real broker positions and protective orders.
- Records spread, slippage and execution outcomes.
- Applies the same shared risk policy as Paper.

The adapters must not share balances, positions, order histories or account-specific risk counters.

### 2.4 Future LIVE transition

LIVE execution is not part of the current development scope.

It may only be considered after sustained evaluation of:

- Analytical accuracy.
- Paper performance.
- DEMO execution reliability.
- Drawdown and risk behaviour.
- Spread and slippage.
- Duplicate-order prevention.
- Recovery after connection failures.
- Emergency shutdown.
- Performance across different market conditions.

LIVE must have its own explicit configuration, safeguards and activation gate. It must never be enabled merely by changing the account label from DEMO to LIVE.

### 2.5 Single chart-display policy

The chart uses one **Intelligent Setup-Focused Display**.

There must not be a separate Advanced Analysis Mode or a user-facing selector between two chart-display modes.

TensoFx may retain extensive analytical evidence internally, but the chart should display only relevant information according to setup relevance, evidence importance and lifecycle.

## 3. Infrastructure and Development Environment

### 3.1 Repository and hosting

- GitHub repository: `tensonnthambo35-stack/TensoFx-V3`
- Primary branch: `main`
- Cloudflare Worker: `tensofx-v4`
- Worker URL: `https://tensofx-v4.tensonnthambo35.workers.dev`
- Frontend: repository `assets/` directory
- Broker: TemplerFX

GitHub `main` is the source of truth.

Netlify operational credits are exhausted. Development must not depend on Netlify Agent Runner or paid deployment credits.

Prefer GitHub and Cloudflare free-tier capabilities wherever practical.

### 3.2 Existing Cloudflare bindings

| Binding | Responsibility |
|---|---|
| `DB` | Authentication, users, accounts and paper-trading records |
| `MARKET_DB` | Market candles and latest prices |
| `MARKET_DATA` | Market-data storage and cache responsibilities |

Existing databases, authentication records and user information must be preserved.

Never reset, delete or recreate existing databases as a shortcut.

### 3.3 Market-data endpoints

- `POST /api/market-data` — authenticated live market-data upload.
- `POST /api/history-candles` — authenticated historical candle upload.
- `GET /api/candles?symbol=EURUSD&timeframe=M5&limit=2000` — read-only candle retrieval.

Historical candle uploads must not update the latest live bid/ask snapshot.

Preserve the existing authentication and live-update protections.

Never expose API keys in chat, frontend code or public repository commits.

### 3.4 Development rules

- Fetch the latest complete file from GitHub `main` before preparing a replacement.
- Work on one file at a time.
- Use complete-file replacements, not patches.
- Preserve existing interfaces and integrations.
- Do not restructure directories without a technical requirement.
- Do not claim a feature is complete without verification.
- Distinguish source verification from runtime testing.
- Preserve existing databases and user records.
- Keep the initial instrument EURUSD until the workflow is sufficiently validated.

## 4. Current Project Progress

This section distinguishes source-verified work, user-reported runtime results and outstanding tasks.

### 4.1 Infrastructure and market data

Established components include:

- Cloudflare Worker backend.
- Separate authentication and market-data storage.
- Live market-data upload endpoint.
- Historical candle upload endpoint.
- Read-only candle retrieval endpoint.
- MT5 Bridge v3.10.

### 4.2 MT5 Bridge v3.10

**File:** `mt5/TensoFxBridge.mq5`

The current bridge is a read-only market-data component.

The user reported successful:

- MT5 connection.
- Historical candle backfill.
- Live market-data transmission.
- Cloudflare Worker data receipt.
- EURUSD candle rendering.
- Timeframe switching.
- Chart zoom.

These are user-reported runtime results and have not been independently reproduced by the assistant.

The bridge must remain read-only. Order execution belongs to a separate future EA.

### 4.3 Historical backfill targets

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| **Total** | **7,500** |

Targets depend on history available from the broker's MT5 terminal.

A full audit of timestamp continuity, OHLC integrity, duplicates and missing intervals remains outstanding.

### 4.4 Chart and connection status

The chart-engine initialization issue was corrected. The user subsequently reported that:

- The chart loads.
- M5, M15, H1, H4 and D1 switch correctly.
- Chart zoom works.
- Chart markings render while connected.

The connection indicator supports:

- CHECKING.
- LIVE.
- STALE.
- MARKET CLOSED.
- DISCONNECTED.

The user tested and confirmed that the STALE connection behaviour works.

Do not list implementation of the STALE state as a pending task. Broader freshness and event-path verification remains necessary.

### 4.5 Analytical foundation

The repository contains:

- Analysis Engine.
- Market Context Engine.
- SMC strategy module.
- Analysis Controller.
- Chart Engine.
- Chart Annotation Display Controller.
- Initial Paper Trading Engine.

The SMC module has received explicit setup and evidence-association improvements through version 1.2.2.

Source-level improvements do not prove that all SMC detection and qualification rules are analytically correct. Historical-candle validation remains necessary.

### 4.6 Annotation retention

The chart annotation controller includes historical snapshot-retention logic.

The user previously observed that candles remained visible offline while chart annotations disappeared.

Version 1.3.1 addresses an identified source-level issue involving empty analysis results replacing retained annotations during closed-market conditions.

The complete offline annotation-retention behaviour still requires runtime testing.

Retained historical annotations must never be presented as fresh entry confirmation.

## 5. Overall Analysis Architecture

TensoFx uses independent analytical modules coordinated by a central evaluator.

The intended sequence is:

1. Validate market data and freshness.
2. Recognise market conditions.
3. Execute applicable independent strategy modules.
4. Assess each strategy's availability and lifecycle.
5. Validate strategy-specific setups.
6. Identify the primary methodology for each setup.
7. Assess supporting and contradictory evidence.
8. Detect overlapping evidence and conflicts.
9. Evaluate entry readiness.
10. Apply the shared risk policy.
11. Produce a final decision.
12. Pass eligible opportunities to the selected execution adapter.

### 5.1 Component responsibilities

**Market Data Layer**

Receives broker data, validates timestamps and OHLC values, and exposes current and historical candles.

**Market Context Engine**

Provides trend, structure, volatility, swing and other market-environment information.

**Independent Strategy Engines**

Apply their own methodology to detect and qualify opportunities.

**Adaptive Recognition Layer**

Identifies which methodologies are applicable, forming, qualified or unavailable.

**Central Opportunity Evaluator**

Combines structured strategy outputs, evaluates evidence, identifies conflicts and determines entry readiness.

**Risk Evaluator**

Applies mandatory account-specific and trade-specific risk restrictions.

**Chart Annotation System**

Displays relevant analytical evidence. It does not independently generate trade decisions.

**Shared Trade Decision Layer**

Produces a traceable decision that can be consumed by Paper or DEMO.

**Paper Execution Adapter**

Simulates eligible trades and manages virtual positions.

**MT5 DEMO Execution Adapter**

Communicates with the broker through a separate execution EA and reconciles actual DEMO orders and positions.

No component should take over another component's responsibility.

## 6. Adaptive Strategy Recognition

TensoFx must identify which trading methodologies are applicable under current market conditions.

The user should not have to select a primary strategy before every analysis.

A strategy may be:

- UNAVAILABLE.
- FORMING.
- QUALIFIED.
- INVALIDATED.
- EXPIRED.

Market recognition may consider:

- Trending or ranging conditions.
- Market structure.
- Volatility.
- Liquidity behaviour.
- Price displacement.
- Retracements.
- Higher-timeframe context.
- Trading sessions.
- Economic-event context.

Market context helps determine applicability. It must not independently force BUY or SELL.

### 6.1 Independent strategy modules

Planned methodologies:

1. Smart Money Concepts (SMC).
2. Inner Circle Trader (ICT).
3. Candle Range Theory (CRT).
4. Trendline strategy.
5. Candlestick strategy.
6. Volume and volatility analysis.
7. Session and news analysis.

Each strategy must have its own detection, qualification, entry, invalidation, expiry and evidence rules.

A strategy must be able to qualify its own opportunity without requiring other strategies to agree, unless its own methodology explicitly requires additional conditions.

## 7. Strategy Output Contract

All strategy modules must communicate through a compatible structured output.

Existing properties must remain compatible:

- `evidence`
- `levels`
- `invalidation`
- `notes`
- `bias`
- `market_context`

Optional properties may include:

- `setups`
- `annotations`

### 7.1 Setup requirements

A setup record should identify:

- Unique setup ID.
- Strategy ID.
- Symbol.
- Direction.
- Timeframe.
- Lifecycle status.
- Required conditions.
- Passed conditions.
- Failed conditions.
- Unknown conditions.
- Entry readiness.
- Invalidation conditions.
- Evidence references.
- Supporting concepts.

Missing information must remain unknown. It must not be assumed to have passed.

### 7.2 Context-only modules

Context modules may provide trend, volatility, structure, session and higher-timeframe information without returning setup records.

The central evaluator must accept context-only modules.

### 7.3 Compatibility

The system must:

- Preserve existing callers and interfaces.
- Accept optional setup and annotation collections.
- Validate returned data.
- Avoid requiring every module to implement every property.
- Preserve evidence and metadata across analysis and display layers.

## 8. Primary Strategy and Supporting Evidence

The primary strategy establishes the validity of its own opportunity.

Other strategies may provide supporting or contradictory evidence.

Examples include:

- Candlestick rejection supporting an SMC entry.
- Trendline confluence supporting an ICT setup.
- CRT range behaviour supporting a directional setup.
- Higher-timeframe structure supporting a lower-timeframe opportunity.

Supporting evidence is not automatically mandatory for primary setup validity.

### 8.1 Evidence independence

The same underlying market event must not be counted repeatedly as independent confirmation.

The evaluator must distinguish:

- Independent confirmation.
- Shared or overlapping evidence.
- Contextual agreement.
- Contradictory evidence.

Ordinary disagreement must not automatically invalidate a primary setup.

Critical invalidation and mandatory risk restrictions remain binding.

### 8.2 Multiple opportunities

Several strategies may qualify simultaneously.

TensoFx must preserve independently qualified opportunities rather than selecting a winner through simple majority voting.

When opposing qualified opportunities cannot be safely resolved, the final decision must be WAIT.
## 9. Signal Classification and Final Evaluation

TensoFx must distinguish setup validity, supporting strength, entry readiness and execution eligibility.

### Potential BUY / SELL

A primary strategy has independently qualified an opportunity.

This does not mean an executable entry is available.

### Strong Potential BUY / SELL

A qualified setup has meaningful additional confirmation from relevant and sufficiently independent evidence.

Strength may consider:

- Evidence quality.
- Evidence relevance.
- Evidence independence.
- Timeframe alignment.
- Market context.
- Contradictory evidence.
- Data freshness.

### Confirmed BUY / SELL

The primary strategy's required entry trigger has occurred, the setup remains valid and all mandatory risk and execution checks have passed.

Confirmation does not guarantee profit.

### WAIT

WAIT is required when:

- No strategy has qualified.
- A setup is still forming.
- Required entry conditions have not occurred.
- Market data is stale, incomplete or unreliable.
- A setup has expired or been invalidated.
- Risk restrictions prevent execution.
- Conflicting opportunities cannot be safely resolved.

### 9.1 Separate evaluation properties

The evaluator must never treat these as interchangeable:

1. Setup validity.
2. Supporting strength.
3. Entry readiness.
4. Execution eligibility.

A valid setup may still be waiting for an entry trigger. A confirmed analytical entry may still be blocked by account risk restrictions.

## 10. Confidence and Evidence Assessment

Confidence must be based on evidence quality, not simply the number of strategies agreeing.

The evaluator should consider:

- Primary strategy completeness.
- Quality of the primary setup.
- Relevance of supporting evidence.
- Independence of confirmations.
- Timeframe alignment.
- Market context.
- Contradictory evidence.
- Data freshness.
- Setup lifecycle.
- Entry readiness.

Confidence must not override mandatory strategy conditions.

A high confidence score cannot rescue an invalidated setup.

Confidence thresholds must be validated against historical data before being used for live-facing classifications.

TensoFx must explain its assessment rather than produce arbitrary confidence percentages.

## 11. Chart Annotation Architecture

The authoritative annotation specification is:

`docs/CHART_ANNOTATION_CONTRACT.md`

All annotation implementation must follow that document.

### 11.1 Detection and display separation

The system must distinguish:

1. Concept detection.
2. Evidence storage.
3. Setup qualification.
4. Annotation importance assessment.
5. Chart visibility.

A display filter must never delete or weaken analytical detection.

Hidden but valid evidence must remain available internally.

### 11.2 Supported geometry

- LINE.
- ZONE.
- MARKER.
- RANGE.
- TRENDLINE.

### 11.3 Lifecycle

- DETECTED.
- CANDIDATE.
- QUALIFIED.
- PARTIALLY_MITIGATED.
- MIDPOINT_REACHED.
- FULLY_MITIGATED.
- INVALIDATED.
- EXPIRED.

The responsible strategy determines the lifecycle of its concepts.

### 11.4 Importance

**CRITICAL**

- Active setup invalidation.
- Confirmed analytical entry triggers.
- Major structural breaks directly relevant to an active setup.
- Important risk-related levels.

**HIGH**

- Qualified FVGs relevant to active setups.
- Relevant Order Blocks.
- Significant liquidity.
- Important supporting structure.

**MEDIUM**

- Supporting BOS or CHoCH.
- Relevant swings.
- Useful confluence evidence.
- Valid concepts without setup association.

**LOW**

- Minor swings.
- Unqualified FVGs.
- Ordinary observations.
- Historical concepts with limited relevance.

Importance must be based on validity, relevance, lifecycle, setup association and evidence quality.

### 11.5 Intelligent Setup-Focused Display

This is the only user-facing chart-display mode.

It prioritises:

- Qualified or active setup zones.
- Relevant entry areas.
- Primary evidence.
- Essential supporting structure.
- Important invalidation levels.
- Validated entry, stop-loss and take-profit levels when available.

It hides by default:

- Unqualified concepts unrelated to active setups.
- Repetitive low-importance observations.
- Minor swings with no relevant setup association.
- Historical concepts that no longer matter to current opportunities.

When no qualified setup exists, the chart should remain clean.

The absence of a chart annotation must not mean that the underlying concept was never detected. Internal evidence retention and visual display are separate responsibilities.

### 11.6 Annotation interaction

Selecting an annotation should expose relevant details:

- Concept and strategy.
- Symbol and timeframe.
- Direction.
- Lifecycle.
- Price or coordinates.
- Reason and evidence.
- Setup association.
- Invalidation or mitigation information.
- Freshness and source timestamp where applicable.

### 11.7 Offline and stale-data behaviour

The system must:

- Retain valid historical candles.
- Retain valid historical annotations where safe.
- Preserve original timestamps.
- Clearly identify stale information.
- Prevent stale analysis from being presented as fresh.
- Prevent fresh entry confirmation using stale data.
- Prevent stale annotations from independently creating Paper or DEMO trades.

Historical information must not be erased unnecessarily when MT5 disconnects.

### 11.8 Trade association

A qualified setup may reference its supporting annotations.

A confirmed analytical entry may display an entry marker.

A trade may reference its setup and annotations only after the selected execution adapter confirms that the position was successfully opened.

A detected concept must never independently create a trade.

## 12. Independent Strategy Development

Each methodology must remain independently testable.

### 12.1 Market Context Engine

Responsibilities:

- Trend context.
- Market structure.
- Volatility.
- Confirmed swing levels.
- Basic liquidity context.
- Dealing-range information.
- Higher-timeframe context where available.

This is a context module, not an independent final signal generator.

### 12.2 Smart Money Concepts (SMC)

Responsibilities include:

- Market structure.
- BOS and CHoCH.
- Internal and external liquidity.
- Equal highs and equal lows.
- Liquidity sweeps.
- Strong and weak highs/lows.
- Fair Value Gaps.
- Order Blocks.
- Supply and demand.
- Inducement.
- Breaker blocks.
- Multi-timeframe structure.
- Confirmation-entry sequence.

The existing SMC module has received source-level improvements to explicit setup and evidence association.

Historical-candle validation and methodology refinement remain necessary.

Do not claim direct observation of institutional orders. SMC findings are analytical interpretations of broker price data.

### 12.3 Inner Circle Trader (ICT)

ICT must remain a distinct methodology.

Its implementation should follow the supplied ICT reference material and an agreed specification.

Potential areas include:

- ICT market structure.
- Liquidity.
- Displacement.
- Fair Value Gaps.
- Order Blocks.
- Premium and discount.
- Time and price relationships.
- ICT entry models.

Shared terminology does not mean ICT and SMC must use identical qualification rules.

### 12.4 Candle Range Theory (CRT)

CRT requires a separate specification before implementation.

It must define:

- Reference candle or range.
- Range boundaries.
- Relevant timeframe.
- Range development.
- Liquidity interaction.
- Confirmation requirements.
- Entry conditions.
- Invalidation.
- Expiry.

An ICT three-bar swing must not automatically be treated as CRT.

### 12.5 Trendline strategy

Responsibilities:

- Valid trendline identification.
- Swing-point selection.
- Trendline validation.
- Break detection.
- Retest detection.
- Rejection evidence.
- Invalidation.

### 12.6 Candlestick strategy

Responsibilities:

- Contextual candle-pattern detection.
- Rejection candles.
- Engulfing patterns.
- Relevant reversal and continuation formations.
- Candle confirmation.
- Location and market-context validation.

Candlestick patterns must not independently force trades without their required contextual conditions.

### 12.7 Volume and volatility

Responsibilities:

- ATR-based volatility.
- MT5 tick-volume activity.
- Relative activity changes.
- Expansion and contraction.
- Volatility context.

Forex tick volume represents broker-feed price-update activity. It is not total global Forex traded volume.

### 12.8 Session and news

Responsibilities:

- Trading-session context.
- Relevant economic events.
- Currency impact.
- High-impact event warnings.
- Expected event impact.
- Actual market reaction when verified.
- Event-related risk restrictions.

News must not independently force BUY or SELL.

## 13. SMC Audit and Methodology Validation

The existing SMC module must be audited before adding duplicate logic or a second SMC engine.

Validation areas include:

### 13.1 Structure classification

- Chronological swing-sequence analysis.
- Relationship and order of confirmed highs and lows.
- Internal versus external structure.
- Appropriate timeframe context.

### 13.2 CHoCH context

A lower-timeframe structure break must not automatically reverse higher-timeframe direction.

CHoCH analysis must consider relevant structural context.

### 13.3 Order Block qualification

Qualification should consider:

- Relevant structure.
- Liquidity context.
- Displacement.
- Supply or demand context.
- Mitigation.
- Invalidation.

### 13.4 FVG mitigation

The FVG lifecycle must distinguish:

- UNTOUCHED.
- PARTIALLY_MITIGATED.
- MIDPOINT_REACHED.
- FULLY_FILLED.

The first touch of a gap boundary must not automatically mark the entire gap as mitigated.

### 13.5 Liquidity recognition

Develop and validate:

- Internal liquidity.
- External liquidity.
- EQH and EQL.
- Trendline liquidity.
- Prior daily and weekly levels.
- Relevant higher-timeframe liquidity.

### 13.6 Additional concepts

Evaluate:

- Strong and weak highs/lows.
- Supply and demand.
- Inducement.
- Breaker blocks.
- Multi-timeframe structure.
- Confirmation-entry sequences.
- Invalidation rules.

### 13.7 Validation rules

- Test against historical candles.
- Do not use future candles to validate historical events.
- Preserve source timestamps.
- Do not claim direct access to institutional orders.
- Do not change detection thresholds without evidence and testing.

## 14. Risk Management and Shared Risk Policy

Risk evaluation is separate from strategy recognition.

A strategy may qualify a setup while the risk evaluator still returns WAIT.

The shared risk policy must apply to both Paper and DEMO.

Each adapter must maintain independent account-specific counters and records.

### 14.1 Trade-level checks

The risk evaluator must assess:

- Entry price.
- Stop-loss.
- Take-profit.
- Risk-to-reward.
- Position size.
- Broker minimum lot size.
- Lot-step restrictions.
- Spread.
- Available balance.
- Daily loss restrictions.
- Existing exposure.
- Duplicate opportunities.
- Setup invalidation.
- Market-data reliability.

### 14.2 Consecutive-loss rule

- Three consecutive losing trades lock new entries for the rest of the trading day.
- A winning trade resets the consecutive-loss count.
- A break-even outcome interrupts the losing streak.
- The lockout applies independently to each Paper or DEMO account.

### 14.3 Daily loss rule

A separate daily monetary or percentage loss limit must lock new entries when reached.

Whichever limit is reached first applies.

### 14.4 Lockout behaviour

During a lockout:

- No new positions may be opened.
- The scanner may continue monitoring.
- Existing open positions must continue to be managed.
- Stop-loss and take-profit monitoring must remain active.
- The lockout reason must be recorded.
- The account's risk state must be visible and auditable.

Counters reset on the next trading day using the configured broker/account timezone.

There must be no martingale or recovery-based risk increases.

There must be no arbitrary maximum number of winning trades.

### 14.5 Risk policy enforcement

Risk restrictions must not be bypassed by:

- AI interpretation.
- Strategy agreement.
- High confidence scores.
- User absence.
- Repeated analysis events.
- Reconnection or application restart.

A confirmed analytical entry is not automatically permission to place an order.

## 15. Paper Execution Adapter

The Paper adapter is the first execution adapter to be completed.

Its purpose is to provide a lightweight test harness for the shared intelligence, risk policy and trade lifecycle.

### 15.1 Responsibilities

- Simulated order opening.
- Virtual balance management.
- Virtual position tracking.
- Stop-loss monitoring.
- Take-profit monitoring.
- Simulated closure.
- Trade outcome recording.
- Journal persistence.
- Performance reporting.
- Duplicate-trade prevention.

### 15.2 Trade records

Every simulated trade should record:

- Unique trade ID.
- Account ID.
- Setup ID.
- Primary strategy.
- Direction.
- Supporting strategies.
- Supporting evidence.
- Entry price.
- Stop-loss.
- Take-profit.
- Position size.
- Risk amount.
- Opening time.
- Closing price.
- Closing time.
- Trade outcome.
- Market conditions.
- Relevant annotation references.
- Execution assumptions.
- Risk-policy state.

### 15.3 Paper account separation

Paper accounts must maintain their own:

- Virtual balance.
- Open positions.
- Closed trades.
- Daily loss.
- Consecutive-loss count.
- Lockout state.
- Performance history.

Paper records must never be mixed with MT5 DEMO or LIVE records.

### 15.4 Paper completion requirements

Paper is not complete merely because a risk calculator exists.

Completion requires verified trade opening, position lifecycle, risk enforcement, persistence, duplicate prevention and performance reporting.

## 16. MT5 DEMO Execution Adapter and Expert Advisor

The current MT5 Bridge v3.10 is read-only.

A separate MQL5 Expert Advisor must be developed for order execution.

The execution EA must not replace or silently change the responsibilities of the existing market-data bridge.

### 16.1 Execution EA responsibilities

- Verify that the connected account is a DEMO account.
- Receive an approved trade instruction from TensoFx.
- Validate the instruction and its unique identifier.
- Check symbol and broker trading conditions.
- Validate position size and volume steps.
- Validate stop-loss and take-profit.
- Apply spread and slippage restrictions.
- Prevent duplicate orders.
- Submit the order.
- Inspect the broker's execution result.
- Reconcile order, deal and position records.
- Report execution status to TensoFx.
- Manage approved protective-order changes.
- Support emergency disable functionality.

### 16.2 Execution confirmation

A successful request submission must not automatically be treated as a successful trade.

The EA must inspect broker responses and reconcile the resulting order, deal and position state.

Failed, rejected, partially filled or uncertain execution must be recorded accurately.

### 16.3 Connection and recovery

The execution system must handle:

- MT5 disconnection.
- Cloudflare or network interruption.
- Reconnection.
- Delayed instructions.
- Duplicate instructions.
- Existing open positions after restart.
- Uncertain execution results.

The system must not blindly resend an order when its previous execution state is unknown.

### 16.4 EA cost and hosting

MQL5 and MetaEditor are available without a required monthly programming subscription. TensoFx will develop and own its execution EA.

Running MT5 and the EA on the user's PC does not require paid VPS hosting.

A VPS is optional and may be considered later if continuous operation while the PC is off becomes necessary.

Any optional hosting cost must be reviewed before adoption. The initial implementation should prioritise zero additional subscription costs.

### 16.5 DEMO completion requirements

DEMO is not complete merely because the EA compiles or submits an order.

Completion requires verified account checks, execution confirmations, position reconciliation, protective-order management, risk enforcement, duplicate prevention, recovery and emergency shutdown.

## 17. Future LIVE Execution Gate

LIVE trading is outside the current release.

Before considering LIVE, TensoFx must demonstrate sustained and documented performance through:

1. Historical testing.
2. Out-of-sample testing.
3. Paper forward testing.
4. DEMO forward testing.
5. Execution and recovery testing.
6. Risk-limit verification.
7. Performance review across different market conditions.

A LIVE adapter must have:

- Explicit user authorisation.
- Separate configuration.
- Strict account and symbol verification.
- Conservative initial risk limits.
- Independent daily loss restrictions.
- Emergency disable functionality.
- Complete execution and audit records.

Paper and DEMO must remain available as separate environments. LIVE must not overwrite their records or account state.
## 18. Market Data and MT5 Data Bridge

### 18.1 Existing endpoints

The existing market-data architecture uses:

- `POST /api/market-data` for authenticated live market-data uploads.
- `POST /api/history-candles` for historical candle uploads.
- `GET /api/candles` for read-only candle retrieval.

Historical uploads must not update the latest live-price snapshot.

### 18.2 Historical data validation

Validate:

- Timestamps.
- OHLC consistency.
- Candle ordering.
- Duplicate records.
- Expected timeframe intervals.
- Missing intervals.
- Historical data freshness.
- Backfill continuity.

Candle count alone is not proof of complete historical data.

### 18.3 Live-data validation

Live data must be checked for:

- Valid bid and ask.
- Valid timestamps.
- Receipt time.
- Tick freshness.
- Connection state.
- Symbol and timeframe consistency.

The system must distinguish a recent heartbeat from a fresh market tick.

A recent heartbeat with old ticks during an open market must not be treated as LIVE market data.

### 18.4 Offline recovery

Test:

- MT5 disconnection.
- STALE status.
- Historical candle retention.
- Historical annotation retention.
- Reconnection.
- Live-data recovery.
- Analysis refresh.
- Protection against fresh signals from stale data.

Historical uploads must not update the latest live-price snapshot.

## 19. News and Fundamental Analysis

The news module should retrieve reliable economic-calendar and news information.

It should:

- Identify affected currencies.
- Identify high-impact events.
- Provide event timing.
- Distinguish previous, forecast and actual values when available.
- Explain expected impact only where evidence supports it.
- Distinguish expected impact from actual market reaction.
- Apply suitable event-related risk restrictions.

The system must not fabricate events, forecasts, results or market reactions.

News must not independently force BUY or SELL.

## 20. Automation and Technology Responsibilities

TensoFx will use technologies according to their strengths.

### 20.1 JavaScript

Primary responsibilities:

- Existing frontend.
- Cloudflare Worker backend.
- API communication.
- Market-data handling.
- Analysis coordination.
- Initial deterministic decision and risk logic.
- Paper execution services.
- Communication between system components.

### 20.2 MQL5

Primary responsibilities:

- Existing read-only MT5 market-data bridge.
- Future separate MT5 DEMO execution EA.
- Broker-side order submission.
- Execution-result inspection.
- Position and protective-order management.
- Broker-side emergency controls.

### 20.3 Python

Python is optional, not a mandatory runtime dependency for the initial architecture.

It may be considered later for:

- Historical research.
- Statistical analysis.
- Backtesting research.
- Strategy optimisation.
- Machine-learning experiments.
- Independent performance analysis.

Python must only be introduced when a specific measurable benefit justifies the additional complexity and operating requirements.

The initial execution system should not depend on a Python server running on the user's PC.

### 20.4 Operating environment

The user's current PC:

- Windows 10, 64-bit.
- Intel Core i5-2450M, 2.50 GHz.
- 4 GB RAM.
- Intel HD Graphics 3000.
- Traditional HDD.

The initial EA and supporting processes should remain lightweight.

Do not introduce unnecessary background services or resource-intensive workloads.

## 21. Foundational Trading Reference Library

The user supplied these reference documents:

1. `SMC_BY_MPHO.pdf`
2. `The ICT Bible V1 - By Ali Khan-1.pdf`
3. `Trendline strategy.pdf`
4. `the-candlestick-trading-bible-(KohanFx.com).pdf`

These documents form the foundation for their respective strategy modules.

When developing a methodology:

- Use the relevant supplied source as the primary reference.
- Preserve its terminology and stated rules.
- Do not silently replace source rules with general trading knowledge.
- Identify gaps where the source does not specify a rule.
- Agree on a specification before implementing unresolved rules.
- Keep SMC, ICT, CRT, Trendline and Candlestick methodologies distinct.

## 22. Development Roadmap and Priority Order

Development must follow actual project status. Completed work must not be repeated unnecessarily.

### Phase 1 — Existing integration verification

- Test offline annotation retention in the running application.
- Audit the analysis-controller and annotation-display event path.
- Verify disconnect, closed-market and reconnect behaviour.
- Verify that retained annotations remain distinguishable from fresh evidence.
- Verify freshness safeguards across analysis and trade eligibility.
- Record actual runtime outcomes.

### Phase 2 — Market-data integrity

- Audit historical EURUSD backfill.
- Verify all five timeframes.
- Validate timestamp continuity.
- Validate OHLC integrity.
- Check duplicate and missing candles.
- Confirm historical uploads do not update live bid/ask.
- Test reconnection and live-data recovery.

### Phase 3 — Analytical foundation validation

- Validate SMC against historical candles.
- Review structure classification.
- Review CHoCH context.
- Review Order Block qualification.
- Review FVG mitigation lifecycle.
- Review liquidity recognition.
- Validate setup-to-evidence relationships.
- Preserve existing interfaces.

### Phase 4 — Independent strategy development

Develop and test the methodologies independently:

1. ICT.
2. CRT specification and implementation.
3. Trendline.
4. Candlestick.
5. Volume and Volatility.
6. Session and News.

Each module must have its own documented detection, qualification, entry and invalidation rules.

### Phase 5 — Common setup and evidence integration

- Validate the common setup contract.
- Establish unique setup identities.
- Establish evidence identity and overlap handling.
- Preserve optional setup outputs.
- Preserve optional annotation outputs.
- Maintain context-only module compatibility.
- Validate primary and supporting evidence associations.

### Phase 6 — Central opportunity evaluator

- Recognise available and developing strategies.
- Identify independently qualified opportunities.
- Preserve multiple qualified opportunities.
- Identify primary methodologies.
- Assess supporting and contradictory evidence.
- Prevent double-counting.
- Handle opposing opportunities.
- Assess setup strength.
- Evaluate entry readiness.
- Produce explainable BUY, SELL or WAIT decisions.

The evaluator must be developed only when the independent strategy outputs are sufficiently reliable.

### Phase 7 — Shared risk and trade-decision layer

- Integrate mandatory entry validation.
- Validate setup invalidation and expiry.
- Integrate position sizing.
- Enforce broker volume restrictions.
- Apply spread and exposure restrictions.
- Implement consecutive-loss lockout.
- Implement daily loss limits.
- Apply account-specific risk counters.
- Preserve existing position management during lockouts.
- Prevent duplicate trade decisions.
- Verify WAIT conditions.

### Phase 8 — Paper execution adapter

- Connect eligible opportunities to Paper.
- Implement simulated trade opening.
- Implement virtual position lifecycle.
- Monitor stop-loss and take-profit.
- Implement trade closure.
- Persist trade history.
- Enforce shared risk rules.
- Prevent duplicate positions.
- Implement performance reports.
- Validate independent Paper account state.

### Phase 9 — Paper forward testing

- Run the shared intelligence and risk engine in Paper.
- Evaluate strategy performance.
- Measure drawdown.
- Measure expectancy.
- Review false positives and missed opportunities.
- Test lockouts and recovery.
- Verify journal accuracy.
- Review results across market conditions.

### Phase 10 — MT5 DEMO execution adapter

Only after the required analytical and Paper validation:

- Develop the separate MQL5 execution EA.
- Implement DEMO-account verification.
- Implement approved trade-instruction handling.
- Implement execution-result reconciliation.
- Implement position management.
- Enforce shared risk rules.
- Prevent duplicate orders.
- Implement recovery and emergency disable.
- Preserve independent DEMO account records.

### Phase 11 — DEMO forward testing

- Verify broker order handling.
- Measure spread and slippage.
- Verify stop-loss and take-profit handling.
- Test rejected and uncertain orders.
- Test connection interruption and recovery.
- Verify account-specific risk enforcement.
- Compare DEMO outcomes with Paper expectations.
- Document sustained performance.

### Phase 12 — Future LIVE evaluation

- Review historical, Paper and DEMO performance.
- Evaluate drawdown and risk.
- Review execution reliability.
- Review recovery and emergency controls.
- Establish separate LIVE safeguards.
- Require explicit authorisation before any LIVE development or activation.

LIVE must not be activated merely because DEMO execution works.

## 23. Testing and Validation Requirements

Every module must be tested independently before full integration.

### 23.1 Strategy tests

Test:

- Valid setup recognition.
- Invalid setup rejection.
- Forming setup recognition.
- Invalidation.
- Expiry.
- Missing data.
- Conflicting evidence.
- Multiple simultaneous setups.
- Timeframe consistency.
- Repeated analysis without duplicate setups.

### 23.2 Annotation tests

Test:

- Correct coordinates.
- Correct geometry.
- Correct lifecycle.
- Importance classification.
- Explicit setup association.
- Mitigation transitions.
- Invalidation transitions.
- Duplicate handling.
- Primary and supporting evidence.
- Historical event accuracy.
- Setup-focused filtering.
- Offline annotation retention.
- Stale-data labelling.
- Mobile readability.

### 23.3 Evaluator tests

Test:

- One qualified strategy.
- Several qualified strategies.
- Missing supporting evidence.
- Independent supporting evidence.
- Overlapping evidence.
- Opposing opportunities.
- Failed entry conditions.
- Stale market data.
- Unknown freshness.
- Risk restrictions.
- WAIT conditions.

### 23.4 Market-data tests

Test:

- Historical upload.
- Live upload.
- Resumable backfill.
- Timestamp continuity.
- OHLC validity.
- Duplicate handling.
- Latest-price separation.
- Data freshness.
- Disconnection.
- Reconnection.
- Recovery after application restart.

### 23.5 Paper tests

Test:

- Eligible setup opening.
- Duplicate prevention.
- Stop-loss execution.
- Take-profit execution.
- Trade closure.
- Virtual balance updates.
- Consecutive-loss lockout.
- Daily loss restrictions.
- Existing-position management during lockout.
- Persistent history.
- Performance calculations.
- Independent Paper accounts.

### 23.6 DEMO tests

Test:

- DEMO-account verification.
- Valid order submission.
- Rejected orders.
- Partial or uncertain execution.
- Duplicate-order prevention.
- Stop-loss and take-profit validation.
- Spread and slippage restrictions.
- Position reconciliation.
- Disconnection and recovery.
- Existing-position management after restart.
- Emergency disable.
- Independent DEMO risk counters.

No module should be considered complete merely because its code loads or compiles.

## 24. Engineering and Safety Rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force BUY or SELL.
- WAIT is valid whenever evidence is insufficient.
- Never use stale or unknown data as fresh evidence.
- Never treat historical analysis as live confirmation.
- Never treat tick volume as total global Forex volume.
- Never claim direct visibility of institutional orders.
- Never use simple majority voting.
- Never double-count overlapping evidence.
- Never confuse a detected concept with a qualified setup.
- Never confuse a qualified setup with a confirmed entry.
- Never treat an analytical entry as guaranteed profit.
- Never remove invalidation checks to increase signal frequency.
- Never allow AI to bypass deterministic risk restrictions.
- Never mix market-data collection with order execution.
- Never mix Paper, DEMO and LIVE account records.
- Never overwrite authentication or existing database records.
- Never bulk-shift historical timestamps based on assumptions.
- Never resend an uncertain order without reconciling its execution state.
- Preserve existing application interfaces unless an approved technical change requires modification.
- Validate integrations before declaring them complete.
- Keep EURUSD as the initial instrument until the workflow is sufficiently tested.
- Prefer zero-budget and lightweight solutions wherever practical.

## 25. Current Source Inventory

The following GitHub `main` blob SHAs were recorded during the project-status review.

Fetch the latest file again before preparing any replacement because SHAs change after commits.

| File | Recorded `main` blob SHA |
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

These are source references, not proof that every listed component has passed complete runtime testing.

## 26. Handover Summary

### Source implementation established

- Cloudflare Worker infrastructure.
- Separated authentication and market-data storage.
- MT5 Bridge v3.10 read-only market-data path.
- Historical and live market-data endpoints.
- Initial Market Context Engine.
- Initial SMC strategy module.
- SMC v1.2.1 and v1.2.2 setup/evidence association improvements.
- Analysis engine freshness and metadata-preservation safeguards.
- Chart Engine v2.0.0.
- Chart Annotation Display Controller v1.3.1.
- STALE connection-state implementation.
- Single Intelligent Setup-Focused Display decision.
- Paper Trading Engine foundation.
- Paper risk-rules specification.

### User-reported runtime results

- MT5 bridge connected.
- Historical backfill completed.
- Live market data reached Cloudflare.
- EURUSD candles rendered.
- Timeframe switching and zoom worked.
- Chart-engine correction restored chart loading.
- STALE connection indicator worked in the user's application test.

### Outstanding validation and development

- Offline retention and rendering of historical annotations.
- Full freshness and event-path verification.
- Historical candle continuity and OHLC audit.
- Complete SMC methodology validation.
- ICT, CRT, Trendline, Candlestick, Volume/Volatility and Session/News modules.
- Central opportunity evaluator.
- Shared risk and trade-decision layer.
- Complete Paper trade lifecycle and performance reporting.
- Separate MT5 DEMO execution EA.
- DEMO forward testing.
- Future LIVE evaluation.

### Immediate next checkpoint

1. Test annotation retention in the running application.
2. Audit the annotation event path across the analysis controller, annotation display controller and chart engine.
3. Verify stale-data safeguards across analysis and trade eligibility.
4. Validate the analytical foundation.
5. Proceed to independent strategy development only after the existing integration is sufficiently reliable.

Do not begin a new application-code change before the current verification priorities are addressed.

---

**Final architectural principle:** TensoFx must identify what verified market data actually supports, allow each methodology to validate its own opportunity, preserve and explain the evidence, distinguish fresh from stale information, and enforce deterministic risk controls. One shared intelligence and risk engine must serve separate Paper and DEMO execution adapters. Autonomous trading is the objective, but reliability, traceability and capital protection take priority over trading frequency.
