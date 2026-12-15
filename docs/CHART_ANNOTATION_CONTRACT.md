
# TensoFx — Chart Annotation Contract

**Status:** Proposed — Foundation  
**Purpose:** Standardise how independent strategy engines identify, qualify, publish, prioritise and display chart annotations.

---

## 1. Objective

TensoFx must automatically identify relevant price-action concepts and display them on its candlestick chart.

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

The annotation system must support both detailed analytical investigation and a clean, setup-focused trading chart.

---

## 2. Core Principles

1. A detected concept does not automatically constitute a trading setup.
2. A concept may exist while a strategy is still FORMING.
3. Each strategy must qualify its own setup independently.
4. Supporting concepts must not become mandatory requirements unless the primary methodology requires them.
5. The same underlying market event must not be drawn repeatedly merely because multiple strategies recognise it.
6. Annotations must use verified broker candle data.
7. Historical findings must not be presented as live confirmation.
8. Every annotation must be traceable to its source strategy and timeframe.
9. Missing or uncertain evidence must remain UNKNOWN.
10. Chart annotations must never independently generate BUY or SELL decisions.
11. Display filtering must never delete or weaken underlying analytical detection.
12. A hidden annotation must remain available to the analysis system when it is still valid.
13. A qualified setup is not automatically a confirmed entry.
14. A confirmed analytical entry is not a guarantee of profit.

---

## 3. Detection, Qualification and Display Separation

The system must maintain separate stages.

### Stage A — Concept detection

A strategy identifies a market concept using its own rules.

Examples:

- An FVG is detected.
- An equal-high cluster is identified.
- A BOS is confirmed.
- A trendline is recognised.

Detection does not imply that the concept is suitable for a trading opportunity.

### Stage B — Evidence storage

The system retains valid detected concepts and their associated evidence.

Evidence must preserve:

- Source strategy.
- Symbol.
- Timeframe.
- Original candle references.
- Price coordinates.
- Detection timestamp.
- Lifecycle information.
- Explanation and invalidation conditions.

Display preferences must not modify this evidence.

### Stage C — Setup qualification

The responsible strategy evaluates whether its detected concepts satisfy its own setup requirements.

A setup may be:

- FORMING.
- QUALIFIED.
- INVALIDATED.
- EXPIRED.

The precise qualification conditions belong to the relevant strategy methodology.

### Stage D — Annotation importance

The system assesses the relevance of each annotation to the current market context and any associated setup.

### Stage E — Chart visibility

The chart decides which valid annotations to display according to the selected display mode.

**Important:** Hiding an annotation is a presentation decision, not an analytical decision.

---

## 4. Annotation Geometry

The common system must support these visual types:

| Geometry | Intended use |
|---|---|
| LINE | BOS levels, swing levels and liquidity levels |
| ZONE | FVGs, Order Blocks and supply/demand areas |
| MARKER | Sweeps, structure events and important candle events |
| RANGE | CRT reference candle ranges and defined trading ranges |
| TRENDLINE | Detected trendlines and their breaks |

Each annotation must contain the coordinates required by its geometry.

---

## 5. Annotation Data Contract

Every annotation must follow this common structure:

```javascript
{
  annotation_id: "SMC_EURUSD_M15_FVG_001",
  concept_id: "FVG",
  label: "Bullish Fair Value Gap",

  symbol: "EURUSD",
  timeframe: "M15",

  geometry: "ZONE",

  direction: "BULLISH",

  status: "DETECTED",

  importance: "MEDIUM",

  display: {
    visible_by_default: false,
    display_modes: ["ADVANCED"],
    setup_relevance: "NONE"
  },

  coordinates: {
    start_time: 0,
    end_time: null,
    upper_price: 0,
    lower_price: 0
  },

  strategy_ids: ["smc"],

  setup_ids: [],

  evidence_ids: [],

  market_data: {
    data_status: "FRESH",
    source_timestamp: null
  },

  explanation: {
    summary: "A three-candle bullish imbalance was identified.",
    detection_reason: [],
    qualification_reason: [],
    invalidation_reason: null
  },

  created_at: null,
  updated_at: null
}
```

The example is illustrative. Actual timestamps and prices must come from validated market candles.

Optional fields may be added when a concept requires additional information. They must not break the common contract.

The fields `importance`, `display`, `setup_ids` and `market_data` extend the original annotation structure to support setup-focused visibility, traceability and stale-data handling.

---

## 6. Required Fields

Core annotation fields:

- `annotation_id`: Unique identity for the annotation.
- `concept_id`: Standard concept identifier, such as FVG, ORDER_BLOCK, BOS or CRT_RANGE.
- `label`: Human-readable concept name.
- `symbol`: Currency pair.
- `timeframe`: Timeframe on which the concept was detected.
- `geometry`: Required drawing type.
- `direction`: BULLISH, BEARISH or NEUTRAL.
- `status`: Current concept lifecycle state.
- `coordinates`: Price and time information needed for drawing.
- `strategy_ids`: Strategies that recognise or reference the concept.
- `evidence_ids`: References to the underlying analysis evidence.
- `explanation`: Information shown when the user selects the annotation.
- `created_at`: Detection timestamp.
- `updated_at`: Most recent status or coordinate update.

Additional display and traceability fields:

- `importance`: Analytical importance category.
- `display`: Default visibility and display-mode information.
- `setup_ids`: Associated setup identities, where applicable.
- `market_data`: Freshness and source timestamp information.

Missing optional information must not be fabricated.

---

## 7. Concept Lifecycle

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

A lifecycle change must not be inferred from display mode or chart visibility.

---

## 8. Annotation Importance Classification

Every valid annotation should receive an importance classification.

### CRITICAL

Examples:

- Invalidation of an active qualified setup.
- Confirmed analytical entry trigger.
- Major structural break directly relevant to an active setup.
- Important risk-related price level.

### HIGH

Examples:

- Qualified FVG relevant to an active setup.
- Relevant qualified Order Block.
- Significant liquidity relevant to the setup.
- Important structural level supporting the primary methodology.

### MEDIUM

Examples:

- Supporting BOS or CHoCH.
- Relevant swing high or low.
- Useful confluence evidence.
- A valid but not setup-associated market concept.

### LOW

Examples:

- Minor swing points.
- Unqualified FVGs.
- Ordinary observations.
- Historical concepts with limited current relevance.
- Unqualified liquidity clusters.

Importance must be determined from:

- Concept validity.
- Lifecycle.
- Relationship to an active setup.
- Strategy qualification.
- Market structure.
- Timeframe relevance.
- Invalidation status.
- Evidence quality.

Visual prominence alone must never determine importance.

An annotation must not be labelled CRITICAL simply because it is visually prominent.

---

## 9. Setup Association

Annotations may be associated with one or more strategy setups.

A setup record and an annotation record are separate entities.

A setup may reference:

- Primary methodology.
- Setup direction.
- Symbol and timeframe.
- Qualification status.
- Entry conditions.
- Invalidation conditions.
- Supporting evidence.
- Related annotations.
- Setup expiry conditions.

Annotation setup relevance should distinguish:

- NONE — No known relationship to a qualified setup.
- SUPPORTING — Provides relevant supporting evidence.
- PRIMARY — Directly represents a primary setup component.
- INVALIDATION — Represents a setup invalidation level or condition.

An annotation must not become PRIMARY merely because it is visually close to the current price.

The strategy responsible for the setup must establish its relevance.

A detected concept must never automatically create a setup.

---

## 10. Chart Display Modes

The chart must separate analytical detection from visual presentation.

Two principal modes are required.

### 10.1 Setup-Focused Mode — Default

This is the default chart display.

Its purpose is to keep the chart clear and make relevant trading information easier to understand.

Prioritise displaying:

- Qualified or active setup zones.
- Relevant entry areas.
- Confirmed analytical entry markers.
- Stop-loss and take-profit levels only when supported by a validated setup and risk rules.
- Essential supporting market structure.
- Important invalidation levels.
- High-quality supporting concepts directly related to an active setup.

Avoid displaying by default:

- Fully mitigated FVGs that no longer matter to an active setup.
- Minor swing points.
- Unqualified liquidity clusters.
- Concepts unrelated to an active setup.
- Repetitive or low-importance observations.
- Historical concepts with no current analytical relevance.

When no qualified setup exists, the chart should remain clean.

The absence of a visible setup must not mean the detection engine has stopped working.

### 10.2 Advanced Analysis Mode

This mode is optional.

It should allow the user to inspect the broader analytical picture.

It may display:

- All valid detected concepts.
- Historical FVGs and lifecycle information.
- Equal-high and equal-low clusters.
- Additional swing points.
- Supporting BOS and CHoCH events.
- Unqualified liquidity observations.
- Other valid strategy detections.
- Historical and invalidated concepts, clearly distinguished.

Advanced mode must not convert unqualified concepts into qualified setups.

### 10.3 Independent category controls

