
# TensoFx V3 — Development and Implementation Plan

**Project:** TensoFx V3  
**Repository:** tensonnthambo35-stack/TensoFx-V3  
**Primary branch:** main  
**Broker:** TemplerFX  
**Initial instrument:** EURUSD  
**Initial timeframes:** M5, M15, H1, H4 and D1  
**Development approach:** Incremental, modular and independently testable

---

## 1. Project Vision

TensoFx is a mobile-first Forex trading intelligence assistant designed to analyse broker market data, recognise applicable trading methodologies, identify potential opportunities and explain the evidence behind its analysis.

The system must adapt to market conditions rather than force a predetermined strategy onto the market.

Its objectives are to:

- Analyse market structure and price action.
- Recognise market conditions.
- Automatically identify applicable trading methodologies.
- Evaluate each strategy independently.
- Identify potential trading setups.
- Detect and mark relevant chart concepts.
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

## 2. Core Application Modules

The application is organised around the following functional areas:

1. Home dashboard.
2. Markets and currency scanner.
3. AI trading analyst.
4. Trading signals.
5. Paper trading.
6. User profile and preferences.
7. Interactive candlestick chart.
8. Strategy and concept explanations.

The interface must remain mobile-first and preserve existing application functionality during development.

### 2.1 Development environment

The project uses:

- GitHub `main` as the source of truth.
- Cloudflare Workers for backend functionality.
- Cloudflare D1 for persistent data.
- Cloudflare KV for retained market-data storage.
- MT5 as the broker-data source.
- A separate MT5 Expert Advisor for market-data transmission.

The existing project directory structure must be preserved.

Do not restructure the project merely for cosmetic reasons.

### 2.2 Development rules

- Fetch the latest GitHub version before editing any file.
- Work on one file at a time.
- Provide complete-file replacements.
- Preserve existing interfaces and integrations.
- Never overwrite authentication or user database records.
- Never claim a feature is complete without verification.
- Keep the initial release EURUSD-only.
- Prefer free and zero-budget implementation options.

---

## 3. Overall Analysis Architecture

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

### 3.1 Separation of responsibilities

Each component has a defined responsibility.

**Market Context Engine**

Provides market environment information, including structure, trend, volatility and relevant contextual levels.

**Independent Strategy Engines**

Identify and validate opportunities according to their own methodologies.

**Adaptive Recognition Layer**

Identifies which methodologies are applicable, forming or qualified.

**Central Evaluator**

Combines strategy outputs, evaluates supporting evidence, identifies conflicts and assesses entry readiness.

**Risk Evaluator**

Checks whether the opportunity satisfies mandatory risk and execution restrictions.

**Chart Annotation System**

Displays detected market concepts and their lifecycle without independently generating trading decisions.

**Paper Trading Engine**

Records and manages simulated trades after an opportunity passes the necessary eligibility checks.

No component should take over another component's responsibility.

---

## 4. Adaptive Strategy Recognition

TensoFx must automatically recognise which trading methodologies are developing under current market conditions.

The user must not be required to select a primary strategy before analysis.

Not every strategy will be available in every market condition.

The system must recognise when a methodology is applicable, unavailable, developing, qualified, invalidated or expired.

### 4.1 Market-condition recognition

The system first examines available market data to understand the current environment.

Relevant conditions include:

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

### 4.2 Independent strategy engines

Each methodology must be implemented as an independent analytical engine.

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

Supporting strategies are not mandatory conditions for primary strategy validity unless the primary methodology itself requires them.

### 4.3 Strategy lifecycle

Each strategy must be able to report the appropriate state:

**UNAVAILABLE**

Required market data or conditions are absent.

**FORMING**

Initial conditions suggest that a setup may be developing, but its full requirements have not been satisfied.

**QUALIFIED**

The strategy's own complete setup requirements are satisfied.

**INVALIDATED**

The strategy's required conditions have failed.

**EXPIRED**

