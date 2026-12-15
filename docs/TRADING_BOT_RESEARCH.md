TensoFx — Trading Bot Research and Architectural Direction

Project: TensoFx V3
Research date: 16 December 2026
Repository: tensonnthambo35-stack/TensoFx-V3
Broker: TemplerFX
Initial instrument: EURUSD
Backend: Cloudflare Workers
Execution platform: MetaTrader 5
Document status: Research foundation and architectural guidance

---

1. Purpose of This Research

The purpose of this research is to understand how automated Forex trading systems are designed, how they analyse markets, how they make trading decisions, how they execute orders and how their performance is validated.

The findings will guide the continued development of TensoFx.

The objective is not simply to create a bot that generates BUY and SELL signals. The objective is to develop a hybrid intelligent trading system capable of analysing financial markets, identifying valid opportunities, managing trading risks and executing trades autonomously when all required conditions are satisfied.

The system must be capable of operating while its owner is unavailable, including during working hours.

This requires reliable automation, continuous operation, execution monitoring and appropriate safeguards.

2. Research Findings: How Trading Bots Function

Automated trading systems are software applications programmed to analyse financial markets and perform trading operations according to defined rules.

In MetaTrader 5, automated trading robots are implemented as Expert Advisors (EAs) using MQL5.

An Expert Advisor can operate without continuous human intervention, provided the trading environment remains available and the necessary permissions are enabled.

A typical automated trading system consists of the following components:

1. Market Data Collection.
2. Market Analysis.
3. Strategy Recognition.
4. Decision and Evaluation.
5. Risk Management.
6. Order Execution.
7. Trade Monitoring.
8. Performance Evaluation.

These components must work together while maintaining clear separation of responsibilities.

Official reference:
https://www.mql5.com/en/docs/runtime/tradepermission

3. Types of Automated Trading Systems

3.1 Signal-Based Systems

These systems analyse financial markets and generate trading recommendations.

The trader remains responsible for executing the recommended trades.

3.2 Fully Automated Trading Systems

These systems analyse market data, identify opportunities, calculate position sizes and execute orders automatically.

They operate according to programmed rules without requiring manual approval for every trade.

MetaTrader Expert Advisors are an example of this approach.

3.3 Hybrid Intelligent Trading Systems

These systems combine independent analytical methodologies, automated decision-making, risk management, monitoring and execution.

They may also incorporate AI-assisted interpretation and explanations.

A hybrid architecture does not prevent full automation. It describes how the system is structured rather than requiring human intervention before every trade.

Architectural Decision for TensoFx

TensoFx will follow a hybrid architecture with autonomous trading capability.

The system must eventually be able to:

- Collect market data automatically.
- Recognise market conditions.
- Identify applicable trading methodologies.
- Evaluate independent trading opportunities.
- Determine entry readiness.
- Calculate position sizes.
- Validate risk restrictions.
- Execute eligible trades automatically.
- Monitor open positions.
- Record completed trades.
- Evaluate strategy performance.
- Report important system events and failures.

Human intervention will remain available for configuration, monitoring, maintenance and emergency shutdown.

4. Trading Bot Decision-Making Approaches

4.1 Rule-Based Systems

These systems use predefined conditions and logical instructions.

Examples include:

- Confirmed bullish structure is required for a particular bullish setup.
- A valid liquidity sweep must occur before a strategy advances.
- Required entry confirmation must be present.
- Risk restrictions must pass before execution.

Advantages:

- Transparent decision-making.
- Repeatable behaviour.
- Easier debugging.
- Independent testing.
- Clear invalidation conditions.

4.2 Indicator-Based Systems

These systems use mathematical indicators such as:

- Moving averages.
- RSI.
- MACD.
- ATR.
- Bollinger Bands.

Indicators can provide useful context, but should not automatically be treated as complete trading methodologies.

4.3 Machine-Learning Systems

Machine-learning systems use historical datasets to identify statistical relationships and classify or estimate future outcomes.

They require:

- Reliable historical data.
- Proper training datasets.
- Independent validation.
- Out-of-sample testing.
- Continuous performance monitoring.

Machine learning does not guarantee profitability.

4.4 AI-Assisted Systems

AI can assist with:

- Market explanations.
- News interpretation.
- Information classification.
- Analytical summaries.
- Pattern interpretation.
- Performance reporting.

However, AI-generated information must be validated before it is permitted to influence execution.

Recommended Approach

TensoFx should initially prioritise deterministic, rule-based trading methodologies.

