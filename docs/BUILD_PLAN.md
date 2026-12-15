
# TensoFx V3 — Development and Implementation Plan

**Project:** TensoFx V3  
**Repository:** tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** main  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Initial timeframes:** M5, M15, H1, H4 and D1  
**Backend:** Cloudflare Workers  
**Development approach:** Incremental, modular and independently testable  
**Budget objective:** Free-tier and zero-budget implementation wherever practical

---

## 1. Project Vision

TensoFx is a mobile-first Forex Trading Intelligence Assistant.

Its purpose is to analyse verified broker market data, recognise applicable trading methodologies, identify potential trading opportunities, explain the evidence and evaluate risk.

The system must adapt to market conditions rather than force a predetermined strategy onto the market.

Its objectives are to:

- Analyse market structure and price action.
- Recognise market conditions.
- Automatically identify applicable trading methodologies.
- Evaluate each strategy independently.
- Identify potential trading setups.
- Detect and retain relevant chart concepts.
- Display important annotations without overcrowding the chart.
- Assess supporting evidence and confluence.
- Distinguish potential setups from confirmed entries.
- Apply independent risk and execution checks.
- Support automated paper trading and performance evaluation.
- Eventually support a separate and safeguarded MT5 DEMO execution system.

The initial implementation focuses on EURUSD.

Supported timeframes:

- M5
- M15
- H1
- H4
- D1

The system must remain transparent, explainable and conservative whenever evidence is insufficient.

---

## 2. Current Development Environment

The project uses:

- GitHub `main` as the source of truth.
- Cloudflare Workers for backend functionality.
- Cloudflare D1 for persistent data.
- Cloudflare KV for retained market-data storage.
- MT5 as the broker-data source.
- A separate MT5 Expert Advisor for market-data transmission.

### 2.1 Infrastructure

Repository:

`tensonnthambo35-stack/TensoFx-V3`

Cloudflare Worker:

`tensofx-v4`

Worker URL:

`https://tensofx-v4.tensonnthambo35.workers.dev`

Existing database bindings:

| Binding | Responsibility |
|---|---|
| DB | Authentication, users and paper-trading records |
| MARKET_DB | Market candles and latest prices |
| MARKET_DATA | Retained market-data storage |

Existing databases and user records must be preserved.

Netlify operational credits are exhausted. Development should not depend on Netlify Agent Runner or production deployment credits.

### 2.2 Development rules

- GitHub `main` remains the source of truth.
- Fetch the latest file before editing.
- Work on one file at a time.
- Provide complete-file replacements.
- Preserve existing interfaces and integrations.
- Never overwrite authentication or user database records.
- Never claim a feature is complete without verification.
- Keep the initial release EURUSD-only.
- Prefer free and zero-budget solutions.
- Do not restructure existing directories without a technical requirement.

---

## 3. Current Project Progress

This section distinguishes user-reported runtime results from features that still require implementation or independent verification.

### 3.1 Infrastructure and market data

The following has been established:

- Cloudflare Worker backend.
- Cloudflare market-data storage.
- Separate authentication and market-data databases.
- Live market-data upload endpoint.
- Historical candle upload endpoint.
- Candle retrieval endpoint.
- MT5 Bridge v3.10.

### 3.2 User-reported MT5 runtime results — 15 December 2026

The user reported successful testing of:

- MT5 bridge connection.
- Historical candle backfill.
- Live fresh market-data retrieval.
- Cloudflare Worker data receipt.
- EURUSD candle rendering.
- EURUSD timeframe switching.
- Chart zoom.
- Chart annotation rendering while connected.

These results are user-reported and have not been independently reproduced by the assistant.

### 3.3 User-reported offline observations

After disconnecting the PC from Wi-Fi, the user observed:

- MT5 connection displayed as disconnected.
- Data freshness displayed as STALE.
- Historical candles remained visible.
- Chart annotations disappeared.
- Price line changed to yellow.
- Worker log reported `live update not confirmed`.
- Last known candle timestamp remained available.