The opportunity is no longer valid because its defined price or time conditions have passed.

The lifecycle must be evaluated according to the individual strategy's rules.

The system may recognise several strategies simultaneously.

It must not force a strategy to exist when the market does not provide sufficient evidence.

### 4.4 Primary strategy identification

When one or more strategies qualify, the system identifies the primary methodology or methodologies responsible for the developing opportunities.

The primary strategy establishes its own:

- Direction.
- Setup validity.
- Required conditions.
- Entry requirements.
- Invalidation conditions.
- Relevant price levels.
- Timeframe context.

A strategy may be primary even when other strategies are unavailable.

The system must preserve each independently qualified opportunity rather than selecting a winner through majority voting.

---

## 5. Strategy Output Contract

All strategy modules must communicate with the central analysis architecture through a consistent output format.

The contract must preserve the existing engine interfaces.

Existing properties such as:

- `evidence`
- `levels`
- `invalidation`
- `notes`
- `bias`
- `market_context`

must remain compatible with existing callers.

Additional strategy properties such as `setups` and `annotations` must be optional.

### 5.1 Context-only modules

Context modules provide information about the market environment.

Examples include:

- Trend.
- Volatility.
- Market structure.
- Trading session.
- Higher-timeframe context.
- General market condition.

A context-only module is not required to return an empty `setups` array.

It may provide evidence and context without identifying an independent trading setup.

### 5.2 Strategy modules

Strategy modules return structured setup records whenever their methodology identifies a relevant opportunity.

A strategy module must not fabricate a setup simply to populate the output.

The `setups` property is optional.

When a strategy identifies no opportunity, it may return its normal evidence and context without a setup record.

### 5.3 Proposed common setup structure

The following structure illustrates the agreed contract:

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

This is an illustrative structure, not a currently implemented output.

### 5.4 Setup requirements

Every setup must retain enough information to explain:

- Which strategy identified it.
- Its direction.
- Its timeframe.
- Its current lifecycle state.
- Which conditions are required.
- Which conditions passed.
- Which conditions failed.
- Which conditions remain unknown.
- Whether entry requirements have been satisfied.
- What invalidates the setup.
- Which evidence supports the assessment.

Missing information must remain explicitly unknown rather than being assumed to have passed.

### 5.5 Contract compatibility

The central engine must:

- Accept context-only modules.
- Accept strategy modules with optional setup records.
- Accept optional annotation records.
- Preserve existing analysis results.
- Avoid requiring every module to implement every property.
- Validate returned objects before passing them to downstream components.

New interfaces must not break existing callers.

---

## 6. Primary Strategy and Supporting Evidence

The primary strategy establishes the validity of its own opportunity.

Other strategies and analytical components provide supporting evidence that may strengthen, weaken or contextualise that opportunity.

### 6.1 Supporting evidence examples

- ICT Fair Value Gap supporting an SMC setup.
- Candlestick rejection supporting an SMC entry.
- Trendline confluence supporting an ICT setup.
- CRT range behaviour supporting a directional setup.
- Higher-timeframe structure supporting a lower-timeframe opportunity.
- Relevant liquidity behaviour supporting a structural setup.

The evaluator must determine whether supporting evidence is relevant to the primary opportunity.

### 6.2 Evidence independence

The same underlying market event must not be counted repeatedly as independent confirmation.

For example, an FVG recognised by both SMC and ICT may represent one underlying price event.

The evaluator must distinguish:

- Independent confirmation.
- Shared or overlapping evidence.
- Contextual agreement.
- Contradictory evidence.

A shared concept may be associated with multiple strategies without being counted as multiple independent confirmations.

### 6.3 Supporting evidence rules

- No supporting strategy is required for primary setup validity.
- Supporting evidence may increase or decrease the assessed strength.
- Missing supporting evidence must not automatically invalidate a setup.
- Contradictory evidence must be reported and assessed.
- Ordinary disagreement must not automatically veto the primary strategy.
- Critical invalidation and mandatory risk restrictions remain binding.
- Evidence quality is more important than the number of agreeing strategies.

