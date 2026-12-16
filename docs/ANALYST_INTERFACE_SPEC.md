# TensoFx V3 — Analyst Interface and Multi-Strategy Intelligence Specification

**Document:** `docs/ANALYST_INTERFACE_SPEC.md`  
**Project:** TensoFx V3  
**Repository:** `tensonnthambo35-stack/TensoFx-V3`  
**Primary branch:** `main`  
**Status:** Approved design baseline — implementation pending  
**Scope:** Analyst interface, independent strategy intelligence, multi-timeframe analysis and historical market context.

---

## 1. Purpose

This document defines how TensoFx presents market analysis, exposes independent strategy reasoning, evaluates potential trading opportunities and uses historical price behaviour to identify relevant areas around current price.

It supplements:

- `docs/PROJECT_STATUS.md`
- `docs/BUILD_PLAN.md`
- `docs/CHART_ANNOTATION_CONTRACT.md`

It does not replace those documents or authorise implementation that conflicts with their existing architectural and safety requirements.

The specification covers:

1. The main Analyst navigation and its six views.
2. Strategy Explorer and its nested strategy navigation.
3. Independent strategy methodologies and qualification.
4. Central evaluation of supporting, conflicting and opposing evidence.
5. Multi-timeframe market context and entry confirmation.
6. Historical market analysis and relevant price zones.
7. Historical-zone lifecycle and current-price relevance.
8. Chart annotation and visual presentation.
9. Risk assessment and execution readiness.
10. Extensibility for additional strategies and analytical modules.

The interface must remain mobile-first, transparent, explainable and useful without requiring the user to interpret every raw analytical observation.

## 2. Core product principles

The Analyst interface and underlying analysis system must follow these principles.

### 2.1 One shared intelligence pipeline

All strategy engines and context modules contribute to one shared analysis snapshot.

The pipeline must:

1. Receive and validate market data.
2. Establish market context across available timeframes.
3. Run applicable independent strategy engines.
4. Preserve each strategy's findings and methodology.
5. Evaluate setup validity and relevant evidence.
6. Assess entry readiness.
7. Apply risk and execution restrictions.
8. Publish a coherent analysis snapshot to the Analyst interface and chart.

The Analyst tabs are different views of the same analysis snapshot.

Changing tabs, opening Strategy Explorer or filtering evidence must not independently trigger a new analysis, modify the trading decision or change the qualification state of a setup.

### 2.2 Independent strategy intelligence

Each strategy must retain its own:

- Market interpretation.
- Concept definitions.
- Detection rules.
- Qualification conditions.
- Relevant timeframes.
- Historical lookback requirements.
- Entry conditions.
- Invalidation rules.
- Mitigation rules, where applicable.
- Expiry conditions.
- Evidence and explanation.

A strategy must be able to qualify its own opportunity without requiring unrelated strategies to agree, unless its own documented methodology explicitly requires additional conditions.

### 2.3 No forced consensus

TensoFx must not use simple majority voting to determine BUY or SELL.

A valid SMC opportunity does not require a simultaneous CRT opportunity. A trendline strategy does not have to identify the same setup as SMC. Support and Resistance may identify a relevant level even when another strategy has no corresponding concept.

The central evaluator must compare findings without rewriting the methodologies that produced them.

### 2.4 Evidence before presentation

The system must distinguish:

- Detected market concept.
- Qualified strategy setup.
- Supporting evidence.
- Conflicting evidence.
- Entry confirmation.
- Risk eligibility.
- Execution confirmation.

A chart annotation or a visual pattern alone must never authorise a trade.

### 2.5 Historical context matters

TensoFx must analyse the sequence of previous price behaviour, not merely the latest candles.

Historical structures and zones may remain relevant to current price even when they were identified many candles earlier.

Historical relevance must be assessed rather than determined solely by age or distance.

### 2.6 Safety and freshness

Historical information may remain visible when market data becomes stale or MT5 disconnects, provided it is clearly distinguished from fresh information.

Stale or unknown-freshness data must never create a fresh entry confirmation or independently authorise a Paper or DEMO trade.

---

## 3. Analyst main navigation

The Analyst interface has six permanent main navigation tabs:

1. Overview
2. Structure
3. Liquidity
4. Setups
5. Risk
6. Strategy Explorer

The first five form the main analytical workspace. Strategy Explorer is the sixth main tab and provides access to independent strategy analysis.

The main navigation must remain consistent when additional strategies are registered.

### 3.1 Shared Analyst header

The Analyst header must retain the original proposed layout:

**TensoFx Analyst**

`EURUSD · Multi-strategy intelligence`

A market/account mode indicator may be displayed where relevant, such as DEMO PREVIEW.

The header must include three prominent status summaries:

- **HTF bias:** Overall higher-timeframe directional context, such as Bullish, Bearish or Neutral.
- **Market:** Current market state, such as Open or Closed.
- **Decision:** Current central assessment, such as WAIT, Potential BUY, Potential SELL, Confirmed BUY or Confirmed SELL.

