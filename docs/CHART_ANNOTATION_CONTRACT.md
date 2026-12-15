TensoFx — Chart Annotation Contract

Status: Proposed — Foundation
Purpose: Standardise how independent strategy engines identify, describe and publish chart annotations.

1. Objective

TensoFx must automatically identify and display relevant price-action concepts on its candlestick chart.

Examples include:

- Fair Value Gaps (FVG).
- Order Blocks (OB).
- Break of Structure (BOS).
- Change of Character (CHoCH).
- Swing highs and swing lows.
- Equal highs and equal lows.
- Liquidity pools and liquidity sweeps.
- CRT reference candle ranges.
- Trendlines and trendline breaks.
- Other concepts supported by future strategy engines.

Each strategy identifies concepts using its own methodology. All strategies publish their findings through one shared annotation format.

2. Core Principles

1. A detected concept does not automatically constitute a trading setup.
2. Concepts may be displayed while a strategy is still FORMING.
3. A strategy must qualify its own setup independently.
4. Supporting concepts must not become mandatory requirements unless the primary methodology requires them.
5. The same underlying market event must not be drawn repeatedly merely because multiple strategies recognise it.
6. Annotations must use verified broker candle data.
7. Historical findings must not be presented as live confirmation.
8. Every annotation must be traceable to its source strategy and timeframe.
9. Missing or uncertain evidence must remain UNKNOWN.
10. Chart annotations must never independently generate BUY or SELL decisions.

3. Annotation Geometry

The common system must support these visual types:

Geometry| Intended use
LINE| BOS levels, swing levels and liquidity levels
ZONE| FVGs, Order Blocks and supply/demand areas
MARKER| Sweeps, structure events and important candle events
RANGE| CRT reference candle ranges and defined trading ranges
TRENDLINE| Detected trendlines and their breaks

Each annotation must contain the coordinates required by its geometry.

4. Annotation Data Contract

Every annotation must follow this common structure:

{
  annotation_id: "SMC_EURUSD_M15_FVG_001",
  concept_id: "FVG",
  label: "Bullish Fair Value Gap",

  symbol: "EURUSD",
  timeframe: "M15",

  geometry: "ZONE",

  direction: "BULLISH",

  status: "DETECTED",

  coordinates: {
    start_time: 0,
    end_time: null,
    upper_price: 0,
    lower_price: 0
  },

  strategy_ids: ["smc"],

  evidence_ids: [],

  explanation: {
    summary: "A three-candle bullish imbalance was identified.",
    detection_reason: [],
    invalidation_reason: null
  },

  created_at: null,
  updated_at: null
}

The example is illustrative. Actual timestamps and prices must come from validated market candles.

5. Required Fields

- "annotation_id": Unique identity for the annotation.
- "concept_id": Standard concept identifier, such as FVG, ORDER_BLOCK, BOS or CRT_RANGE.
- "label": Human-readable concept name.
- "symbol": Currency pair.
- "timeframe": Timeframe on which the concept was detected.
- "geometry": Required drawing type.
- "direction": BULLISH, BEARISH or NEUTRAL.
- "status": Current concept lifecycle state.
- "coordinates": Price and time information needed for drawing.
- "strategy_ids": Strategies that recognise or reference the concept.
- "evidence_ids": References to the underlying analysis evidence.
- "explanation": Information shown when the user selects the annotation.
- "created_at": Detection timestamp.
- "updated_at": Most recent status or coordinate update.

Optional fields may be added when a concept requires additional information. They must not break the common contract.

6. Concept Lifecycle

Annotations must support these states:

- DETECTED — A concept has been identified.
- CANDIDATE — The concept requires additional validation.
- QUALIFIED — The concept has passed its own defined qualification rules.
- PARTIALLY_MITIGATED — A price zone has been entered but not fully filled.
- MIDPOINT_REACHED — Price has reached the defined midpoint of a zone.
- FULLY_MITIGATED — The defined mitigation condition has been satisfied.
- INVALIDATED — The concept has failed its invalidation condition.
- EXPIRED — The concept is no longer relevant under its defined validity rules.

Not every annotation type uses every state.

A concept's lifecycle must be determined by the strategy responsible for that concept.