### 6.4 Simultaneous opportunities

Several strategies may qualify at the same time.

The system must preserve each opportunity separately, including its direction, strategy, timeframe, evidence and lifecycle.

It must not automatically discard an opportunity because another strategy has also qualified.

### 6.5 Opposing opportunities

Two independently qualified strategies may identify opposing directions.

The evaluator must:

1. Preserve both opportunities.
2. Examine their timeframe context.
3. Identify whether they concern the same market event or different opportunities.
4. Assess their evidence and invalidation conditions.
5. Explain the disagreement.
6. Avoid artificial majority voting.

If opposing qualified opportunities cannot be safely resolved, the final decision must be WAIT.

---

## 7. Signal Classification and Final Evaluation

TensoFx must distinguish setup development, setup strength and entry readiness.

### 7.1 Potential BUY / SELL

A primary strategy has independently qualified its setup.

Supporting confluence may be limited or incomplete.

This represents a valid strategy-level opportunity, not necessarily an executable entry.

### 7.2 Strong Potential BUY / SELL

A qualified primary strategy receives meaningful additional confirmation from relevant and sufficiently independent supporting evidence.

Strength must consider:

- Evidence quality.
- Evidence relevance.
- Evidence independence.
- Timeframe alignment.
- Market context.
- Contradictory evidence.
- Data freshness.

It must not be based merely on the number of strategies agreeing.

### 7.3 Confirmed BUY / SELL

The primary strategy's required entry trigger has occurred.

The setup remains valid, and all mandatory risk and execution checks have passed.

Confirmation means that the defined analytical and entry requirements have been satisfied.

It does not guarantee a profitable trade.

### 7.4 WAIT

WAIT is required when:

- No strategy has qualified.
- A setup is still forming.
- Mandatory entry conditions have not occurred.
- Market data is stale, incomplete or unreliable.
- The setup has expired or been invalidated.
- Stop-loss or position sizing is invalid.
- Critical risk restrictions prevent execution.
- Conflicting qualified opportunities cannot be safely resolved.

WAIT is the default when the evidence is insufficient.

### 7.5 Separate evaluation properties

The evaluator must distinguish:

1. Setup validity.
2. Supporting strength.
3. Entry readiness.
4. Execution eligibility.

These properties must never be treated as interchangeable.

A valid setup may not yet be entry-ready.

An entry-ready setup may still fail risk checks.

A confirmed analytical entry is not automatically a paper trade.

### 7.6 Central evaluator responsibilities

The central evaluator receives structured outputs from the independent strategy engines.

It must:

1. Validate incoming strategy outputs.
2. Identify independently qualified setups.
3. Preserve primary strategy identity.
4. Assess supporting evidence.
5. Identify overlapping evidence.
6. Assess agreement and disagreement.
7. Check critical invalidation conditions.
8. Evaluate entry readiness.
9. Apply risk restrictions.
10. Produce an explainable final decision.

A simple majority-voting system must not be used.

---

## 8. Confidence and Evidence Assessment

Confidence must be based on evidence quality rather than the raw number of agreeing strategies.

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

A strong potential opportunity is not automatically an executable trade.

Confidence thresholds must be established and validated through historical testing before being used for live-facing signal classifications.

The system must explain why an opportunity received its assessment.

It must not produce arbitrary confidence percentages merely to make the interface appear more sophisticated.

---

## 9. Chart Annotation System

Automatic chart annotation is a core TensoFx feature.

The system must identify relevant price-action concepts and mark them on the candlestick chart whenever they are supported by validated market data.

Examples include:

- BOS.
- CHoCH.
- Swing highs and lows.
- Equal highs and lows.
- Liquidity pools.
- Liquidity sweeps.
- Fair Value Gaps.
- Order Blocks.
- CRT reference candle ranges.
- Trendlines.
- Trendline breaks.
- Validated entry, stop-loss and take-profit levels.