Where practical, users should be able to show or hide categories independently.

Examples:

- Structure.
- Liquidity.
- FVGs.
- Order Blocks.
- CRT.
- Trendlines.
- Candlestick concepts.
- Setup and risk levels.

User display preferences must never modify the underlying analysis results.

---

## 11. Display Filtering Rules

The display engine must evaluate annotations using a consistent priority process.

Recommended order:

1. Validate annotation integrity.
2. Check symbol and timeframe relevance.
3. Check market-data freshness.
4. Check concept lifecycle.
5. Check setup association.
6. Check importance.
7. Apply the selected display mode.
8. Apply user category preferences.
9. Resolve duplicate or overlapping visual representations.
10. Render the remaining annotations.

### Setup-Focused Mode filtering

An annotation should normally be displayed when:

- It belongs to an active qualified setup.
- It is a relevant primary setup component.
- It is essential supporting evidence.
- It identifies a critical invalidation level.
- It represents a confirmed analytical entry or an associated risk level.

Other annotations should remain available internally but hidden from the default chart.

### Advanced Analysis filtering

Advanced mode may display all valid detections, subject to:

- Valid coordinates.
- Correct symbol and timeframe.
- Correct lifecycle.
- Accurate historical timestamps.
- Clear distinction between fresh and stale information.

No display filter may suppress a critical invalidation warning for an active setup.

---

## 12. Shared Concepts and Duplicate Handling

A concept may be recognised by more than one strategy.

For example, an FVG may be recognised by both SMC and ICT.

The system should:

- Preserve one underlying market-event identity where both strategies refer to the same event.
- Preserve each strategy's independent interpretation and qualification.
- Avoid duplicate visual overlays.
- Maintain links to all relevant strategies.
- Avoid counting shared evidence as multiple independent confirmations.

A shared concept must not force two strategies to have identical qualification rules.

Duplicate visual suppression must not remove independent strategy evidence.

---

## 13. Chart Interaction

Every visible annotation should be selectable.

When selected, the chart should display:

- Concept name.
- Currency pair.
- Detection timeframe.
- Direction.
- Current lifecycle status.
- Importance classification.
- Price boundaries or relevant price level.
- Detection explanation.
- Qualification explanation, where applicable.
- Supporting evidence.
- Relevant strategy associations.
- Related setup identity, where applicable.
- Mitigation or invalidation information.
- Data freshness status.

The explanation must describe why the system identified the concept.

It must not claim that institutional orders were directly observed.

---

## 14. Visual Presentation

The chart must distinguish:

1. Detected concepts.
2. Candidate concepts.
3. Qualified concepts.
4. Mitigated or invalidated concepts.
5. Confirmed analytical entries.
6. Open paper-trade positions.

Use distinct styles for different annotation geometries and statuses.

Visual presentation should communicate importance without overwhelming the candlestick chart.

Requirements:

- Avoid excessive overlapping labels.
- Avoid unnecessary repeated price labels.
- Use readable mobile-sized labels.
- Keep entry and invalidation levels distinguishable.
- Make historical or stale annotations visually different from fresh annotations.
- Ensure hidden annotations do not occupy chart space.
- Preserve the ability to inspect annotation details.

Colour alone must not be the only method used to distinguish important statuses.

---

## 15. Offline and Stale-Data Behaviour

The annotation system must explicitly support disconnected and stale-data states.

### 15.1 Historical annotation retention

When MT5 disconnects:

- Previously validated historical candles may remain visible.
- Historical annotations may remain visible if their coordinates and lifecycle are valid.
- Their original detection timestamps must be retained.
- They must be labelled as historical or stale.
- They must not be presented as fresh setup confirmation.

### 15.2 Freshness requirements

Every annotation must be interpreted in relation to its source market data.

The system must distinguish:

- FRESH — Supported by sufficiently fresh and verified market data.
- STALE — Based on previously received data that is no longer sufficiently current.
- UNKNOWN — Freshness cannot be established.

Freshness must not be determined only by the time an annotation was last rendered.

### 15.3 Disconnection behaviour

When live data is unavailable:

- Do not invent new candle timestamps.
- Do not invent new price updates.
- Do not confirm a new entry using stale data.
- Do not silently treat old analysis as a current opportunity.
- Retain historical information where safe.
- Display the connection and data freshness state clearly.

### 15.4 Annotation disappearance

The chart should not unnecessarily erase valid historical annotations merely because the live connection is lost.

However, retaining an annotation must not imply that the underlying setup remains active.

The annotation lifecycle must be evaluated using available verified information.

