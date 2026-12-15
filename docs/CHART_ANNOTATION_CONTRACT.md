# TensoFx — Chart Annotation Contract

**Status:** Updated foundation specification — pending implementation and runtime verification  
**Purpose:** Standardise how independent strategy engines detect, qualify, associate, prioritise and publish chart annotations while keeping the chart clean and protecting against stale-data signals.

---

## 1. Objective

TensoFx must identify valid price-action concepts and make relevant information available to its analysis system and chart.

Supported concept families include:

- Fair Value Gaps (FVG).
- Order Blocks (OB).
- Break of Structure (BOS) and Change of Character (CHoCH).
- Swing highs and lows.
- Equal highs and equal lows.
- Liquidity pools and liquidity sweeps.
- CRT reference candle ranges.
- Trendlines and trendline breaks.
- Candlestick concepts and other concepts supported by future strategy engines.

Each strategy detects and qualifies concepts according to its own methodology. All strategies communicate through one shared annotation contract.

The chart uses one intelligent, setup-focused display. It must not become a catalogue of every concept detected in historical candles.

## 2. Core principles

1. A detected concept is not automatically a trading setup.
2. A concept may exist while its strategy setup is still FORMING.
3. Each strategy qualifies its own setup independently.
4. Supporting concepts are not mandatory unless the primary methodology requires them.
5. The same market event must not be drawn repeatedly merely because multiple strategies recognise it.
6. Annotations must be based on verified broker candle data.
7. Historical findings must not be presented as live confirmation.
8. Every annotation must be traceable to its source strategy, symbol, timeframe and evidence.
9. Missing or uncertain evidence remains UNKNOWN; it must not be invented.
10. An annotation must never independently generate a BUY or SELL decision.
11. Display filtering must never delete, weaken or alter underlying analytical evidence.
12. A hidden annotation remains available to the analysis system while valid.
13. A qualified setup is not automatically a confirmed entry.
14. A confirmed analytical entry is not a guarantee of profit.
15. Stale data must never qualify a fresh entry or open a paper trade.

## 3. Separate detection, evidence, qualification and display

### Stage A — Concept detection

A strategy identifies a concept using its own rules. Examples include detecting an FVG, EQH/EQL cluster, confirmed BOS or trendline. Detection alone does not establish trade relevance.

### Stage B — Evidence retention

Valid concepts and their supporting evidence remain available to the analysis system. Preserve source strategy, symbol, timeframe, original candle references, price coordinates, detection timestamp, lifecycle, explanation and invalidation conditions.

The current chart flow should maintain a bounded active annotation collection and replace/update it when a new valid analysis result arrives. It must not append another copy on every analysis cycle. Historical candle data may be used to recompute concepts. A permanent annotation archive is not required by this contract and must not be introduced without a separately approved retention design.

### Stage C — Setup qualification

The responsible strategy determines whether its own setup requirements are met. Supported setup states include FORMING, QUALIFIED, INVALIDATED and EXPIRED. Exact qualification rules belong to that strategy.

### Stage D — Relevance and importance

The system determines whether an annotation is directly relevant to an active setup, supports it, invalidates it or has no known relationship. Importance reflects analytical value, not visual prominence.

### Stage E — Intelligent chart visibility

The chart displays only valid, relevant annotations selected by the single default display policy in this contract. Visibility is a presentation decision and must not modify strategy results.

## 4. Supported geometry

| Geometry | Intended use |
|---|---|
| LINE | BOS levels, swing levels and liquidity levels |
| ZONE | FVGs, Order Blocks and supply/demand areas |
| MARKER | Sweeps, structure events and important candle events |
| RANGE | CRT reference candle ranges and defined trading ranges |
| TRENDLINE | Detected trendlines and their breaks |

Each geometry must provide the coordinates needed to render it. Invalid or incomplete coordinates must be rejected rather than guessed.

## 5. Common annotation object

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

### Part 2 of 3

