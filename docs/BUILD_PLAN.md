
# TensoFx V3 — Development Plan

## 1. Project Vision

TensoFx is a mobile-first Forex trading intelligence assistant for TemplerFX MT5.

Its purpose is to analyse market conditions, recognise developing trading methodologies, identify potential opportunities, explain the supporting evidence and evaluate trading risk.

The system must adapt to market conditions instead of forcing a predetermined strategy onto the market.

Initial instrument: EURUSD.

Supported timeframes:
- M5
- M15
- H1
- H4
- D1

## 2. Core Application Modules

1. Home dashboard
2. Markets and currency scanner
3. AI trading analyst
4. Trading signals
5. Paper trading
6. User profile and preferences

## 3. Adaptive Strategy Recognition Architecture

TensoFx will use an adaptive, market-driven analytical architecture.

The system will automatically identify which trading strategy or methodology is developing under the current market conditions.

The user will not be required to select a strategy before analysis.

Not every strategy will be available in every market condition. The system must recognise when a methodology is applicable, unavailable, developing, qualified or invalidated.

### 3.1 Market Condition Recognition

The system first examines the available market data to understand the current environment.

Relevant conditions include:
- Trending markets.
- Ranging markets.
- Market structure.
- Volatility.
- Liquidity behaviour.
- Price displacement.
- Retracements.
- Trading sessions.
- Higher-timeframe context.

Market condition recognition provides context for strategy identification. It does not independently force a trading signal.

### 3.2 Independent Strategy Engines

Each strategy must be developed as an independent analytical engine.

Planned strategies:

1. Smart Money Concepts (SMC).
2. Inner Circle Trader (ICT).
3. Candle Range Theory (CRT).
4. Trendline strategy.
5. Candlestick strategy.
6. Volume and volatility analysis.
7. Session and news analysis.

Each strategy must contain its own methodology, conditions, validation rules and invalidation criteria.

A strategy must be capable of identifying and qualifying its own BUY or SELL opportunity without requiring other strategies to agree.

Supporting strategies are not mandatory conditions for primary strategy validity.

### 3.3 Strategy Availability and Lifecycle

Each strategy should report an appropriate state:

- UNAVAILABLE — Required market conditions or data are absent.
- FORMING — Initial conditions suggest that a setup may be developing.
- QUALIFIED — The strategy's complete setup requirements are satisfied.
- INVALIDATED — Its required conditions have failed.
- EXPIRED — The opportunity is no longer valid because its time or price conditions have passed.

The system may recognise several strategies simultaneously.

It must not force a single strategy to exist when the market does not provide sufficient evidence.

### 3.4 Primary Strategy Identification

When one or more strategies qualify, the adaptive recognition engine identifies the primary strategy or strategies behind the developing opportunities.

The primary strategy is responsible for establishing its own trading direction and setup validity.

For every qualified opportunity, the system should preserve:

- Strategy identity.
- Direction: BUY or SELL.
- Setup conditions.
- Entry conditions.
- Relevant market structure.
- Supporting evidence.
- Invalidation conditions.
- Relevant price levels.
- Timeframe context.
- Setup lifecycle state.

A strategy may be primary even when other strategies are unavailable.

## 4. Supporting Evidence and Cross-Strategy Confluence

Supporting strategies and analytical components strengthen or weaken the assessment of an identified opportunity.

They must not ordinarily prevent an independently qualified primary strategy from producing an opportunity.

### 4.1 Supporting Evidence

Examples include:

- ICT Fair Value Gap supporting an SMC setup.
- Candlestick rejection supporting an SMC entry.
- Trendline confluence supporting an ICT setup.
- CRT range behaviour supporting a directional setup.
- Higher-timeframe structure supporting a lower-timeframe opportunity.

The system must assess whether supporting evidence is relevant to the primary setup.

### 4.2 Evidence Independence

The same underlying market event must not be counted repeatedly as independent confirmation.

For example, an FVG recognised by both SMC and ICT may represent one underlying price event.

The evaluator should distinguish:
- Independent confirmation.
- Shared or overlapping evidence.
- Contextual agreement.
- Contradictory evidence.

### 4.3 Supporting Evidence Rules

- No supporting strategy is required for primary strategy validity.
- Supporting evidence may increase or decrease the opportunity's assessed strength.
- Missing supporting evidence must not automatically invalidate a setup.
- Contradictory evidence must be reported and assessed.
- Ordinary disagreement must not automatically veto the primary strategy.
- Critical invalidation and risk conditions remain mandatory.