This behaviour requires further investigation.

The system must retain valid historical information where safe while preventing stale analysis from appearing as a fresh trading opportunity.

### 3.4 Current analytical foundation

The repository contains:

- Analysis Engine.
- Market Context Engine.
- SMC strategy module.
- Analysis Controller.
- Chart Engine.
- Initial Paper Trading Engine.

The first supplied EURUSD H4 analysis returned:

- Directional bias: NEUTRAL.
- Decision: WAIT.
- Evidence quality: INSUFFICIENT.
- Trend: DOWN.
- Market structure: RANGING.
- Volatility: NORMAL.
- Two registered and executed modules.
- Fourteen evidence items.

The WAIT decision was appropriate given the reported insufficient evidence.

The output also identified SMC structure, liquidity and FVG findings requiring further validation.

The existing analysis system must be audited before introducing additional strategy modules.

---

## 4. Overall Analysis Architecture

TensoFx must use independent analytical modules coordinated by a central evaluator.

The architecture follows this sequence:

1. Market-condition recognition.
2. Independent strategy analysis.
3. Strategy availability and lifecycle assessment.
4. Independent setup validation.
5. Primary strategy identification.
6. Supporting evidence and confluence.
7. Overlap and conflict assessment.
8. Entry-readiness evaluation.
9. Risk and execution eligibility.
10. Final BUY, SELL or WAIT decision.

### 4.1 Separation of responsibilities

**Market Context Engine**

Provides market environment information, including structure, trend, volatility and relevant contextual levels.

**Independent Strategy Engines**

Identify and validate opportunities according to their own methodologies.

**Adaptive Recognition Layer**

Identifies which methodologies are applicable, forming or qualified.

**Central Evaluator**

Combines strategy outputs, evaluates supporting evidence, identifies conflicts and assesses entry readiness.

**Risk Evaluator**

Checks whether an opportunity satisfies mandatory risk and execution restrictions.

**Chart Annotation System**

Displays detected market concepts and their lifecycle without independently generating trading decisions.

**Paper Trading Engine**

Records and manages simulated trades after an opportunity passes the necessary eligibility checks.

No component should take over another component's responsibility.

---

## 5. Adaptive Strategy Recognition

TensoFx must automatically recognise which trading methodologies are developing under current market conditions.

The user should not be required to select a primary strategy before analysis.

Not every strategy will be available in every market condition.

The system must recognise when a methodology is:

- UNAVAILABLE.
- FORMING.
- QUALIFIED.
- INVALIDATED.
- EXPIRED.

### 5.1 Market-condition recognition

The system examines available market data to understand:

- Trending markets.
- Ranging markets.
- Market structure.
- Volatility.
- Liquidity behaviour.
- Price displacement.
- Retracements.
- Higher-timeframe context.
- Trading sessions.
- Economic-event context.

Market-condition recognition provides context for strategy identification.

It must not independently force a trading signal.

### 5.2 Independent strategy engines

Planned strategies:

1. Smart Money Concepts (SMC).
2. Inner Circle Trader (ICT).
3. Candle Range Theory (CRT).
4. Trendline strategy.
5. Candlestick strategy.
6. Volume and volatility analysis.
7. Session and news analysis.

Each strategy must have its own:

- Methodology.
- Detection logic.
- Qualification requirements.
- Entry requirements.
- Invalidation conditions.
- Expiry conditions.
- Evidence references.
- Explanatory output.

A strategy must be capable of identifying and qualifying its own opportunity without requiring other strategies to agree.

### 5.3 Primary strategy identification

When one or more strategies qualify, the system identifies the primary methodology responsible for each opportunity.

The primary strategy establishes its own direction, setup validity, entry requirements and invalidation conditions.

The system must preserve independently qualified opportunities rather than selecting a winner through majority voting.