AI should support analysis and explanations without replacing explicit strategy requirements, data validation or mandatory risk controls.

Machine learning may be considered later when sufficient reliable performance data is available.

5. Proposed TensoFx Architecture

The intended architecture consists of the following layers.

5.1 Market Data Layer

Responsible for receiving and validating broker market information.

Data includes:

- OHLC candles.
- Bid and ask prices.
- Spread.
- Tick volume.
- Candle timestamps.
- Data freshness.
- Historical market information.

The existing MT5 Bridge v3.10 provides the initial market-data connection.

The bridge is currently read-only and must remain separate from future order execution.

5.2 Market Context Engine

Responsible for identifying market conditions.

Examples:

- Bullish trends.
- Bearish trends.
- Ranging markets.
- Consolidation.
- Volatility expansion.
- Volatility contraction.
- Higher-timeframe context.

Market context must support strategy evaluation rather than independently forcing a trade.

5.3 Independent Strategy Engines

Each methodology must have its own rules and qualification requirements.

Planned methodologies:

1. Smart Money Concepts (SMC).
2. Inner Circle Trader (ICT).
3. Candle Range Theory (CRT).
4. Trendline strategy.
5. Candlestick strategy.
6. Volume and volatility analysis.
7. Session and news analysis.

Each strategy must independently determine:

- Whether an opportunity exists.
- Its direction.
- Its current lifecycle.
- Required conditions.
- Entry requirements.
- Supporting evidence.
- Invalidation.
- Expiry.

5.4 Central Decision Engine

Responsible for:

- Receiving strategy outputs.
- Identifying qualified opportunities.
- Selecting primary methodologies.
- Evaluating supporting evidence.
- Preventing duplicate evidence counting.
- Resolving conflicting opportunities.
- Assessing entry readiness.
- Producing BUY, SELL or WAIT decisions.

The system must not rely on simple majority voting.

5.5 Risk Management Engine

Responsible for:

- Position sizing.
- Stop-loss validation.
- Take-profit validation.
- Risk-to-reward calculations.
- Spread restrictions.
- Available margin.
- Maximum exposure.
- Daily loss restrictions.
- Duplicate trade prevention.
- Account protection.

Risk management must remain independent of strategy recognition.

5.6 Execution Engine

Responsible for translating eligible trading decisions into broker order requests.

It must support:

- Market orders where appropriate.
- Pending orders where appropriate.
- Stop-loss and take-profit placement.
- Order validation.
- Execution confirmation.
- Rejected-order handling.
- Duplicate-order protection.
- Position tracking.
- Emergency shutdown.

Execution must be separated from the existing read-only market-data bridge.

5.7 Monitoring and Performance Engine

Responsible for maintaining a complete trading record.

Information should include:

- Strategy identification.
- Setup identification.
- Entry and exit prices.
- Stop-loss and take-profit.
- Position size.
- Risk amount.
- Opening and closing timestamps.
- Trade outcome.
- Market conditions.
- Strategy performance.

6. Automated Trading Execution: MetaTrader 5

MetaTrader 5 provides the MQL5 programming environment for developing Expert Advisors.

Relevant technical functions include:

- "OnInit()" — initialisation.
- "OnTick()" — market tick events.
- "OnTradeTransaction()" — trade transaction events.
- "OrderCheck()" — trade request validation.
- "OrderSend()" — submission of trade requests.

Important implementation consideration:

A successful return from "OrderSend()" does not independently prove that the requested trade has been executed.

The execution result codes and subsequent trade transactions must be checked.

Official references:

https://www.mql5.com/en/docs/trading/ordersend

https://www.mql5.com/en/docs/runtime/tradepermission

https://www.mql5.com/en/docs/network/webrequest

7. Continuous Autonomous Operation

Autonomous trading requires an uninterrupted operating environment.

A trading robot cannot execute orders if its required MT5 environment is offline.

Possible operating arrangements include:

7.1 Personal Computer

MT5 and the Expert Advisor remain active on a computer.

This requires:

- Continuous power.
- Stable internet.
- Running MT5 terminal.
- Enabled automated trading.

7.2 Virtual Private Server

A VPS can host the MT5 terminal and Expert Advisors continuously.

This allows the trader's personal computer to be switched off.

7.3 MetaTrader Virtual Hosting

MetaTrader provides a virtual hosting service for round-the-clock operation.

The active trading environment can be migrated from the desktop terminal to the virtual platform.