## 5. Signal Classification

TensoFx must distinguish setup development, setup strength and entry readiness.

### 5.1 Potential BUY / SELL

A primary strategy has independently qualified its setup, but supporting confluence may be limited or incomplete.

This represents a valid strategy-level opportunity, not necessarily an executable entry.

### 5.2 Strong Potential BUY / SELL

A qualified primary strategy receives meaningful additional confirmation from relevant and sufficiently independent supporting evidence.

The strength assessment must consider evidence quality, relevance, independence and conflicts rather than simply counting the number of strategies.

### 5.3 Confirmed BUY / SELL

The primary strategy's required entry trigger has occurred, its setup remains valid and all mandatory risk and execution checks have passed.

Confirmation refers to the satisfaction of defined analytical and entry rules. It does not guarantee a profitable trade.

### 5.4 WAIT

WAIT is required when:
- No strategy has qualified.
- The setup is still forming.
- Required entry conditions have not occurred.
- Market data is stale or unreliable.
- The opportunity has expired.
- Critical invalidation or risk restrictions prevent entry.
- Conflicting qualified opportunities cannot be safely resolved.

## 6. Confluence and Final Evaluation Engine

The central evaluator receives structured outputs from the independent strategy engines.

It is responsible for:

1. Evaluating primary strategy validity.
2. Assessing supporting evidence.
3. Identifying overlapping evidence.
4. Measuring agreement and disagreement.
5. Checking critical invalidation conditions.
6. Evaluating entry readiness.
7. Applying risk-management rules.
8. Producing an explainable final decision.

A simple majority-voting system must not be used.

A strategy with a valid setup must not be rejected merely because other strategies are unavailable or do not agree.

### Critical restrictions

The following may prevent an order:

- Primary strategy invalidation.
- Failed mandatory entry conditions.
- Expired opportunity.
- Stale or unreliable market data.
- Invalid stop-loss or position sizing.
- Violation of mandatory risk restrictions.

Ordinary supporting-strategy disagreement should reduce confidence or produce a warning, not automatically invalidate the primary setup.

## 7. Confidence and Evidence Assessment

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

The system must distinguish:

- Setup validity.
- Supporting strength.
- Entry readiness.
- Execution eligibility.

These are separate properties.

A strong potential opportunity is not automatically an executable trade.

Confidence thresholds must be established and validated through historical testing before being used for live-facing signal classifications.

## 8. Independent Strategy Modules

Each strategy module must return structured analytical information.

Expected output categories:

- Strategy identity.
- Strategy availability and lifecycle state.
- Directional bias.
- Setup validity.
- Entry requirements.
- Entry trigger status.
- Evidence.
- Relevant levels.
- Invalidation.
- Timeframe context.
- Explanatory notes.

Strategy modules must not independently bypass the central risk evaluator.

### Planned modules

| Module | Main responsibility |
|---|---|
| Market Context | Trend, structure, volatility and market environment |
| SMC | Structure, liquidity, FVG, order blocks and related concepts |
| ICT | ICT methodology and PD arrays |
| CRT | Candle range framework and confirmation |
| Trendline | Trendlines, breaks, retests and confluence |
| Candlestick | Contextual candle patterns and price rejection |
| Volume & Volatility | Tick-volume activity and volatility |
| Session & News | Trading sessions and economic-event context |

Concepts that are shared between methodologies should be detected and represented consistently where practical, while retaining each strategy's own interpretation and qualification rules.

## 9. Risk Management and Entry Validation

The risk evaluator is separate from strategy recognition.

It must assess:

- Entry price.
- Stop-loss.
- Take-profit.
- Risk-to-reward.
- Position size.
- Broker minimum lot size.
- Spread.
- Available balance.
- Daily loss restrictions.
- Existing exposure.
- Duplicate opportunities.

A strategy may qualify a setup while the risk evaluator still returns WAIT.

The system must never remove risk restrictions merely to increase signal frequency.

## 10. Market Data and Technical Development

- MT5 read-only data bridge.
- Live broker prices and spreads.
- Historical candlestick data.
- Candlestick charts.
- EMA 20, 50 and 200.
- BOS and CHoCH.
- CRT analysis.
- Support and resistance.
- Technical and fundamental analysis.
- Economic calendar and news impact.
- Risk management.
- Paper trading and trade journal.