These are shared summaries, not separate decisions made by individual tabs.

The decision must never be inferred from the number of strategies agreeing.

### 3.2 Original Overview layout — preserve

The original Overview design is the baseline and must not be replaced by a strategy-only dashboard.

It contains:

**Market overview**

A consolidated picture from all active analysis engines.

**Multi-timeframe alignment**

- D1 — major directional context.
- H4 — primary structure.
- H1 — refined structure.
- M15 — entry confirmation.
- M5 — optional entry refinement.

Each timeframe should show its current assessment and a short explanation.

Example presentation:

| Timeframe | Assessment | Role |
|---|---|---|
| D1 | Bearish | Major directional context |
| H4 | Bearish | Primary structure |
| H1 | Bearish | Refined structure |
| M15 | Waiting | Entry confirmation pending |
| M5 | Neutral | Optional entry refinement |

These values are illustrative only. Actual values must come from the current analysis snapshot.

**Strategy engine contributions**

The Overview must also show the current contribution and status of each registered strategy or relevant context module.

Example:

| Engine | Contribution | Status |
|---|---|---|
| SMC | Bearish structure evidence | Active |
| ICT | Reference range assessment | Monitoring |
| CRT | No qualified range setup | Monitoring |
| Trendline | Trend direction assessment | Active |
| Candlestick | Waiting for confirmation | Monitoring |

The interface must distinguish an engine that has no setup from an engine that has produced evidence opposing another setup.

**Central assessment**

The Overview must explain the combined assessment, including:

- Relevant market context.
- Independently qualified opportunities.
- Important supporting evidence.
- Material conflicts.
- Entry readiness.
- Data freshness.
- Risk restrictions.

A strategy may be active and still have no qualified setup.

### 3.3 Structure tab

The Structure tab presents price structure across the supported timeframes.

It should distinguish:

- Major higher-timeframe structure.
- Intermediate structure.
- Lower-timeframe entry structure.
- Structural changes and their source timeframe.
- Relevant historical swing points.
- Structural evidence supplied by each strategy.

The tab must identify the strategy responsible for each finding.

A lower-timeframe structure event must not automatically reverse the higher-timeframe directional context.

### 3.4 Liquidity tab

The Liquidity tab presents relevant liquidity information, including where supported:

- Major swing highs and lows.
- Equal highs and equal lows.
- External and internal liquidity.
- Liquidity pools.
- Sweeps and raids.
- Relevant historical liquidity objectives.
- Reactions and displacement after a liquidity event.

The display must distinguish important higher-timeframe liquidity from lower-timeframe events.

A detected sweep is evidence, not automatically a reversal or entry signal.

### 3.5 Setups tab

The Setups tab presents opportunities independently qualified by the registered strategy engines.

Each opportunity should identify:

- Strategy of origin.
- Symbol and direction.
- Source timeframe.
- Setup lifecycle.
- Qualification status.
- Primary evidence.
- Supporting evidence.
- Conflicting evidence.
- Required entry conditions.
- Passed, failed and unknown conditions.
- Structural invalidation.
- Expiry conditions.
- Entry readiness.
- Risk and execution eligibility.

A setup may be valid while still waiting for its entry trigger.

A setup must not be rejected merely because unrelated strategies have not identified the same opportunity.

### 3.6 Risk tab

The Risk tab presents trade-level and account-level protection.

It should include:

- Structural invalidation.
- Proposed entry where justified.
- Stop-loss basis.
- Target basis.
- Position sizing.
- Risk per trade.
- Risk-to-reward assessment.
- Spread and execution conditions.
- Daily loss restrictions.
- Consecutive-loss restrictions.
- Existing position protection.
- Paper or DEMO execution eligibility.

Risk must be based on the actual setup and its invalidation conditions. It must not automatically use the smallest timeframe's nearest swing as the stop-loss.

### 3.7 Strategy Explorer tab

Strategy Explorer is the sixth permanent main Analyst tab.

It is an inspection and explanation area for individual strategy engines. It is not a separate trading engine and does not replace the combined analysis in the other five tabs.

Selecting Strategy Explorer opens a second level of navigation containing one dedicated tab for each registered strategy.

Examples include:

- SMC
- ICT
- CRT
- Trendline
- Support and Resistance
- Candlestick
- Other strategies added in the future

ICT and CRT must have separate identities and separate methodology specifications. They must not be treated as one strategy merely because they can share concepts.

The nested strategy navigation must be generated from the registered strategy catalogue rather than permanently hard-coded to the initial list.

Adding a strategy must not require redesigning the six main Analyst tabs.

### 3.8 Strategy Explorer page structure

Each strategy page should use a consistent information structure where supported:

1. **Summary:** Directional assessment, engine status and current conclusion.
2. **Timeframe Analysis:** Findings on the timeframes supported by that strategy.
3. **Detected Evidence:** Concepts, source candles, timestamps and explanations.
4. **Historical Context:** Relevant previous structures, zones and price reactions.
5. **Active Setups:** Forming, qualified, invalidated, expired or completed opportunities.
6. **Methodology:** The strategy's own detection and qualification rules.
7. **Performance and Validation:** Historical and forward-testing results when reliable records become available.

The interface must adapt to each strategy's actual capabilities. It must not invent findings or force a strategy to populate sections it does not support.

Strategy filters may be provided in the main analysis tabs to inspect contributions from a particular strategy. Filtering is a presentation operation only; it must not disable other engines or alter the central decision.
---

## 4. Strategy independence and central evaluation

### 4.1 The primary strategy owns its setup

Every qualified setup must identify one primary strategy responsible for its validity.

That strategy determines whether its own required conditions have been met.

Other strategies may contribute supporting, contextual or contradictory evidence, but they do not automatically become mandatory components of the primary setup.

For example:

- SMC may qualify a setup using its own structure, liquidity and entry rules.
- CRT may identify no opportunity because its reference-range conditions are absent.
- Trendline may identify a nearby resistance or support area.
- Candlestick analysis may identify a rejection pattern.
- Support and Resistance may identify a historical reaction zone.

These are independent findings. Their existence or absence must not be misrepresented as universal agreement or disagreement.

### 4.2 Evidence relationship classifications

The central evaluator must distinguish at least the following relationships:

**NO_OPINION**

The strategy has not produced a relevant finding or qualified setup.

This is not contradictory evidence and must not weaken another strategy's setup merely because no confirmation was supplied.

**CONTEXTUAL**

The finding provides market context but does not directly support or invalidate the setup.

**SUPPORTING**

The finding provides relevant evidence in favour of the primary setup.

**CONFLICTING**

The finding creates a meaningful concern or contradicts part of the primary setup, but does not automatically invalidate it.

**INVALIDATION**

A mandatory invalidation condition defined by the primary strategy or a binding risk rule has occurred.

**OPPOSING_SETUP**

Another strategy has independently qualified a setup in the opposite direction.

An opposing setup must retain its own identity, conditions, evidence and lifecycle. It must not be reduced to a simple contradictory indicator.

### 4.3 Absence of a setup is not disagreement

The evaluator must never treat these conditions as equivalent:

- A strategy has no setup.
- A strategy has not completed its analysis.
- A strategy has insufficient data.
- A strategy has detected supporting evidence.
- A strategy has detected conflicting evidence.
- A strategy has independently qualified an opposing setup.

The reason for missing or unavailable evidence must remain visible where relevant.

An unavailable strategy must not be treated as having voted against the opportunity.

### 4.4 Multiple independent opportunities

Several strategies may qualify opportunities at the same time.

TensoFx must preserve all independently qualified opportunities rather than selecting a winner through simple majority voting.

Examples:

- SMC qualifies a BUY while CRT has no setup.
- Trendline identifies a resistance area that may affect the SMC BUY.
- Candlestick identifies a bearish rejection at that area.
- A separate strategy qualifies a SELL under its own methodology.

The evaluator must examine the actual relationships, timeframe context, setup conditions, data quality and risk implications.

It must not assume that every finding describes the same market event.

### 4.5 Opposing qualified setups

When two strategies qualify opposing setups, the evaluator must preserve both records.

It should assess:

- Whether the setups use different timeframes.
- Whether one is a retracement and the other a broader directional opportunity.
- Whether the setups are at different lifecycle stages.
- Whether their entry conditions are actually active.
- Whether their invalidation levels conflict.
- Whether the market context can explain the difference.
- Whether simultaneous exposure would violate account risk limits.

A lower-timeframe opportunity may exist within a higher-timeframe move in the opposite direction. This does not automatically make either strategy wrong.

If the opportunities cannot be safely distinguished for the intended execution, the central decision must remain WAIT.

### 4.6 Confidence and strength

Confidence must not be calculated by counting how many strategies agree.

Assessment may consider:

- Completeness of the primary strategy's conditions.
- Quality and reliability of its evidence.
- Relevance of supporting evidence.
- Independence of confirmations.
- Timeframe alignment.
- Market context.
- Material conflicting evidence.
- Data freshness.
- Setup lifecycle.
- Entry readiness.

Shared or overlapping observations must not be counted repeatedly as independent confirmation.

A high confidence score must never override a mandatory failed condition or invalidation.

### 4.7 Separate decision stages

The system must keep these properties separate:

1. **Setup validity:** Has the primary strategy qualified its opportunity?
2. **Supporting strength:** How relevant and reliable is additional evidence?
3. **Entry readiness:** Have the strategy's entry conditions occurred?
4. **Risk eligibility:** Does the proposed trade satisfy account and risk rules?
5. **Execution status:** Has the selected execution adapter confirmed the operation?