### 9.1 Concept versus setup

A detected concept is not automatically:

- A qualified setup.
- A confirmed entry.
- An executable trade.
- A paper trade.

Concepts may be marked while a strategy is still FORMING.

For example, an FVG may be displayed as a detected concept even when the full SMC setup has not qualified.

### 9.2 Shared annotations

A concept may be recognised by multiple methodologies.

For example, SMC and ICT may both recognise the same FVG.

The system should:

- Preserve one underlying market-event identity.
- Retain the relevant strategy associations.
- Preserve each strategy's independent interpretation.
- Avoid duplicate visual overlays.
- Avoid double-counting shared evidence.

### 9.3 Dedicated annotation specification

The authoritative annotation specification is:

`docs/CHART_ANNOTATION_CONTRACT.md`

It defines:

- Annotation data structure.
- Required and optional fields.
- Annotation geometry.
- Concept lifecycle.
- Strategy associations.
- Evidence references.
- Chart interaction.
- Visual presentation.
- Analysis-engine integration.
- Paper-trading integration.
- Reliability and safety requirements.

The implementation must follow that document.

The build plan must not introduce a conflicting annotation schema.

### 9.4 Required geometry

The chart annotation system must support:

- LINE.
- ZONE.
- MARKER.
- RANGE.
- TRENDLINE.

### 9.5 Annotation lifecycle

The annotation system must support:

- DETECTED.
- CANDIDATE.
- QUALIFIED.
- PARTIALLY_MITIGATED.
- MIDPOINT_REACHED.
- FULLY_MITIGATED.
- INVALIDATED.
- EXPIRED.

Not every annotation type uses every lifecycle state.

The strategy responsible for the concept determines its lifecycle according to its own methodology.

### 9.6 Annotation interaction

Selecting an annotation should display:

- Concept name.
- Symbol.
- Detection timeframe.
- Direction.
- Current status.
- Relevant price coordinates.
- Detection explanation.
- Supporting evidence.
- Strategy associations.
- Mitigation or invalidation information.

Users should be able to filter annotation categories to reduce chart clutter.

The annotation system must remain usable on mobile screens.

### 9.7 Integration requirements

Strategy modules may return optional `annotations` arrays.

Context-only modules are not required to return annotations.

The common analysis engine must validate annotations and publish the valid collection.

The analysis controller must forward validated annotations through the existing analysis update flow.

The chart engine must consume the shared annotation collection without depending directly on individual strategy modules.

The existing chart annotation API must be extended carefully rather than replaced with a duplicate chart engine.

### 9.8 Paper-trade association

A qualified setup may reference supporting annotations.

A confirmed analytical entry may display an entry marker.

A paper-trade position may reference its setup and annotation only after the paper engine successfully records the simulated position.

Detecting a concept must never create a paper trade.

---

## 10. Independent Strategy Modules

Each strategy module must be independently testable.

A strategy must return structured analytical information appropriate to its methodology.

Expected output categories include:

- Strategy identity.
- Availability and lifecycle state.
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

Strategy modules must not independently bypass the central evaluator or risk restrictions.

### 10.1 Market Context Engine

Responsibilities:

- Trend context.
- Market structure.
- Volatility.
- Swing levels.
- Basic liquidity context.
- Dealing-range information.
- Higher-timeframe context where available.

This is a context module, not an independent final signal generator.

### 10.2 SMC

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

Its known audit findings must be addressed before treating it as a complete SMC implementation.

### 10.3 ICT

Responsibilities include ICT-specific methodology and PD-array analysis.

Potential areas include:

- Market structure.
- Liquidity.
- Displacement.
- Fair Value Gaps.
- Order Blocks.
- Premium and discount.
- Time and price relationships.
- Relevant ICT entry models.

ICT must remain a distinct methodology.

Shared concepts must not cause the SMC and ICT engines to use identical qualification rules automatically.