All analysis must use verified broker data.

Stale, incomplete or inconsistent market data must be identified before strategy evaluation.

Forex tick volume must not be represented as total global traded volume.

## 11. Paper Trading

Paper trading must consume the final evaluator's eligible opportunities.

It should record:
- Primary strategy.
- Direction.
- Supporting strategies.
- Supporting evidence.
- Entry and exit prices.
- Stop-loss and take-profit.
- Risk and position size.
- Trade outcome.
- Setup classification.
- Market conditions.

Performance reporting should allow comparison of:

- Individual strategy performance.
- Strategy combinations.
- Strong Potential versus Potential setups.
- Timeframe performance.
- Market-condition performance.
- Risk and drawdown.

The system must use historical testing and paper trading to determine whether additional confluence actually improves results.

Paper trading must never place real orders.

## 12. News and Fundamental Analysis

The news module should:

- Retrieve reliable economic-calendar information.
- Identify affected currencies.
- Classify expected directional impact where evidence supports it.
- Identify high-impact events.
- Distinguish expected impact from actual market reaction.
- Apply appropriate risk warnings.

News must not independently force a BUY or SELL decision.

## 13. Development Order

### Stage 1 — Architecture foundation
- Formalise the adaptive strategy recognition architecture.
- Define the strategy lifecycle.
- Define the independent strategy output contract.
- Define supporting evidence and overlap handling.
- Define the central evaluator's responsibilities.

### Stage 2 — Strategy implementation
- Integrate and validate SMC.
- Correct SMC structural and price-action logic.
- Implement ICT.
- Define and implement CRT.
- Implement Trendline analysis.
- Implement Candlestick analysis.
- Implement Volume and Volatility analysis.
- Implement Session and News analysis.

### Stage 3 — Adaptive recognition and confluence
- Identify available and developing strategies.
- Identify qualified primary opportunities.
- Activate relevant supporting analysis.
- Assess independent and overlapping evidence.
- Implement explainable confidence classification.
- Handle simultaneous and conflicting opportunities.

### Stage 4 — Entry and risk evaluation
- Implement entry-trigger validation.
- Implement invalidation checks.
- Integrate risk calculations.
- Enforce WAIT conditions.
- Validate final decisions.

### Stage 5 — Market-data verification
- Complete MT5 bridge integration checks.
- Perform historical EURUSD backfill.
- Verify all five timeframes.
- Validate candle continuity and OHLC.
- Confirm live data freshness.

### Stage 6 — Automated paper trading
- Connect eligible opportunities to paper trading.
- Implement simulated trade lifecycles.
- Add trade journaling and performance reporting.
- Compare independent strategies and combinations.

### Stage 7 — News and market intelligence
- Integrate reliable news and calendar information.
- Implement event-impact classification.
- Integrate session and event restrictions.

### Stage 8 — Separate MT5 DEMO execution
- Develop execution EA independently.
- Enforce DEMO-account verification.
- Implement risk safeguards.
- Verify order handling and reconciliation.

### Stage 9 — Forward testing
- Compare analytical and paper-trading results.
- Measure drawdown, spread and slippage.
- Evaluate strategy performance across market conditions.
- Validate reliability before considering further deployment.

## 14. Engineering and Safety Rules

- Never fabricate prices, candles, news or analytical evidence.
- Never force BUY or SELL.
- WAIT remains the default when requirements are not satisfied.
- Every strategy must be independently testable.
- Supporting strategies must not be mandatory for primary setup validity.
- Do not use simple majority voting.
- Do not double-count overlapping evidence.
- Never treat a potential setup as a confirmed entry.
- Never treat historical analysis as a live opportunity.
- Never use stale data as fresh market evidence.
- Never claim guaranteed profitability.
- Preserve existing authentication and database integrations.
- Keep market-data collection separate from order execution.
- Keep paper trading separate from real execution.
- Preserve existing application interfaces unless an approved redesign requires changes.
- Test integrations before declaring them complete.

## 15. Final Architectural Principle

TensoFx must adapt to the market rather than force the market into a predetermined strategy.

An independently qualified strategy can identify its own BUY or SELL opportunity.

Other strategies and analytical components provide additional evidence that may strengthen, contextualise or challenge that opportunity, but they are not mandatory for its validity.

The central evaluator is responsible for final entry readiness, invalidation and risk.

The system must remain transparent, explainable and conservative whenever evidence or data quality is insufficient.