The service may require payment. Broker-sponsored hosting may be available depending on the broker.

Official references:

https://www.metatrader5.com/en/terminal/help/virtual_hosting

https://www.metatrader5.com/en/trading-platform/vps

TensoFx Requirement

Continuous autonomous operation must be treated as a core architectural requirement.

Before live automation, the system must establish:

- Reliable connectivity.
- Execution environment availability.
- Data freshness.
- Trade-state reconciliation.
- Recovery after disconnection.
- Error monitoring.
- Emergency shutdown capability.

Hosting costs must be considered separately from the zero-budget development objective.

8. Cloudflare Infrastructure and Background Processing

Cloudflare Workers provides the existing backend foundation for TensoFx.

Cloudflare Queues can support asynchronous processing, message buffering, retries and communication between Workers.

Cloudflare Workflows can support durable multi-step processes that retain state and retry failed steps.

These services may be useful for:

- Background performance calculations.
- Notifications.
- Trade-record processing.
- Scheduled analysis tasks.
- Monitoring workflows.
- Recovery operations.

Important consideration:

Retries must not result in duplicate trades or duplicate financial records.

Execution-related operations must use unique identifiers and idempotency controls.

Queues and Workflows support application reliability, but they do not replace the MT5 broker execution environment.

Official references:

https://developers.cloudflare.com/workers/best-practices/

https://developers.cloudflare.com/queues/

https://developers.cloudflare.com/workflows/

https://developers.cloudflare.com/workflows/build/rules-of-workflows/

9. Trading Bot Testing and Validation

Historical profitability alone is insufficient evidence of a reliable trading system.

Testing must occur in several stages.

9.1 Backtesting

Evaluate trading methodologies using historical market data.

Measure:

- Win rate.
- Profit factor.
- Expectancy.
- Maximum drawdown.
- Average reward-to-risk.
- Consecutive losses.
- Trade frequency.

9.2 Out-of-Sample Testing

Use historical data that was not used to develop or optimise the strategy.

This helps identify strategies that only perform well on their development dataset.

9.3 Forward Paper Trading

Run the analysis system using incoming live market data while recording simulated trades.

No real money is involved.

9.4 DEMO Execution

Evaluate actual broker order handling using a demo account.

Test:

- Order submission.
- Execution confirmation.
- Spreads.
- Slippage.
- Requotes.
- Stop-loss handling.
- Take-profit handling.
- Disconnections.
- Recovery.

9.5 Forward Performance Evaluation

Compare expected and observed results across different market conditions.

No strategy should be considered validated merely because it produces profitable historical results.

Important Research Finding: Backtest Overfitting

Repeatedly adjusting strategy parameters against the same historical dataset can create misleadingly favourable results.

A strategy may perform well on its development data but poorly on unseen data.

Therefore, TensoFx must avoid excessive parameter optimisation and preserve independent testing datasets.

Research reference:

Bailey, D. H., Borwein, J. M., López de Prado, M., Salehipour, A., & Zhu, Q. J. (2016). Backtest overfitting in financial markets.

https://escholarship.org/uc/item/4hn4t174

10. Additional Capabilities Recommended for TensoFx

The following capabilities are recommended for consideration during development.

10.1 Market Regime Detection

Automatically classify the market as:

- Trending.
- Ranging.
- Consolidating.
- High volatility.
- Low volatility.

Use this information to contextualise applicable strategies.

10.2 Strategy Performance Intelligence

Maintain separate performance records for each methodology.

Evaluate performance according to:

- Market conditions.
- Trading sessions.
- Timeframes.
- Setup types.
- Risk-to-reward.
- Drawdown.

10.3 Trade Quality Assessment

Assess opportunities using:

- Setup validity.
- Evidence quality.
- Entry confirmation.
- Market context.
- Risk-to-reward.
- Data reliability.

Quality assessments must remain explainable and must not rely on arbitrary confidence scores.

10.4 Intelligent WAIT Mechanism

The system must recognise when conditions are unsuitable for trading.

Examples:

- Insufficient evidence.
- Incomplete entry confirmation.
- Stale market data.
- Excessive spread.
- Invalidated setups.
- Conflicting opportunities.
- Mandatory risk restrictions.

WAIT must remain a valid and expected outcome.

10.5 Automated Trading Journal

Every simulated and executed trade must be recorded.

The journal should support:

- Win rate.
- Profit factor.
- Expectancy.
- Maximum drawdown.
- Average reward-to-risk.
- Consecutive losses.
- Performance by strategy.
- Performance by session.
- Performance by market regime.