### 10.4 CRT

CRT requires a separate specification before implementation.

Its rules must be explicitly defined, including:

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

### 10.5 Trendline strategy

Responsibilities include:

- Valid trendline identification.
- Swing-point selection.
- Trendline validation.
- Break detection.
- Retest detection.
- Rejection evidence.
- Invalidation.

### 10.6 Candlestick strategy

Responsibilities include:

- Contextual candle-pattern detection.
- Rejection candles.
- Engulfing patterns.
- Relevant reversal and continuation formations.
- Candle confirmation.
- Location and market-context validation.

Candlestick patterns must not independently force trades without their own defined contextual requirements.

### 10.7 Volume and volatility

Responsibilities include:

- ATR-based volatility.
- Tick-volume activity.
- Relative activity changes.
- Expansion and contraction.
- Volatility context.

Forex tick volume must be described accurately as broker-feed price-update activity, not total global traded volume.

### 10.8 Session and news

Responsibilities include:

- Trading-session context.
- Relevant economic events.
- Currency impact.
- High-impact event warnings.
- Expected event impact.
- Actual market reaction when verified.
- Event-related risk restrictions.

News must not independently force BUY or SELL.

---

## 11. SMC Audit and Improvement Plan

The initial SMC module has been committed.

Its first audit identified several areas requiring improvement.

### 11.1 Structure classification

Improve the use of chronological swing sequences.

Structure classification must consider the relationship and order of confirmed highs and lows rather than comparing unrelated latest points.

### 11.2 CHoCH context

A lower-timeframe structure break must not automatically reverse higher-timeframe direction.

CHoCH analysis must consider relevant structural context and applicable points of interest.

### 11.3 Order Block qualification

Order Block candidates must not be based only on the nearest opposite candle before a break.

Qualification should consider:

- Relevant structure.
- Liquidity context.
- Displacement.
- Relevant supply or demand context.
- Mitigation.
- Invalidation.

### 11.4 FVG mitigation

The FVG lifecycle must distinguish:

- UNTOUCHED.
- PARTIALLY_MITIGATED.
- MIDPOINT_REACHED.
- FULLY_FILLED.

The first touch of a gap boundary must not automatically mark the entire gap as mitigated.

### 11.5 Liquidity expansion

Extend beyond the latest swing high and low to include:

- Internal liquidity.
- External liquidity.
- EQH and EQL.
- Trendline liquidity.
- Prior daily and weekly levels.
- Relevant higher-timeframe liquidity.

### 11.6 Additional concepts

Develop:

- Strong and weak highs/lows.
- Supply and demand.
- Inducement.
- Breaker blocks.
- Multi-timeframe structure.
- Richer order-flow evidence.
- Confirmation-entry sequences.
- More complete invalidation rules.

### 11.7 Validation

Test each correction against historical candles.

Do not use future candles to validate a historical event.

Do not claim access to actual institutional orders. The engine identifies price-action behaviour and derives analytical inferences from broker candle data.

---

## 12. Risk Management and Entry Validation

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

### 12.1 Risk restrictions

Critical restrictions may prevent execution even when a strategy has qualified.

The system must never remove mandatory risk checks merely to increase signal frequency.

### 12.2 Entry readiness

Entry readiness must be based on the primary strategy's own entry requirements.

A potential setup must not be promoted to confirmed status simply because supporting strategies agree.

### 12.3 Execution eligibility

Execution eligibility is the final risk and operational check.

A confirmed analytical entry is not automatically permission to place a real order.

Real execution belongs to a separate future MT5 DEMO system.

---

## 13. Market Data and Technical Development

The analysis engine must use verified broker data.

The current market-data architecture uses:

- `POST /api/market-data` for live uploads.
- `POST /api/history-candles` for historical uploads.
- `GET /api/candles` for read-only candle retrieval.

The market-data database is separate from authentication and user records.

### 13.1 Historical data