### 15.5 Signal protection

A stale annotation must never independently trigger:

- A fresh BUY decision.
- A fresh SELL decision.
- A confirmed analytical entry.
- An automated paper-trade opening.

The central analysis and risk systems must enforce these restrictions.

The chart engine is responsible for presentation, not final trade eligibility.

---

## 16. Analysis Engine Integration

Strategy modules may return an optional `annotations` array alongside their existing outputs.

Context-only modules are not required to return annotations.

The common analysis engine must:

- Validate annotation objects.
- Reject invalid coordinates and unsupported geometry.
- Preserve source strategy identity.
- Validate required fields.
- Preserve setup and evidence associations.
- Preserve lifecycle and importance information.
- Prevent invalid annotations from reaching the chart.
- Preserve existing evidence, levels, invalidation and market-context interfaces.

The analysis controller must publish validated annotations through the analysis update event.

The chart engine must consume the validated annotation collection without directly depending on individual strategy modules.

Display filtering should occur separately from strategy detection and evidence aggregation.

The chart engine must not modify strategy qualification results.

---

## 17. Paper Trading Integration

Annotations and paper trades must remain separate entities.

A qualified setup may reference its supporting annotations.

A confirmed analytical entry may display an entry marker.

A paper-trade position may then reference the setup and its entry annotation after the paper engine successfully records the simulated position.

The system must not create a paper trade merely because:

- An annotation was detected.
- A concept was qualified.
- A chart marking became visible.

Each setup and paper trade must retain its own unique identity.

---

## 18. Reliability and Safety

- No fabricated price coordinates.
- No annotations from invalid candle data.
- No future-candle information when evaluating historical events.
- No stale data presented as current confirmation.
- No automatic BUY or SELL decision from a chart marking.
- No duplicate paper-trade records from repeated analysis updates.
- No claim of direct institutional order visibility.
- No silent deletion of invalidated historical concepts.
- No loss of analytical evidence due to display filtering.
- No fresh entry confirmation while required market data is stale.
- No assumption that visual importance equals analytical importance.

Historical testing must verify concept detection and lifecycle transitions before the system relies on them for trading assessments.

---

## 19. Implementation Order

### Phase 1 — Shared annotation contract

- Establish the common data format.
- Define geometry and lifecycle validation.
- Define importance classification.
- Define setup associations.
- Preserve existing engine interfaces.

### Phase 2 — Chart rendering foundation

- Support lines, zones, markers, ranges and trendlines.
- Add selectable annotations.
- Add annotation details.
- Maintain mobile readability.

### Phase 3 — SMC annotations

- Swing highs and lows.
- BOS and CHoCH.
- Equal highs and lows.
- Liquidity sweeps.
- FVGs and mitigation states.
- Order Block candidates and qualification states.

### Phase 4 — Additional strategy annotations

- ICT concepts.
- CRT ranges and reference candles.
- Trendlines.
- Candlestick concepts.
- Other supported methodologies.

### Phase 5 — Setup-focused display

- Separate detection from display.
- Implement importance assessment.
- Implement setup-focused default filtering.
- Implement Advanced Analysis mode.
- Add independent annotation category controls.
- Prevent duplicate visual overlays.

### Phase 6 — Offline and stale-data handling

- Retain valid historical annotations.
- Distinguish stale from fresh annotations.
- Investigate annotation disappearance after disconnection.
- Prevent stale annotations from creating fresh signals.
- Verify behaviour across all supported timeframes.

### Phase 7 — Strategy and paper-trade linking

- Link concepts to strategy explanations.
- Link qualified setups to chart annotations.
- Link confirmed entries to paper trades.
- Preserve historical records.

### Phase 8 — Historical validation

- Test across EURUSD M5, M15, H1, H4 and D1.
- Check detection accuracy and lifecycle transitions.
- Check duplicate handling.
- Check chart readability on mobile.
- Verify that no annotation creates an unsupported trading signal.
- Verify display filtering does not change analytical detection.

---

## 20. Final Principle

Every strategy should communicate what it recognises through one shared chart annotation system.

TensoFx must preserve all valid analytical evidence while displaying only what is relevant to the selected chart mode.

The default chart should prioritise qualified setups, relevant supporting evidence and important risk levels.

Advanced Analysis mode should allow inspection of the broader market evidence.

Historical and stale information must remain distinguishable from fresh market information.

Most importantly, a detected concept is not a qualified setup, a qualified setup is not a confirmed entry, and a confirmed analytical entry is not a guarantee of profit.