---

## 6. Strategy Output Contract

All strategy modules must communicate through a consistent output format.

Existing properties must remain compatible:

- `evidence`
- `levels`
- `invalidation`
- `notes`
- `bias`
- `market_context`

Additional properties such as `setups` and `annotations` are optional.

### 6.1 Context-only modules

Context modules provide information about the market environment.

Examples include:

- Trend.
- Volatility.
- Market structure.
- Trading session.
- Higher-timeframe context.
- General market condition.

A context-only module is not required to return setup records.

### 6.2 Strategy modules

Strategy modules return structured setup records whenever their methodology identifies a relevant opportunity.

A strategy must not fabricate a setup simply to populate the output.

### 6.3 Proposed common setup structure

The following illustrates the intended architecture:

```javascript
{
  setup_id: "SMC_EURUSD_M15_001",
  strategy_id: "smc",
  direction: "BULLISH",
  status: "FORMING",
  timeframe: "M15",

  conditions: {
    required: [],
    passed: [],
    failed: [],
    unknown: []
  },

  entry: {
    status: "NOT_READY",
    trigger: null,
    zone: null
  },

  invalidation: [],
  evidence_ids: [],
  supporting_concepts: []
}
```

This is a proposed structure, not a currently verified implementation.

### 6.4 Setup requirements

Every setup must explain:

- Which strategy identified it.
- Its direction.
- Its timeframe.
- Its current lifecycle.
- Required conditions.
- Passed conditions.
- Failed conditions.
- Unknown conditions.
- Entry readiness.
- Invalidation conditions.
- Supporting evidence.

Missing information must remain unknown rather than being assumed to have passed.

### 6.5 Contract compatibility

The central engine must:

- Accept context-only modules.
- Accept optional setup records.
- Accept optional annotation records.
- Preserve existing analysis results.
- Validate returned objects.
- Avoid requiring every module to implement every property.

New interfaces must not break existing callers.

---

## 7. Primary Strategy and Supporting Evidence

The primary strategy establishes the validity of its own opportunity.

Other strategies provide supporting evidence that may strengthen, weaken or contextualise that opportunity.

Examples:

- ICT FVG supporting an SMC setup.
- Candlestick rejection supporting an SMC entry.
- Trendline confluence supporting an ICT setup.
- CRT range behaviour supporting a directional setup.
- Higher-timeframe structure supporting a lower-timeframe opportunity.

### 7.1 Evidence independence

The same underlying market event must not be counted repeatedly as independent confirmation.

For example, an FVG recognised by SMC and ICT may represent one underlying price event.

The evaluator must distinguish:

- Independent confirmation.
- Shared or overlapping evidence.
- Contextual agreement.
- Contradictory evidence.

### 7.2 Supporting evidence rules

- Supporting strategies are not mandatory for primary setup validity unless the methodology requires them.
- Supporting evidence may increase or decrease assessed strength.
- Missing supporting evidence must not automatically invalidate a setup.
- Contradictory evidence must be assessed.
- Ordinary disagreement must not automatically veto the primary strategy.
- Critical invalidation and mandatory risk restrictions remain binding.

### 7.3 Simultaneous and opposing opportunities

Several strategies may qualify simultaneously.

The system must preserve each opportunity independently.

When opposing qualified opportunities cannot be safely resolved, the final decision must be WAIT.

---

## 8. Signal Classification and Final Evaluation

TensoFx must distinguish setup development, setup strength and entry readiness.

### Potential BUY / SELL

A primary strategy has independently qualified its setup.

This represents a valid strategy-level opportunity, not necessarily an executable entry.

### Strong Potential BUY / SELL

A qualified primary strategy receives meaningful additional confirmation from relevant and sufficiently independent supporting evidence.

Strength must consider:

- Evidence quality.
- Evidence relevance.
- Evidence independence.
- Timeframe alignment.
- Market context.
- Contradictory evidence.
- Data freshness.