10.6 Execution Reliability

The execution system must provide:

- Duplicate-order prevention.
- Trade reconciliation.
- Order confirmation.
- Stop-loss verification.
- Position monitoring.
- Error logging.
- Connection monitoring.
- Emergency shutdown.

11. Recommended Development Direction

The research supports the following development sequence.

Stage 1 — Foundation Stability

- Verify historical market data.
- Resolve annotation integration issues.
- Complete the SMC audit.
- Verify analysis and strategy registration.
- Preserve stale-data safeguards.

Stage 2 — Analytical Intelligence

- Complete independent strategy modules.
- Establish consistent setup contracts.
- Improve market-regime recognition.
- Improve evidence aggregation.
- Complete entry-readiness evaluation.

Stage 3 — Testing Infrastructure

- Implement historical strategy validation.
- Establish out-of-sample datasets.
- Validate strategy lifecycle transitions.
- Measure performance independently.

Stage 4 — Automated Paper Trading

- Complete simulated trade lifecycles.
- Record trade outcomes.
- Implement performance reporting.
- Test duplicate prevention and risk restrictions.

Stage 5 — Autonomous DEMO Execution

- Develop a separate MT5 execution Expert Advisor.
- Verify DEMO account identity.
- Implement order validation.
- Implement execution reconciliation.
- Implement emergency shutdown.
- Test continuous operation.

Stage 6 — Forward Validation

- Evaluate performance over different market conditions.
- Monitor drawdown.
- Evaluate execution reliability.
- Review strategy-specific results.
- Verify risk controls.
- Establish evidence of operational reliability.

Real-money execution must remain outside the initial development scope until the required testing and validation have been completed.

12. Architectural Principles

TensoFx must follow these principles:

1. The market must determine which strategies become relevant.
2. Strategies must retain their independent methodologies.
3. The central evaluator must not rely on simple majority voting.
4. Supporting evidence must not be double-counted.
5. Detected concepts must not automatically become trading opportunities.
6. Qualified setups must not automatically become entries.
7. Entry confirmation must not bypass risk evaluation.
8. Stale data must never generate fresh trading confirmation.
9. WAIT must remain a valid decision.
10. Paper trading must remain separate from actual execution.
11. Market-data collection must remain separate from order execution.
12. Execution must be verified rather than assumed.
13. Autonomous operation must include monitoring and recovery.
14. Every trade must be traceable to its originating setup and evidence.
15. Strategy performance must be demonstrated through testing rather than assumed.

13. Research Sources

The following official and academic resources informed this document.

MetaTrader and MQL5

- MQL5 Trade Permission and Automated Trading:
  https://www.mql5.com/en/docs/runtime/tradepermission

- MQL5 Strategy Testing:
  https://www.mql5.com/en/docs/runtime/testing

- MQL5 OrderSend:
  https://www.mql5.com/en/docs/trading/ordersend

- MQL5 WebRequest:
  https://www.mql5.com/en/docs/network/webrequest

- MetaTrader 5 Strategy Tester:
  https://www.metatrader5.com/en/terminal/help/algotrading/testing

- MetaTrader 5 Virtual Hosting:
  https://www.metatrader5.com/en/terminal/help/virtual_hosting

Cloudflare

- Workers Best Practices:
  https://developers.cloudflare.com/workers/best-practices/

- Cloudflare Queues:
  https://developers.cloudflare.com/queues/

- Cloudflare Workflows:
  https://developers.cloudflare.com/workflows/

Academic Research

- Bailey et al. (2016), Backtest Overfitting in Financial Markets:
  https://escholarship.org/uc/item/4hn4t174

---

14. Final Research Conclusion

TensoFx will be developed as a hybrid intelligent trading system with fully autonomous trading capability.

Its analytical architecture will consist of independent strategy engines coordinated by a central decision engine.

Its operational architecture will support automated market analysis, opportunity qualification, risk evaluation, order execution, position monitoring and performance reporting.

AI-assisted intelligence may support interpretation and explanations, while deterministic rules govern critical trading decisions and execution safeguards.

The system must be capable of operating independently while its owner is occupied with employment or other responsibilities.

However, autonomous operation must never mean uncontrolled trading.

The objective is to build a system that can operate continuously, recognise valid opportunities, reject unsuitable conditions, protect its trading account and provide transparent records of every decision.

TensoFx must demonstrate reliability through evidence, not merely through automation.