A valid setup is not automatically a confirmed entry.

A confirmed analytical entry is not automatically an authorised or completed trade.

---

## 5. Multi-timeframe analysis hierarchy

TensoFx must use a top-down multi-timeframe framework as its default analytical structure.

The initial supported timeframes are D1, H4, H1, M15 and M5.

### 5.1 Higher-timeframe context

**D1 — Major directional context**

Primary responsibilities:

- Major market direction and broader structure.
- Significant swing highs and lows.
- Important historical support and resistance.
- Major liquidity areas.
- Broader supply and demand context.
- Important historical zones relevant to current price.

**H4 — Primary analysis timeframe**

Primary responsibilities:

- Main structural analysis.
- Significant BOS and CHoCH where supported by the methodology.
- Important FVG and Order Block candidates.
- Relevant liquidity objectives.
- Setup formation and higher-timeframe zones.
- Important market reactions.

**H1 — Structure refinement**

Primary responsibilities:

- Intermediate structure.
- Reactions around D1/H4 zones.
- Developing setups.
- Relevant swings and liquidity.
- Refinement of structural invalidation.
- Context for lower-timeframe confirmation.

### 5.2 Entry timeframes

**M15 — Primary entry confirmation**

Potential responsibilities:

- Strategy-specific entry confirmation.
- Liquidity sweeps and raids.
- Displacement and rejection.
- Lower-timeframe BOS or CHoCH where required.
- Reaction to relevant higher-timeframe zones.
- Confirmation that a developing setup is ready for entry evaluation.

**M5 — Optional entry refinement**

Potential responsibilities:

- More precise entry timing.
- Refinement of an already valid M15 opportunity.
- Lower-timeframe reaction and execution detail.

M5 confirmation must not be mandatory for every setup. A strategy may be complete at M15 if its documented methodology allows it.

### 5.3 Timeframe hierarchy is a default, not a universal strategy rule

Different methodologies may use different reference timeframes or confirmation sequences.

The system must not force every strategy to use all five timeframes or to follow identical timeframe rules.

Each strategy specification must define:

- Its primary analysis timeframe or timeframes.
- Its context timeframes.
- Its entry-confirmation timeframe.
- Whether lower-timeframe refinement is optional or mandatory.
- Its historical lookback requirements.
- Any valid exceptions to the default hierarchy.

For example, a CRT implementation must use its documented reference-range rules. It must not be forced to treat an arbitrary D1, H4 or H1 candle as its reference candle without methodology support.

### 5.4 Higher-timeframe authority and lower-timeframe noise

A lower-timeframe structure change must not silently overwrite higher-timeframe context.

The system must distinguish:

- A local retracement.
- An internal structure change.
- A genuine higher-timeframe structural reversal.
- A lower-timeframe entry opportunity against broader context.

A lower-timeframe event may be important for entry timing without changing the major directional assessment.

Higher-timeframe context does not guarantee a better risk-to-reward ratio or a profitable trade. Stop placement and targets must still follow the actual setup and structural invalidation.

### 5.5 Cross-timeframe evidence

Evidence must retain its source timeframe.

When a D1/H4/H1 zone is displayed on an M15 or M5 chart, it must remain labelled with its original source timeframe.

The system must not relabel a higher-timeframe finding as a lower-timeframe detection merely because it is overlaid on a lower-timeframe chart.

Timeframe alignment, disagreement and unknown information must be represented explicitly.

---

## 6. Historical market-context intelligence

### 6.1 Objective

TensoFx must examine relevant historical price behaviour to identify structures, levels and zones that may influence current price.

The system must not restrict analysis to the most recent candle or a fixed small group of candles when relevant historical information exists outside that group.

The objective is not to display all historical concepts. It is to identify, qualify, retain and monitor the historical information that remains relevant to the current market.

### 6.2 Historical scanning

Each strategy must be able to examine sufficient available historical candle data to perform its own methodology.

Historical scanning must consider:

- Candle sequence and chronology.
- Confirmed swing points.
- Structural breaks and changes.
- Relevant price displacement.
- Historical reactions.
- Zone creation and subsequent price interaction.
- Mitigation and invalidation.
- Current price relationship.
- Higher-timeframe context.

All findings must reference the source symbol, timeframe, candles and timestamps.

Historical scanning must use available broker data. Missing history must remain an explicit limitation rather than being silently treated as evidence that a concept does not exist.

### 6.3 Strategy-specific lookback rules

There must not be one universal fixed lookback window for every strategy and concept.

Each strategy must define appropriate historical requirements based on its methodology.

For example:

- SMC may need historical swings and the price sequence that produced an FVG, Order Block or liquidity event.
- ICT may require the historical price delivery and structural context specified by its methodology.
- CRT must identify the correct reference range and its subsequent interaction.
- Trendline analysis requires relevant historical pivot points and validated touches.
- Support and Resistance requires historical reaction areas, breaks and retests.
- Candlestick analysis requires sufficient preceding context to determine whether a pattern is meaningful at its location.