### Confirmed BUY / SELL

The primary strategy's required entry trigger has occurred.

The setup remains valid, and all mandatory risk and execution checks have passed.

Confirmation does not guarantee profit.

### WAIT

WAIT is required when:

- No strategy has qualified.
- A setup is still forming.
- Mandatory entry conditions have not occurred.
- Market data is stale, incomplete or unreliable.
- A setup has expired or been invalidated.
- Risk restrictions prevent execution.
- Conflicting opportunities cannot be safely resolved.

WAIT remains the default when evidence is insufficient.

### 8.1 Separate evaluation properties

The evaluator must distinguish:

1. Setup validity.
2. Supporting strength.
3. Entry readiness.
4. Execution eligibility.

These properties must never be treated as interchangeable.

---

## 9. Confidence and Evidence Assessment

Confidence must be based on evidence quality rather than the number of agreeing strategies.

The evaluator should consider:

- Primary strategy completeness.
- Quality of the primary setup.
- Relevance of supporting evidence.
- Independence of confirmations.
- Timeframe alignment.
- Market context.
- Conflicting evidence.
- Data freshness.
- Setup lifecycle.
- Entry readiness.

Confidence must not override mandatory strategy conditions.

A high confidence score cannot rescue an invalidated setup.

Confidence thresholds must be established and validated through historical testing before being used for live-facing signal classifications.

The system must explain its assessment rather than produce arbitrary confidence percentages.

---

## 10. Chart Annotation Architecture

The authoritative annotation specification is:

`docs/CHART_ANNOTATION_CONTRACT.md`

All chart annotation implementation must follow that document.

### 10.1 Detection and display separation

The architecture must distinguish:

1. Concept detection.
2. Evidence storage.
3. Setup qualification.
4. Annotation importance assessment.
5. Chart visibility.

A display filter must never delete or weaken analytical detection.

Hidden annotations must remain available internally when valid.

### 10.2 Required geometry

The chart must support:

- LINE.
- ZONE.
- MARKER.
- RANGE.
- TRENDLINE.

### 10.3 Lifecycle

The system must support:

- DETECTED.
- CANDIDATE.
- QUALIFIED.
- PARTIALLY_MITIGATED.
- MIDPOINT_REACHED.
- FULLY_MITIGATED.
- INVALIDATED.
- EXPIRED.

The responsible strategy determines the lifecycle of its concept.

### 10.4 Importance classification

Annotations should use four importance categories:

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

### 10.5 Setup-Focused Mode — Default

The default chart must prioritise:

- Qualified or active setup zones.
- Relevant entry areas.
- Confirmed analytical entry markers.
- Stop-loss and take-profit levels only when supported by validated setups and risk rules.
- Essential supporting structure.
- Important invalidation levels.

It should hide by default:

- Fully mitigated FVGs that no longer matter.
- Minor swings.
- Unqualified liquidity clusters.
- Concepts unrelated to active setups.
- Repetitive low-importance observations.

When no qualified setup exists, the chart should remain clean.

### 10.6 Advanced Analysis Mode

An optional mode should allow inspection of:

- All valid detected concepts.
- Historical FVGs and lifecycle information.
- Equal highs and equal lows.
- Additional swing points.
- Supporting BOS and CHoCH.
- Unqualified liquidity observations.
- Other strategy detections.
- Historical and invalidated concepts.

Advanced mode must not convert an unqualified concept into a qualified setup.

### 10.7 Offline and stale-data behaviour

The system must:

- Retain valid historical candles.
- Retain valid historical annotations where safe.
- Preserve original timestamps.
- Clearly identify stale information.
- Prevent stale analysis from being presented as fresh.
- Prevent fresh entry confirmation using stale data.
- Prevent stale annotations from independently creating paper trades.

The chart must not erase historical information unnecessarily when MT5 disconnects.