Historical data must be uploaded through the historical endpoint.

Historical uploads must not update the latest live price snapshot.

The system must validate:

- Timestamps.
- OHLC consistency.
- Candle ordering.
- Duplicate records.
- Expected timeframe intervals.
- Missing intervals.
- Data freshness.

Candle count alone must not be treated as proof of timestamp continuity.

### 13.2 Live data

Live market data must be distinguished from historical candles.

Stale or incomplete live data must be identified before final signal evaluation.

### 13.3 MT5 bridge

The MT5 bridge is a read-only market-data component.

It must remain separate from any future order-execution Expert Advisor.

### 13.4 Historical backfill targets

Initial EURUSD targets:

| Timeframe | Target candles |
|---|---:|
| M5 | 2,000 |
| M15 | 2,000 |
| H1 | 1,500 |
| H4 | 1,000 |
| D1 | 1,000 |
| Total | 7,500 |

These are targets subject to broker history availability.

Backfill must be sequential, resumable and verified.

### 13.5 Technical indicators and context

Potential analytical components include:

- EMA 20, 50 and 200.
- SMA 20 and 50.
- ATR.
- Market structure.
- BOS and CHoCH.
- Support and resistance.
- CRT analysis.
- Liquidity.
- Technical and fundamental context.

Indicators provide supporting context. They must not replace strategy-specific validation.

---

## 14. Paper Trading

Paper trading must consume eligible opportunities from the central evaluator.

The current paper engine provides an initial risk calculator. It is not yet a complete automated paper-trading system.

### 14.1 Required trade information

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

### 14.2 Trade lifecycle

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

### 14.3 Performance evaluation

Performance reporting should allow comparison of:

- Individual strategy performance.
- Strategy combinations.
- Potential versus Strong Potential setups.
- Timeframe performance.
- Market-condition performance.
- Risk and drawdown.
- Win rate.
- Average reward-to-risk.
- Expectancy.

The system must use historical testing and paper trading to determine whether additional confluence actually improves results.

Paper trading must never place real orders.

Repeated analysis updates must not create duplicate simulated positions for the same eligible setup.

---

## 15. News and Fundamental Analysis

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

## 16. Separate MT5 DEMO Execution

Real order execution is not part of the current market-data bridge.

A separate MT5 Expert Advisor may be developed after the analysis and paper-trading systems have been sufficiently validated.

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

## 17. Development Roadmap

Development must follow the actual project state.

Do not repeat completed restructuring work.

Do not create duplicate engines or duplicate functionality.

### Phase 1 — Documentation and architecture alignment

- Update `docs/PROJECT_STATUS.md`.
- Align `docs/BUILD_PLAN.md`.
- Maintain `docs/CHART_ANNOTATION_CONTRACT.md`.
- Define the common setup output contract.
- Define optional annotation output compatibility.
- Preserve existing engine interfaces.
- Establish a clear implemented-versus-planned record.

### Phase 2 — Analysis foundation integration

- Verify strategy registration.
- Verify SMC execution through the analysis engine.
- Verify Market Context Engine integration.
- Confirm context-only modules work without `setups`.
- Confirm strategy modules can return optional setup records.
- Define and validate common setup identities.
- Define evidence identity and overlap handling.
- Preserve existing analysis output compatibility.

### Phase 3 — SMC correction and validation

- Correct chronological structure classification.
- Refine CHoCH context.
- Improve Order Block qualification.
- Correct FVG mitigation lifecycle.
- Expand liquidity recognition.
- Add missing SMC concepts.
- Improve invalidation.
- Validate historical detection.

### Phase 4 — Chart annotation integration

- Validate annotation objects.
- Implement shared annotation aggregation.
- Support LINE, ZONE, MARKER, RANGE and TRENDLINE.
- Implement lifecycle transitions.
- Add annotation selection and details.
- Add category filtering.
- Connect annotations to strategy evidence.
- Verify mobile chart readability.