A configurable computational lookback limit may be necessary for performance, but it must not be confused with analytical relevance.

If a strategy needs more historical candles than are available or permitted, it must report insufficient historical coverage.

### 6.4 Historical zones are not automatically current opportunities

Identifying a historical zone does not make it an active setup.

The system must separately assess:

1. Whether the concept was detected correctly.
2. Whether it qualifies under the responsible strategy.
3. Whether it remains valid.
4. Whether it has been mitigated or invalidated.
5. Whether it is relevant to current price and structure.
6. Whether the strategy's setup conditions are fulfilled.
7. Whether an entry trigger has occurred.

For example, an unmitigated FVG may remain a relevant historical area while price is approaching it. Its presence alone does not justify a BUY or SELL.

An Order Block may be historically valid but irrelevant to the current opportunity if price has moved away, the zone has been invalidated or more relevant structure has developed.

### 6.5 Historical information and current price

The analysis system must evaluate the relationship between current price and relevant historical findings.

Possible relationships include:

- Price is approaching a zone.
- Price is inside a zone.
- Price has reacted to a zone.
- Price has rejected a zone.
- Price has moved through a zone.
- Price has partially mitigated a zone.
- Price has fully mitigated a zone.
- Price has invalidated the zone.
- Price has moved too far away for the zone to remain relevant to the current opportunity.

The exact rules must be defined by the strategy responsible for the concept.

### 6.6 Relevance must not be based on age alone

A historical concept must not be discarded merely because it is old.

A recent concept must not automatically be treated as important.

Relevance may consider:

- Strategy-specific validity.
- Structural significance.
- Source timeframe.
- Current market structure.
- Distance and relationship to current price.
- Number and type of subsequent interactions.
- Mitigation or invalidation state.
- Whether the concept is connected to an active setup.
- Whether newer structure has changed its importance.

The system may use configurable relevance thresholds, but those thresholds must be documented and validated.

### 6.7 Historical evidence retention

Valid historical findings should remain available internally for analysis, explanation and audit.

The system must preserve:

- Original source timestamp.
- Source symbol and timeframe.
- Source candle references where available.
- Strategy identity and methodology version.
- Original price coordinates.
- Lifecycle history.
- Mitigation and invalidation events.
- Setup associations.
- Data freshness information.

Retained historical evidence must not be presented as fresh market data or current entry confirmation.
---

## 7. Historical concept and zone lifecycle

### 7.1 General lifecycle

Historical concepts must have a lifecycle appropriate to their type.

The shared annotation contract already defines lifecycle values including:

- DETECTED
- CANDIDATE
- QUALIFIED
- PARTIALLY_MITIGATED
- MIDPOINT_REACHED
- FULLY_MITIGATED
- INVALIDATED
- EXPIRED

Not every concept must use every lifecycle value.

The responsible strategy determines which states are meaningful and the exact conditions for transitioning between them.

### 7.2 Fair Value Gaps

Where supported by the SMC or ICT methodology, an FVG record should preserve:

- Its originating candle sequence.
- Its source timeframe.
- Its upper and lower boundaries.
- Its direction.
- Its detection and qualification status.
- Subsequent price interactions.
- Partial or full mitigation status.
- Invalidation conditions.
- Its relationship to current price and active setups.

A detected FVG must not automatically qualify as a trading opportunity.

The strategy must determine whether the FVG is relevant and what additional conditions are required before an entry can be considered.

### 7.3 Order Blocks

Where supported by the responsible methodology, an Order Block record should preserve:

- Its originating price structure.
- The source candle or candle sequence.
- Its source timeframe.
- Its price boundaries.
- Its directional interpretation.
- Its qualification conditions.
- Subsequent price interaction.
- Mitigation or invalidation status.
- Its relevance to current market structure and active setups.

An arbitrary opposing candle must not automatically be labelled a qualified Order Block.

SMC and ICT may use related terminology but must retain their own documented qualification rules.

### 7.4 Trendlines

Trendline analysis must retain:

- The source swing points.
- The timeframe.
- The trendline coordinates.
- The validation method.
- Relevant touch and reaction history.
- Break and retest events.
- Current validity.
- Invalidation conditions.

A trendline must not remain active after its own invalidation conditions have been met.

### 7.5 Support and Resistance

Support and Resistance analysis must retain:

- The historical reaction area.
- The source timeframe.
- Relevant swing or reaction references.
- Repeated tests where applicable.
- Breakout and retest events.
- Whether the level remains valid.
- Its current relationship to price.

The system should be able to represent an area or zone rather than pretending that every level has one perfectly precise price.

### 7.6 Liquidity and swing structures

Historical liquidity and swing records must retain their original source timeframe and price references.

The system must distinguish between:

- A potential liquidity pool.
- A qualified liquidity reference.
- A sweep or raid event.
- A reaction following the event.
- A liquidity level that has already been taken.
- A historical level that remains relevant.

A sweep must not automatically be interpreted as a reversal.

### 7.7 Historical state changes

Lifecycle transitions must be based on verified candle data and the responsible strategy's rules.

The system must not invent mitigation, invalidation, rejection or expiry events when the required market data is missing.

If the system cannot determine the current lifecycle, the state must remain unknown or uncertain rather than being guessed.

---

## 8. Chart presentation and annotation policy

### 8.1 One intelligent setup-focused chart

The chart must retain one user-facing display policy:

**Intelligent Setup-Focused Display**

There must not be a separate Advanced Analysis mode or an alternative chart mode that changes the underlying analysis.

The chart should prioritise:

- Relevant historical zones near current price.
- Qualified or actively developing setup components.
- Important higher-timeframe levels.
- Primary evidence.
- Essential supporting evidence.
- Important liquidity.
- Critical invalidation levels.
- Validated entry, stop-loss and target levels when available.

### 8.2 Historical context overlays

Relevant higher-timeframe findings must be available on lower-timeframe charts.

Examples:

- A D1 support area displayed on H1.
- An H4 Order Block displayed on M15.
- An H1 liquidity level displayed on M5.
- An H4 trendline displayed on M15.

Each overlay must identify its source strategy and timeframe.

The chart must not imply that the finding was detected on the currently selected chart timeframe.

### 8.3 Avoiding chart clutter

The chart must not display every historical observation.

It should prioritise findings according to:

- Analytical validity.
- Current relevance.
- Lifecycle.
- Relationship to active setups.
- Importance.
- Source timeframe.
- Current-price interaction.

Unqualified concepts, irrelevant historical levels, invalidated zones and repetitive observations should normally remain hidden from the default chart.

They may remain available in the relevant Strategy Explorer page for inspection.

A clean chart does not mean historical analysis has stopped.

### 8.4 Visual distinction

The chart should make it possible to distinguish:

1. Relevant historical context.
2. Developing opportunity areas.
3. Qualified setup components.
4. Confirmed analytical entry markers.
5. Risk and invalidation levels.
6. Open Paper or DEMO positions.
7. Stale or historical-only information.

Colour alone must not be the only method of distinguishing these states.

Labels must be readable on mobile screens and avoid unnecessary overlap.

### 8.5 Annotation selection

Selecting a historical zone or annotation should expose, where available:

- Concept name.
- Strategy identity.
- Methodology version.
- Source symbol and timeframe.
- Original detection timestamp.
- Price boundaries.
- Lifecycle.
- Qualification status.
- Detection explanation.
- Qualification explanation.
- Source candle references.
- Mitigation or invalidation history.
- Current-price relationship.
- Setup association.
- Data freshness.

The explanation must describe what the available broker price data supports. It must not claim direct observation of institutional orders.

### 8.6 Detection and display remain separate

The system must preserve the distinction between:

- Concept detection.
- Evidence storage.
- Strategy qualification.
- Historical relevance assessment.
- Setup association.
- Annotation importance.
- Chart visibility.

Hiding an annotation must never delete its underlying evidence or change a setup's qualification.

The authoritative display-filtering and annotation-association requirements remain in `docs/CHART_ANNOTATION_CONTRACT.md`.

---

## 9. Strategy Explorer methodology requirements

Every registered strategy must have a documented methodology specification before its implementation can be treated as validated.

At minimum, each methodology must define:

- Strategy identity and version.
- Purpose and market conditions.
- Concepts recognised.
- Detection rules.
- Qualification rules.
- Supported timeframes.
- Historical lookback requirements.
- Required market context.
- Entry conditions.
- Invalidation conditions.
- Mitigation rules, where applicable.
- Expiry rules.
- Evidence structure.
- Explanation requirements.
- Known limitations.
- Historical and forward-testing requirements.

### 9.1 Initial strategy catalogue

The Strategy Explorer should support the following independent pages as their engines are implemented and registered.

**SMC**

Potential areas include:

- Market structure.
- BOS and CHoCH.
- Internal and external liquidity.
- Equal highs and equal lows.
- Liquidity sweeps.
- Fair Value Gaps.
- Order Blocks.
- Supply and Demand.
- Inducement and breaker concepts.
- Premium and discount.
- Multi-timeframe structure.

**ICT**

ICT must have its own methodology, concept definitions and qualification rules.

Shared terminology with SMC does not mean identical implementation.

**CRT**

CRT must have its own reference-range definition, relevant timeframe, range interaction, confirmation sequence, entry rules, invalidation and expiry.

An ICT three-bar swing must not automatically be classified as a CRT setup.

**Trendline**

Potential areas include:

- Swing-point selection.
- Trendline validation.
- Touch and reaction history.
- Breakout.
- Retest.
- Rejection.
- Invalidation.