7. Strategy Associations and Shared Concepts

A concept may be recognised by more than one strategy.

For example, an FVG may be recognised by both SMC and ICT.

The system should:

- Preserve one underlying market-event identity where both strategies refer to the same event.
- Preserve each strategy's independent interpretation and qualification.
- Avoid duplicate visual overlays.
- Maintain links to all relevant strategies.
- Avoid counting shared evidence as multiple independent confirmations.

A shared concept must not force two strategies to have identical qualification rules.

8. Chart Interaction

Every visible annotation should be selectable.

When selected, the chart should display:

- Concept name.
- Currency pair.
- Detection timeframe.
- Direction.
- Current lifecycle status.
- Price boundaries or relevant price level.
- Detection explanation.
- Supporting evidence.
- Relevant strategy associations.
- Mitigation or invalidation information, where applicable.

The explanation must describe why the system identified the concept. It must not claim that institutional orders were directly observed.

9. Visual Presentation

The chart must distinguish:

1. Detected concepts.
2. Candidate concepts.
3. Qualified concepts.
4. Mitigated or invalidated concepts.
5. Confirmed analytical entries.
6. Open paper-trade positions.

Use distinct styles for different annotation geometries and statuses.

Users should be able to show or hide annotation categories independently.

Annotations must remain readable on mobile screens.

The chart should avoid excessive overlapping labels and unnecessary visual clutter.

10. Analysis Engine Integration

Strategy modules may return an optional "annotations" array alongside their existing outputs.

Context-only modules are not required to return annotations.

The common analysis engine must:

- Validate annotation objects.
- Reject invalid coordinates and unsupported geometry.
- Preserve source strategy identity.
- Prevent invalid annotations from reaching the chart.
- Preserve existing evidence, levels, invalidation and market-context interfaces.

The analysis controller must publish validated annotations through the analysis update event.

The chart engine must consume the validated annotation collection without directly depending on individual strategy modules.

11. Paper Trading Integration

Annotations and paper trades must remain separate entities.

A qualified setup may reference its supporting annotations.

A confirmed analytical entry may display an entry marker.

A paper-trade position may then reference the setup and its entry annotation after the paper engine successfully records the simulated position.

The system must not create a paper trade merely because an annotation was detected or a strategy qualified.

Each setup and paper trade must retain its own unique identity.

12. Reliability and Safety

- No fabricated price coordinates.
- No annotations from invalid candle data.
- No future-candle information when evaluating historical events.
- No stale data presented as current confirmation.
- No automatic BUY or SELL decision from a chart marking.
- No duplicate paper-trade records from repeated analysis updates.
- No claim of direct institutional order visibility.
- No silent deletion of invalidated historical concepts.

Historical testing must verify concept detection and lifecycle transitions before the system relies on them for trading assessments.

13. Implementation Order

Phase 1 — Shared annotation contract

- Establish the common data format.
- Define geometry and lifecycle validation.
- Preserve existing engine interfaces.

Phase 2 — Chart rendering foundation

- Support lines, zones, markers, ranges and trendlines.
- Add selectable annotations.
- Add annotation details.

Phase 3 — SMC annotations

- Swing highs and lows.
- BOS and CHoCH.
- Equal highs and lows.
- Liquidity sweeps.
- FVGs and mitigation states.
- Order Block candidates and qualification states.

Phase 4 — Additional strategy annotations

- ICT concepts.
- CRT ranges and reference candles.
- Trendlines.
- Candlestick concepts.
- Other supported methodologies.

Phase 5 — Strategy and paper-trade linking

- Link concepts to strategy explanations.
- Link qualified setups to chart annotations.
- Link confirmed entries to paper trades.
- Preserve historical records.

Phase 6 — Historical validation

- Test across EURUSD M5, M15, H1, H4 and D1.
- Check detection accuracy and lifecycle transitions.
- Check duplicate handling.
- Check chart readability on mobile.
- Verify that no annotation creates an unsupported trading signal.

14. Final Principle

Every strategy should be able to communicate what it recognises through one shared chart annotation system.

TensoFx should display what the market evidence supports, explain why each concept was identified, and clearly distinguish a detected concept from a qualified setup and a confirmed paper trade.