Follow `docs/CHART_ANNOTATION_CONTRACT.md` throughout this phase.

### Phase 5 — Independent strategy development

- Implement ICT.
- Define CRT specification.
- Implement CRT.
- Implement Trendline strategy.
- Implement Candlestick strategy.
- Implement Volume and Volatility analysis.
- Implement Session and News analysis.

Each module must be independently testable and must follow the common output contract.

### Phase 6 — Adaptive recognition and confluence

- Identify available and developing strategies.
- Identify independently qualified opportunities.
- Preserve multiple qualified opportunities.
- Identify primary methodologies automatically.
- Assess relevant supporting evidence.
- Prevent double-counting.
- Handle opposing opportunities.
- Implement explainable strength assessment.
- Validate confidence classifications.

### Phase 7 — Entry and risk evaluation

- Implement mandatory entry-trigger validation.
- Implement setup invalidation and expiry.
- Integrate risk calculations.
- Enforce broker volume restrictions.
- Apply spread and exposure restrictions.
- Enforce WAIT conditions.
- Validate final decision logic.

### Phase 8 — Market-data verification

- Complete MT5 bridge integration checks.
- Perform historical EURUSD backfill.
- Verify all five timeframes.
- Validate timestamp continuity.
- Validate OHLC data.
- Confirm live-data freshness.
- Test recovery after interrupted uploads.

### Phase 9 — Automated paper trading

- Connect eligible opportunities to paper trading.
- Implement simulated trade lifecycles.
- Add persistent trade journaling.
- Enforce risk restrictions.
- Prevent duplicate positions.
- Add strategy and market-condition performance reports.

### Phase 10 — News and market intelligence

- Integrate reliable news and economic-calendar information.
- Implement event-impact classification.
- Add session and event context.
- Apply appropriate event-related risk restrictions.

### Phase 11 — MT5 DEMO execution

- Develop a separate execution EA.
- Enforce DEMO-account verification.
- Implement execution safeguards.
- Verify order handling and reconciliation.
- Test emergency disable functionality.

### Phase 12 — Forward testing

- Compare analytical and paper-trading results.
- Measure drawdown.
- Measure spread and slippage.
- Evaluate strategy performance across market conditions.
- Verify data reliability.
- Review false positives and missed opportunities.
- Validate system behaviour before any wider deployment.

---

## 18. Testing and Validation Requirements

Every module must be tested independently before full integration.

### 18.1 Strategy tests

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

### 18.2 Annotation tests

Test:

- Correct coordinates.
- Correct geometry.
- Correct lifecycle.
- Mitigation transitions.
- Invalidation transitions.
- Duplicate handling.
- Strategy associations.
- Historical event accuracy.
- Mobile readability.

### 18.3 Evaluator tests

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

### 18.4 Market-data tests

Test:

- Historical upload.
- Live upload.
- Resumable backfill.
- Timestamp continuity.
- OHLC validity.
- Duplicate handling.
- Latest-price separation.
- Data freshness.

### 18.5 Paper-trading tests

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

## 19. Engineering and Safety Rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force BUY or SELL.
- WAIT is the default when evidence is insufficient.
- Every strategy must be independently testable.
- Supporting strategies must not be mandatory for primary setup validity unless the primary methodology requires them.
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

---

## 20. Final Architectural Principle

TensoFx must adapt to the market rather than force the market into a predetermined strategy.

Each methodology must be able to recognise and validate its own opportunity independently.

Supporting strategies and analytical components provide additional evidence that may strengthen, contextualise or challenge that opportunity, but they are not mandatory for its validity unless the primary methodology itself requires them.

The chart must display relevant detected concepts without confusing them with qualified setups or confirmed entries.

The central evaluator is responsible for setup assessment, confluence, conflict handling, entry readiness and final risk eligibility.

Paper trading must record simulated opportunities only after the required checks have passed.

The system must remain transparent, explainable and conservative whenever evidence or data quality is insufficient.