**Support and Resistance**

Potential areas include:

- Historical reaction zones.
- Repeated tests.
- Significant swing levels.
- Breakouts and retests.
- Role reversal where supported.
- Current-price relevance.
- Invalidation.

**Candlestick**

Potential areas include:

- Rejection candles.
- Engulfing formations.
- Reversal and continuation patterns.
- Pattern location.
- Preceding price context.
- Confirmation and invalidation.

Other methodologies may be registered later without changing the six main Analyst tabs.

### 9.2 Strategy-specific exceptions

A strategy page must expose only the concepts and rules that belong to its documented methodology.

The interface must not:

- Invent unsupported concepts.
- Assume every strategy uses FVGs or Order Blocks.
- Force identical lookback periods.
- Force identical entry timeframes.
- Treat shared terminology as proof of identical methodology.
- Present an unimplemented engine as operational.
- Present missing analysis as a negative signal.

### 9.3 Methodology versioning

Strategy findings must retain the methodology version that produced them.

When a strategy's detection or qualification rules change, historical records must not silently appear as though they were produced by the new version.

This is necessary for reproducibility, backtesting and performance evaluation.

---

## 10. Central evaluator and strategy presentation

### 10.1 Preserve individual findings

The central evaluator must preserve each strategy's original findings and setup identity.

It may add cross-strategy relationships and an overall assessment, but must not rewrite the primary strategy's original evidence or qualification result.

### 10.2 Do not double-count shared market events

Two strategies may recognise the same underlying market event.

For example, SMC and ICT may identify an imbalance in a similar price region.

TensoFx should:

- Preserve each strategy's interpretation.
- Preserve each strategy's qualification decision.
- Identify shared or overlapping underlying evidence when this can be established reliably.
- Avoid duplicate chart overlays where they represent the same event.
- Avoid counting one underlying event as multiple independent confirmations.

Similar price coordinates alone are not enough to merge unrelated findings.

### 10.3 Explain disagreement

The central assessment should explain meaningful differences between strategies.

It should identify:

- Which strategy produced the finding.
- What the finding means under that methodology.
- Whether it supports, conflicts with or opposes another setup.
- Which timeframe is involved.
- Whether the disagreement is structural, directional, contextual or related to entry timing.
- Whether the issue affects setup validity, entry readiness or risk.

It must not simply display a generic warning that strategies disagree.

### 10.4 Preserve valid individual opportunities

The central evaluator must not suppress a valid primary setup merely because another strategy has no opinion.

It must not reject an opportunity because unrelated strategies have different concepts or requirements.

However, genuine opposing qualified opportunities, mandatory invalidation and binding risk restrictions must be handled conservatively.

---

## 11. Data, performance and safety requirements

### 11.1 Historical data sufficiency

Historical analysis depends on available broker candle history.

The system must:

- Record the amount of history available.
- Preserve original timestamps.
- Identify missing or incomplete history.
- Avoid assuming that unavailable candles do not contain relevant concepts.
- Report when historical coverage is insufficient for a strategy's requirements.

### 11.2 Efficient scanning

Historical scanning must be designed for practical performance.

The system should avoid repeatedly recalculating unchanged historical structures unnecessarily.

Possible future optimisations include:

- Incremental candle processing.
- Cached historical findings.
- Reassessment of affected zones after new candles.
- Strategy-specific scan limits.
- Lifecycle updates based on newly received data.

Optimisations must preserve analytical correctness.

### 11.3 Freshness protection

Every finding must be evaluated against its source data freshness.

The system must distinguish FRESH, STALE and UNKNOWN information where applicable.

A retained historical zone may still be useful for context while disconnected, but it cannot be treated as fresh entry confirmation.

Existing stale-data safeguards must not be weakened to make historical annotations appear current.

### 11.4 Risk and execution protection

The Analyst interface is not an execution authority.

Paper and MT5 DEMO execution must use the shared deterministic risk and execution safeguards specified in `docs/BUILD_PLAN.md`.

No historical concept, Strategy Explorer selection, chart annotation or strategy disagreement override may independently authorise a trade.

### 11.5 No real-money authorisation

This specification does not authorise LIVE trading.

Future LIVE execution remains subject to the separate performance evaluation, safeguards and explicit approval requirements in the project build plan.

---

## 12. Acceptance criteria

The Analyst interface and analysis architecture should not be considered complete until the following behaviours are verified.

### 12.1 Main navigation

- All six main tabs are available.
- The original Overview layout is preserved.
- The shared header displays the current higher-timeframe bias, market state and central decision.
- Switching tabs does not trigger a new analysis or change the decision.
- The layout remains usable on mobile screens.

### 12.2 Strategy Explorer