```markdown
## 9. Setup association

A setup record and an annotation record are separate entities. A setup may reference its primary methodology, direction, symbol, timeframe, qualification status, entry conditions, invalidation conditions, supporting evidence, related annotations and expiry conditions.

Setup relevance values:

- NONE — No established relationship to an active setup.
- SUPPORTING — Provides relevant supporting evidence.
- PRIMARY — Directly represents a primary setup component.
- INVALIDATION — Represents a setup invalidation level or condition.

The strategy responsible for the setup must establish this relationship. Proximity to current price is not sufficient. Associations must use stable setup IDs and explicit evidence/concept relationships; unreliable label matching or guessed relationships must not be used. If a relationship cannot be established, retain the annotation as unassociated and keep it hidden from the default chart.

An annotation must not automatically create a setup. A detected concept must not be promoted to PRIMARY merely to make it visible.

## 10. Single intelligent chart display

There is one user-facing annotation display policy: **Intelligent Setup-Focused Display**. There is no Advanced Analysis mode or mode selector in the interface.

The display policy prioritises:

- Relevant components of active qualified setups.
- Primary setup zones and levels.
- Essential supporting evidence directly associated with an active setup.
- Critical invalidation levels.
- Confirmed analytical entry markers, only after entry conditions are actually confirmed.
- Stop-loss and take-profit levels only when supported by a validated setup and the risk system.

The display policy normally hides:

- Unqualified concepts not relevant to an active setup.
- Concepts unrelated to an active setup.
- Fully mitigated or invalidated zones that no longer affect an active setup.
- Minor swings and low-importance observations.
- Repetitive or overlapping labels.
- Historical concepts with no current analytical relevance.

When no qualified setup exists, the chart should remain clean. A clean chart does not mean detection has stopped; the evidence remains available internally.

Independent category preferences may be offered later for Structure, Liquidity, FVG, Order Blocks, CRT, Trendlines, Candlestick concepts and Setup/Risk levels. These are optional presentation preferences, not separate analysis modes. No preference may hide a critical invalidation warning for an active setup or modify analytical evidence.

## 11. Display filtering sequence

Apply the following sequence before rendering:

1. Validate annotation integrity and coordinates.
2. Match the active symbol and chart timeframe according to explicit timeframe relevance rules.
3. Evaluate market-data freshness.
4. Evaluate lifecycle and invalidation.
5. Establish setup association using stable IDs/evidence relationships.
6. Evaluate importance and relevance.
7. Apply the single intelligent setup-focused policy.
8. Apply optional category preferences, without suppressing critical risk information.
9. Resolve duplicates and overlapping representations.
10. Render the remaining annotations.

Normally display an annotation only when it is part of an active qualified setup, is an essential supporting component, represents a critical invalidation condition, or is a confirmed entry/risk level associated with that setup. A FORMING setup may be shown only when the strategy explicitly identifies a relevant primary component and the interface clearly distinguishes it from a qualified setup; it must not be presented as an actionable signal.

No filter may change a setup's qualification state or suppress an invalidation event from the central analysis/risk system. The chart is a presentation layer, not the final trade-eligibility authority.

## 12. Shared concepts and duplicate handling

A market event may be recognised by multiple strategies. For example, SMC and ICT may both identify an imbalance in the same price region.

The system should:

- Preserve one underlying market-event identity when records refer to the same event.
- Preserve each strategy's independent interpretation and qualification.
- Avoid duplicate visual overlays.
- Retain links to all relevant strategies and evidence.
- Avoid counting shared evidence as multiple independent confirmations.

Visual deduplication must not remove independent strategy evidence or force strategies to use identical qualification rules. Similar price coordinates alone are not enough to merge unrelated events.

## 13. Annotation interaction and explanation

Every visible annotation should be selectable. Its details should include, where available:

- Concept name and identity.
- Symbol and detection timeframe.
- Direction and lifecycle.
- Importance and setup relevance.
- Price boundaries or relevant level.
- Detection explanation.
- Qualification explanation, where applicable.
- Supporting evidence and source candle references.
- Related strategies and setup identity.
- Mitigation or invalidation information.
- Market-data freshness and source timestamp.

Explanations must describe what price data supports the finding. They must not claim that institutional orders were directly observed.

## 14. Visual presentation

The chart must distinguish detected/candidate concepts, qualified concepts, mitigated or invalidated concepts, confirmed analytical entries and open paper-trade positions.

Requirements:

- Avoid excessive overlapping labels and repeated price labels.
- Use readable mobile-sized labels.
- Keep entry and invalidation levels distinguishable.
- Make stale/historical annotations visually different from fresh annotations.
- Hidden annotations must not occupy chart space.
- Preserve annotation details for inspection.
- Colour alone must not be the only way to distinguish status.
- Do not use chart clutter as a substitute for useful analysis.
## 15. Offline and stale-data behaviour

### 15.1 Freshness states

Every annotation must be interpreted against its source market data:

- FRESH — Supported by sufficiently current, verified market data.
- STALE — Based on previously received data that is no longer sufficiently current.
- UNKNOWN — Freshness cannot be established.

Freshness must not be determined from the time an annotation was rendered or replayed. Preserve the original source timestamp.

### 15.2 When live data is lost

- Retain validated historical candles and their original timestamps.
- Retain previously validated annotations when their coordinates and known lifecycle remain safe to display.
- Mark retained annotations internally as STALE or UNKNOWN as appropriate and render them with a clear historical/stale distinction.
- Do not invent candles, prices, timestamps or lifecycle transitions.
- Do not silently treat old analysis as a current opportunity.
- Do not confirm a new entry from stale or unknown-freshness data.
- Keep the application's connection and freshness indicators consistent.

The chart must not unnecessarily erase valid historical annotations merely because MT5 disconnects. However, retaining an annotation does not prove that its setup remains active. If safe historical rendering cannot be established, hide it rather than presenting it as current.

### 15.3 Signal and paper-trading protection

STALE or UNKNOWN market data must never independently trigger:

- A fresh BUY or SELL decision.
- A confirmed analytical entry.
- A new automated paper-trade opening.

The central analysis and risk systems must enforce these restrictions. The chart engine is responsible for presentation, not final trade eligibility. A connection event must not itself create fresh analysis or refresh annotation timestamps.

## 16. Analysis-engine and chart integration

Strategy modules may return an optional `annotations` array alongside existing outputs. Context-only modules are not required to return annotations.

The common analysis engine must:

- Validate annotation objects and coordinates.
- Reject unsupported geometry and malformed records.
- Preserve source strategy identity and all valid metadata.
- Preserve setup, evidence, lifecycle, importance and freshness associations.
- Avoid stripping fields required by the display controller.
- Preserve existing evidence, levels, invalidation and market-context interfaces.
- Publish only validated annotations through the analysis update event.

The analysis controller must:

- Keep the latest valid fresh analysis separate from stale retained analysis.
- Replace/update the active annotation collection on a new valid analysis result rather than append duplicates on every cycle.
- Retain the last known valid annotations on disconnect when safe.
- Never relabel old annotations as fresh merely because they are re-rendered.
- Match symbol and timeframe before publishing annotations to the active chart.

The chart engine must consume the validated annotation collection without directly depending on individual strategy modules. It must replace its displayed collection when given a new collection, and must not independently qualify setups or create signals.

## 17. Paper-trading integration

Annotations and paper trades are separate entities. A qualified setup may reference supporting annotations. A confirmed analytical entry may display an entry marker. A paper position may reference the setup and entry annotation only after the paper engine successfully records the simulated position.

A paper trade must not be created merely because a concept was detected, a setup was qualified, or a marking became visible. Repeated analysis updates must not create duplicate paper trades. Each setup and paper trade must retain its own stable identity.

## 18. Reliability and safety requirements

- No fabricated price coordinates or candle references.
- No annotations from invalid market data.
- No future-candle information when evaluating historical events.
- No stale data presented as current confirmation.
- No BUY/SELL decision from a chart marking alone.
- No duplicate paper-trade records from repeated analysis updates.
- No claim of direct institutional order visibility.
- No silent deletion of invalidated historical concepts.
- No loss of analytical evidence due to display filtering.
- No fresh entry confirmation while required market data is stale or unknown.
- No assumption that visual importance equals analytical importance.
- No unbounded accumulation of duplicate active annotations.

Historical testing must validate concept detection and lifecycle transitions before the system relies on them for trading assessments.

## 19. Implementation order

### Phase 1 — Shared contract and validation

- Establish the common annotation format.
- Validate geometry, lifecycle, importance and freshness.
- Preserve metadata through normalisation.
- Preserve existing engine interfaces.

### Phase 2 — Chart rendering foundation

- Support LINE, ZONE, MARKER, RANGE and TRENDLINE.
- Add selectable annotation details.
- Maintain mobile readability.

### Phase 3 — SMC annotation integration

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
- Other independently supported methodologies.

### Phase 5 — Intelligent setup-focused display

- Separate detection from visibility.
- Implement importance and setup relevance.
- Establish stable setup-to-annotation associations.
- Display only relevant setup components and critical risk information.
- Resolve duplicate overlays.
- Do not add an Advanced Analysis mode.

### Phase 6 — Offline and stale-data handling

- Retain safe historical annotations.
- Distinguish stale from fresh data.
- Investigate annotation disappearance after disconnection.
- Prevent stale data from confirming entries or opening paper trades.
- Verify behaviour across all supported timeframes.

### Phase 7 — Strategy and paper-trade linking

- Link concepts to strategy explanations.
- Link qualified setups to annotations.
- Link confirmed entries to paper trades only after successful paper execution.

### Phase 8 — Historical and runtime validation

- Test EURUSD M5, M15, H1, H4 and D1.
- Validate detection accuracy and lifecycle transitions.
- Test duplicate handling and bounded active collections.
- Test connected, disconnected and reconnecting states.
- Check mobile chart readability.
- Confirm display filtering never changes analytical detection or qualification.
- Confirm stale data cannot create a fresh signal or paper trade.

## 20. Final principle

Every strategy communicates its independently derived findings through one shared annotation system. TensoFx preserves valid analytical evidence internally while its single intelligent chart display presents only relevant setup components and important risk information. Historical and stale information remains distinguishable from fresh market information.

A detected concept is not a qualified setup; a qualified setup is not a confirmed entry; and a confirmed analytical entry is not a guarantee of profit.