The outstanding annotation-disappearance issue must be investigated.

### 10.8 Paper-trade association

A qualified setup may reference its supporting annotations.

A confirmed analytical entry may display an entry marker.

A paper trade may reference its setup and annotation only after the paper engine successfully records the simulated position.

A detected concept must never create a paper trade.

---

## 11. Independent Strategy Modules

Each strategy must be independently testable.

Expected output categories include:

- Strategy identity.
- Availability and lifecycle.
- Direction.
- Setup validity.
- Required conditions.
- Entry requirements.
- Entry trigger status.
- Evidence.
- Relevant levels.
- Invalidation.
- Timeframe context.
- Explanatory notes.
- Optional setup records.
- Optional annotation records.

### 11.1 Market Context Engine

Responsibilities:

- Trend context.
- Market structure.
- Volatility.
- Swing levels.
- Basic liquidity context.
- Dealing-range information.
- Higher-timeframe context where available.

This is a context module, not an independent final signal generator.

### 11.2 SMC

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

The initial SMC module is committed.

Its audit findings must be addressed before treating it as a complete SMC implementation.

### 11.3 ICT

Responsibilities include ICT-specific methodology and PD-array analysis.

Potential areas:

- Market structure.
- Liquidity.
- Displacement.
- Fair Value Gaps.
- Order Blocks.
- Premium and discount.
- Time and price relationships.
- Relevant ICT entry models.

ICT must remain a distinct methodology.

Shared concepts must not automatically force SMC and ICT to use identical qualification rules.

### 11.4 CRT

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

### 11.5 Trendline strategy

Responsibilities:

- Valid trendline identification.
- Swing-point selection.
- Trendline validation.
- Break detection.
- Retest detection.
- Rejection evidence.
- Invalidation.

### 11.6 Candlestick strategy

Responsibilities:

- Contextual candle-pattern detection.
- Rejection candles.
- Engulfing patterns.
- Relevant reversal and continuation formations.
- Candle confirmation.
- Location and market-context validation.

Candlestick patterns must not independently force trades without contextual requirements.

### 11.7 Volume and volatility

Responsibilities:

- ATR-based volatility.
- Tick-volume activity.
- Relative activity changes.
- Expansion and contraction.
- Volatility context.

Forex tick volume must be described as broker-feed price-update activity, not total global traded volume.

### 11.8 Session and news

Responsibilities:

- Trading-session context.
- Relevant economic events.
- Currency impact.
- High-impact event warnings.
- Expected event impact.
- Actual market reaction when verified.
- Event-related risk restrictions.

News must not independently force BUY or SELL.

---

## 12. SMC Audit and Improvement Plan

The existing SMC implementation must be audited before adding duplicate logic or a second SMC engine.

### 12.1 Structure classification

Improve chronological swing-sequence analysis.

Structure classification must consider the relationship and order of confirmed highs and lows.

### 12.2 CHoCH context

A lower-timeframe structure break must not automatically reverse higher-timeframe direction.

CHoCH analysis must consider relevant structural context.

### 12.3 Order Block qualification

Qualification should consider:

- Relevant structure.
- Liquidity context.
- Displacement.
- Supply or demand context.
- Mitigation.
- Invalidation.

### 12.4 FVG mitigation

The FVG lifecycle must distinguish:

- UNTOUCHED.
- PARTIALLY_MITIGATED.
- MIDPOINT_REACHED.
- FULLY_FILLED.

The first touch of a gap boundary must not automatically mark the entire gap as mitigated.

### 12.5 Liquidity expansion

Extend recognition to include:

- Internal liquidity.
- External liquidity.
- EQH and EQL.
- Trendline liquidity.
- Prior daily and weekly levels.
- Relevant higher-timeframe liquidity.

### 12.6 Additional concepts

Develop:

- Strong and weak highs/lows.
- Supply and demand.
- Inducement.
- Breaker blocks.
- Multi-timeframe structure.
- Richer order-flow evidence.
- Confirmation-entry sequences.
- More complete invalidation rules.

### 12.7 Validation

Test each correction against historical candles.

Do not use future candles to validate historical events.

Do not claim direct access to institutional orders.

---

## 13. Risk Management and Entry Validation

The risk evaluator must remain separate from strategy recognition.

A strategy may qualify a setup while the risk evaluator still returns WAIT.

The evaluator must assess:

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

Mandatory risk checks must never be removed to increase signal frequency.

A confirmed analytical entry is not automatically permission to place a real order.

Real execution belongs to a separate future MT5 DEMO system.

---

## 14. Market Data and MT5 Bridge

The existing market-data architecture uses:

`POST /api/market-data`

For live market-data uploads.

`POST /api/history-candles`

For historical candle uploads.

`GET /api/candles`

For read-only candle retrieval.

### 14.1 MT5 Bridge

The current Expert Advisor is:

`mt5/TensoFxBridge.mq5`

Version: 3.10.

It is a read-only market-data component.

It must remain separate from any future order-execution Expert Advisor.

### 14.2 Historical backfill targets

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| Total | 7,500 |

These are targets subject to broker history availability.

### 14.3 Historical data verification

Historical data must be uploaded through the historical endpoint.

The system must validate:

- Timestamps.
- OHLC consistency.
- Candle ordering.
- Duplicate records.
- Expected timeframe intervals.
- Missing intervals.
- Data freshness.

Candle count alone must not be treated as proof of timestamp continuity.

The user has reported successful backfill, but a complete independent audit of all target candles remains pending.

### 14.4 Live data

Live market data must be distinguished from historical candles.

Stale or incomplete live data must be identified before final signal evaluation.

### 14.5 Offline recovery

Test:

- MT5 disconnection.
- Stale-data indication.
- Historical candle retention.
- Historical annotation retention.
- Reconnection.
- Live-data recovery.
- Analysis refresh.
- Protection against fresh signals from stale data.

Historical uploads must not update the latest live-price snapshot.

---

## 15. Paper Trading

The current Paper Trading Engine provides an initial risk calculator.

It is not yet a complete automated paper-trading system.

### 15.1 Required trade information

Every simulated trade should record:

- Unique trade ID.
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
- Setup classification.
- Market conditions.
- Relevant annotation references.

### 15.2 Trade lifecycle

The paper engine should support:

- Eligible setup detection.
- Simulated trade opening.
- Open-position tracking.
- Stop-loss monitoring.
- Take-profit monitoring.
- Trade closure.
- Outcome recording.
- Persistent trade history.
- Performance reporting.

### 15.3 Performance evaluation

Compare:

- Individual strategy performance.
- Strategy combinations.
- Potential versus Strong Potential setups.
- Timeframe performance.
- Market-condition performance.
- Risk and drawdown.
- Win rate.
- Average reward-to-risk.
- Expectancy.

Paper trading must never place real orders.

Repeated analysis updates must not create duplicate simulated positions for the same eligible setup.

---

## 16. News and Fundamental Analysis

The news module should retrieve reliable economic-calendar and news information.

It should:

- Identify affected currencies.
- Identify high-impact events.
- Classify expected directional impact where evidence supports it.
- Distinguish expected impact from actual market reaction.
- Provide event timing.
- Explain the basis for its assessment.
- Apply suitable risk warnings.

The system must not invent economic results or news outcomes.

News must not independently force a BUY or SELL decision.

---

## 17. Separate MT5 DEMO Execution

Real order execution is not part of the current market-data bridge.

A separate MT5 Expert Advisor may be developed after the analysis and paper-trading systems are sufficiently validated.

It must include:

- DEMO-account verification.
- Mandatory risk controls.
- Maximum position limits.
- Duplicate-order prevention.
- Stop-loss validation.
- Spread and slippage checks.
- Order execution reconciliation.
- Emergency disable functionality.
- Clear execution logs.

The market-data bridge must remain read-only.

No real-money execution should be introduced as part of the initial release.

---

## 18. Development Roadmap

Development must follow the actual project state.

Do not repeat completed restructuring work.

Do not create duplicate engines or duplicate functionality.

### Phase 1 — Documentation and architecture alignment

- Update `docs/PROJECT_STATUS.md`.
- Update `docs/CHART_ANNOTATION_CONTRACT.md`.
- Align `docs/BUILD_PLAN.md`.
- Define the common setup output contract.
- Define optional annotation output compatibility.
- Preserve existing engine interfaces.
- Establish a clear implemented-versus-planned record.

### Phase 2 — Existing integration verification

- Verify strategy registration.
- Verify SMC execution through the analysis engine.
- Verify Market Context Engine integration.
- Confirm context-only modules work without setup records.
- Confirm existing evidence and annotation outputs are preserved.
- Verify analysis-controller event flow.
- Verify chart annotation API integration.
- Record actual runtime outcomes.

### Phase 3 — Market-data and stale-data verification

- Audit historical EURUSD backfill.
- Verify all five timeframes.
- Validate timestamp continuity.
- Validate OHLC data.
- Confirm live-data freshness.
- Test disconnected and stale-data behaviour.
- Investigate annotation disappearance.
- Test recovery after reconnection.
- Prevent stale data from confirming fresh opportunities.

### Phase 4 — SMC correction and validation

- Correct chronological structure classification.
- Refine CHoCH context.
- Improve Order Block qualification.
- Correct FVG mitigation lifecycle.
- Expand liquidity recognition.
- Add missing SMC concepts.
- Improve invalidation.
- Validate historical detection.

### Phase 5 — Strategy and annotation contract integration

- Define common setup identities.
- Define evidence identity and overlap handling.
- Validate optional setup outputs.
- Validate optional annotation outputs.
- Preserve context-only module compatibility.
- Implement shared annotation aggregation.
- Preserve existing interfaces.

### Phase 6 — Setup-focused chart implementation

- Validate annotation objects.
- Support LINE, ZONE, MARKER, RANGE and TRENDLINE.
- Implement lifecycle handling.
- Add annotation selection and details.
- Implement importance assessment.
- Implement Setup-Focused Mode as the default.
- Implement Advanced Analysis Mode.
- Add category filtering.
- Prevent duplicate visual overlays.
- Preserve all valid detected evidence.
- Verify mobile chart readability.

### Phase 7 — Independent strategy development

- Implement ICT.
- Define CRT specification.
- Implement CRT.
- Implement Trendline strategy.
- Implement Candlestick strategy.
- Implement Volume and Volatility analysis.
- Implement Session and News analysis.

Each module must be independently testable and follow the common output contract.

### Phase 8 — Adaptive recognition and confluence

- Identify available and developing strategies.
- Identify independently qualified opportunities.
- Preserve multiple qualified opportunities.
- Identify primary methodologies automatically.
- Assess relevant supporting evidence.
- Prevent double-counting.
- Handle opposing opportunities.
- Implement explainable strength assessment.
- Validate confidence classifications.

### Phase 9 — Entry and risk evaluation

- Implement mandatory entry-trigger validation.
- Implement setup invalidation and expiry.
- Integrate risk calculations.
- Enforce broker volume restrictions.
- Apply spread and exposure restrictions.
- Enforce WAIT conditions.
- Validate final decision logic.

### Phase 10 — Automated paper trading

- Connect eligible opportunities to paper trading.
- Implement simulated trade lifecycles.
- Add persistent trade journaling.
- Enforce risk restrictions.
- Prevent duplicate positions.
- Add strategy and market-condition performance reports.

### Phase 11 — News and market intelligence