- Strategy Explorer opens as the sixth main tab.
- Each registered strategy has its own nested navigation tab.
- ICT and CRT are separate strategy identities.
- Newly registered strategies can appear without redesigning the main navigation.
- Each strategy page presents its own findings and methodology.
- Selecting a strategy does not disable other engines or change the central decision.

### 12.3 Independent strategy evaluation

- A strategy can qualify its own setup without unrelated strategies agreeing.
- A strategy with no setup is not treated as contradictory evidence.
- Supporting evidence is distinguished from mandatory conditions.
- Conflicting evidence is explained.
- Independently qualified opposing setups are preserved separately.
- The evaluator does not use simple majority voting.
- Mandatory invalidation and risk restrictions remain binding.

### 12.4 Multi-timeframe analysis

- D1, H4 and H1 provide the default higher-timeframe context.
- M15 provides the default primary entry-confirmation timeframe.
- M5 provides optional entry refinement.
- Strategy-specific timeframe exceptions are supported.
- Lower-timeframe structure changes do not automatically overwrite higher-timeframe context.
- Source timeframe identity is preserved when evidence is overlaid on another chart timeframe.

### 12.5 Historical market context

- Strategies can examine sufficient available historical candles.
- Historical findings retain their source timestamps and candle references.
- Strategy-specific lookback rules are respected.
- FVGs, Order Blocks, liquidity, trendlines and support/resistance can retain their lifecycle where supported.
- Current-price relationships are assessed.
- Relevance is not determined by age alone.
- Mitigated, invalidated and expired concepts are distinguished.
- Historical information remains available internally without cluttering the chart.
- Missing history is reported rather than silently ignored.

### 12.6 Chart and safety

- Relevant historical higher-timeframe zones can be overlaid on lower-timeframe charts.
- Source strategy and timeframe remain visible.
- Historical context is distinguishable from developing opportunities and qualified setups.
- Stale annotations are not presented as fresh.
- Chart filtering does not delete underlying evidence.
- No annotation or concept independently authorises a trade.

---

## 13. Implementation boundaries and dependencies

This document defines the approved design baseline. It does not claim that all described functionality already exists in the running application.

Implementation must proceed incrementally and preserve the existing project architecture.

Relevant existing documents remain authoritative for their respective areas:

- `docs/BUILD_PLAN.md` — development phases, strategy contracts, risk and execution architecture.
- `docs/CHART_ANNOTATION_CONTRACT.md` — annotation schema, association, lifecycle, display and freshness rules.
- `docs/PROJECT_STATUS.md` — verified source inventory, implementation status and outstanding work.

Before implementation:

1. Review the latest versions of the relevant source files on GitHub `main`.
2. Audit the existing analysis pipeline and strategy registration mechanism.
3. Confirm the actual output contract of each implemented strategy.
4. Identify missing historical-context and relevance capabilities.
5. Implement one coherent change at a time.
6. Verify source changes and perform runtime tests before marking functionality complete.

Do not introduce duplicate analysis engines or duplicate annotation systems to implement this interface.

The Strategy Explorer must inspect the existing registered strategy outputs through the shared analysis architecture.

---

## 14. Design decisions summary

The following decisions form the approved Analyst design baseline:

1. Six permanent main Analyst tabs: Overview, Structure, Liquidity, Setups, Risk and Strategy Explorer.
2. Preserve the original Overview layout, including the shared header, multi-timeframe alignment and strategy engine contributions.
3. Strategy Explorer contains nested tabs generated from registered strategy engines.
4. Each strategy has its own independent methodology, detection and qualification rules.
5. ICT and CRT remain separate strategy identities.
6. No mandatory agreement or simple majority voting across unrelated strategies.
7. Distinguish no opinion, contextual evidence, supporting evidence, conflicting evidence, invalidation and opposing qualified setups.
8. Preserve independently qualified opportunities.
9. Use D1/H4/H1 as the default higher-timeframe context and M15/M5 as the default entry hierarchy.
10. Allow documented strategy-specific timeframe exceptions.
11. Analyse relevant historical price behaviour, not only recent candles.
12. Use strategy-specific historical lookback and relevance rules.
13. Track the lifecycle of historical zones and levels.
14. Monitor relevant historical areas in relation to current price.
15. Display relevant higher-timeframe findings on lower-timeframe charts with their source identity.
16. Keep historical context, developing opportunities, qualified setups and confirmed entries distinct.
17. Preserve stale-data, risk and execution safeguards.
18. Keep the architecture extensible for future strategies without redesigning the main Analyst navigation.

---

## 15. Change control

Changes to this specification must preserve the principles above unless a deliberate design decision is approved and documented.

A change to one strategy's methodology must not silently change the methodology of another strategy.

A change to chart presentation must not silently change analytical evidence or setup qualification.

A change to the central evaluator must not silently convert supporting evidence into mandatory conditions.

Any material change to strategy independence, historical relevance, multi-timeframe authority, setup qualification or execution safety must be reflected in the relevant project documentation before implementation.

**End of specification.**