- Integrate reliable news and economic-calendar information.
- Implement event-impact classification.
- Add session and event context.
- Apply appropriate event-related risk restrictions.

### Phase 12 — MT5 DEMO execution

- Develop a separate execution EA.
- Enforce DEMO-account verification.
- Implement execution safeguards.
- Verify order handling and reconciliation.
- Test emergency disable functionality.

### Phase 13 — Forward testing

- Compare analytical and paper-trading results.
- Measure drawdown.
- Measure spread and slippage.
- Evaluate strategy performance across market conditions.
- Verify data reliability.
- Review false positives and missed opportunities.
- Validate system behaviour before wider deployment.

---

## 19. Testing and Validation Requirements

Every module must be tested independently before full integration.

### 19.1 Strategy tests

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

### 19.2 Annotation tests

Test:

- Correct coordinates.
- Correct geometry.
- Correct lifecycle.
- Importance classification.
- Setup association.
- Mitigation transitions.
- Invalidation transitions.
- Duplicate handling.
- Strategy associations.
- Historical event accuracy.
- Setup-Focused Mode filtering.
- Advanced Analysis Mode.
- Offline annotation retention.
- Stale-data labelling.
- Mobile readability.

### 19.3 Evaluator tests

Test:

- One qualified strategy.
- Several qualified strategies.
- Missing supporting evidence.
- Independent supporting evidence.
- Overlapping evidence.
- Opposing opportunities.
- Failed mandatory entry conditions.
- Stale market data.
- Risk restrictions.
- WAIT conditions.

### 19.4 Market-data tests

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

### 19.5 Paper-trading tests

Test:

- Eligible setup opening.
- Duplicate prevention.
- Stop-loss execution.
- Take-profit execution.
- Trade closure.
- Balance updates.
- Daily loss restrictions.
- Persistent history.
- Performance calculations.

No module should be considered complete merely because its code loads successfully.

---

## 20. Engineering and Safety Rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force BUY or SELL.
- WAIT is the default when evidence is insufficient.
- Every strategy must be independently testable.
- Supporting strategies must not be mandatory for primary setup validity unless the methodology requires them.
- Do not use simple majority voting.
- Do not double-count overlapping evidence.
- Preserve multiple independently qualified opportunities.
- Report unresolved opposing opportunities.
- Never treat a detected concept as a qualified setup.
- Never treat a potential setup as a confirmed entry.
- Never treat a confirmed analytical entry as guaranteed profit.
- Never use historical analysis as live confirmation.
- Never use stale data as fresh market evidence.
- Never treat tick volume as total global Forex volume.
- Never claim direct visibility of institutional orders.
- Never remove invalidation checks to increase signal frequency.
- Preserve existing authentication and database integrations.
- Never delete or reset existing user records.
- Keep market-data collection separate from order execution.
- Keep paper trading separate from real execution.
- Preserve existing application interfaces unless an approved technical change requires modification.
- Test integrations before declaring them complete.
- Prefer transparent explanations over unexplained confidence scores.
- Preserve all valid analytical detections even when chart display filters hide them.

---

## 21. Final Architectural Principle

TensoFx must adapt to the market rather than force the market into a predetermined strategy.

Each methodology must recognise and validate its own opportunity independently.

Supporting strategies provide additional evidence that may strengthen, contextualise or challenge an opportunity, but they are not mandatory for its validity unless the primary methodology itself requires them.

The chart must preserve all valid detected concepts while displaying only what is relevant to the selected mode.

Setup-Focused Mode is the default.

Advanced Analysis Mode provides access to the broader analytical picture.

Historical and stale information must remain distinguishable from fresh market information.

The central evaluator is responsible for setup assessment, confluence, conflict handling, entry readiness and final risk eligibility.

Paper trading must record simulated opportunities only after the required checks have passed.

The system must remain transparent, explainable and conservative whenever evidence or data quality is insufficient.
