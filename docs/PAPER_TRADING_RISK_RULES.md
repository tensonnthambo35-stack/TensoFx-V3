
# TensoFx — Paper Trading Risk Rules

**Status:** Proposed design requirement — approved for future implementation  
**Project:** TensoFx V3  
**Scope:** Automated paper trading  
**Initial instrument:** EURUSD

---

## 1. Purpose

The paper-trading engine should simulate the behaviour and risk constraints of a small Forex trading account.

The objective is not to maximise the number of simulated trades. It is to evaluate whether TensoFx can identify valid opportunities, manage risk and maintain disciplined trading behaviour across different market conditions.

The simulator should support realistic virtual account sizes, including:

- USD 20
- USD 15
- USD 10

These are example account sizes, not mandatory defaults.

## 2. Three-Consecutive-Loss Daily Lockout

The paper-trading engine must implement a maximum of three consecutive losing simulated trades per trading day.

### Rule

When three consecutive simulated trades close at a loss:

1. Stop opening new simulated trades for the remainder of that trading day.
2. Set the account's trading status to `DAILY_LOCKOUT`.
3. Continue monitoring market conditions without opening new positions.
4. Display the reason for the lockout.
5. Resume eligibility for new trades on the next trading day, subject to all other risk checks.

### Loss-streak handling

- A losing closed trade increments the consecutive-loss counter by one.
- A profitable closed trade resets the counter to zero.
- A break-even closed trade also breaks the consecutive-loss sequence.
- Open trades do not count until they are closed and their outcomes are established.
- The counter must be maintained separately for each virtual account.

Three consecutive losses must trigger the lockout even if the account's monetary daily loss limit has not yet been reached.

## 3. Winning Streaks and Continued Opportunity Scanning

TensoFx must not impose an arbitrary maximum number of winning trades per day.

If trades continue closing profitably, the system may continue searching for opportunities provided:

- Market data is sufficiently fresh.
- The trading session is eligible.
- Market conditions support the relevant strategy.
- A setup independently satisfies its qualification requirements.
- Entry conditions are confirmed.
- Position sizing and risk checks pass.
- No other daily restriction has been triggered.

A winning streak must never justify increasing risk or weakening setup requirements.

The system must not manufacture trades simply because it has not traded for some time.

## 4. Independent Daily Loss Protection

The consecutive-loss rule must operate alongside the account's daily monetary or percentage loss limit.

Whichever restriction is reached first must prevent further simulated trade openings.

The system must not:

- Increase position size to recover previous losses.
- Move structural stop-loss levels to accommodate account size.
- Bypass minimum-lot or broker-volume restrictions.
- Open another trade after a daily lockout.
- Treat a strong setup as permission to ignore risk restrictions.

## 5. Existing Positions During Lockout

A daily lockout prevents new simulated positions from being opened.

It does not automatically close positions that were already open.

Existing simulated positions must continue to be managed using their validated stop-loss, take-profit and trade-management rules.

Their eventual outcomes must still be recorded in the trade journal.

## 6. Market Scanning During Lockout

The scanner may continue analysing the market after a lockout.

It may:

- Detect market concepts.
- Identify potential setups.
- Evaluate strategy conditions.
- Record opportunities for research.
- Display that trading is paused.

However, it must not convert a detected opportunity into a new simulated order while the account is locked.

This separation allows TensoFx to continue learning about market opportunities without violating account restrictions.

## 7. Daily Reset

The consecutive-loss counter and daily lockout status must reset at the beginning of the next defined trading day.

The trading-day boundary and timezone must be configured consistently, preferably using a clearly defined broker-server or account trading timezone.

A reset must not erase historical losses, trade records or performance statistics.

## 8. Required Account States

The paper-trading engine should support the following states:

| State | Meaning |
|---|---|
| `ACTIVE` | New eligible simulated trades may be opened. |
| `DAILY_LOCKOUT` | Three consecutive losses have occurred. |
| `DAILY_LOSS_LIMIT` | The daily monetary or percentage loss limit has been reached. |
| `DATA_RESTRICTED` | Market data is stale, incomplete or unreliable. |
| `RISK_RESTRICTED` | Another mandatory risk restriction prevents new trades. |

The engine must retain the reason and timestamp for every restriction.

## 9. Trade Journal Requirements

Each closed simulated trade must record:

- Virtual account ID.
- Opening and closing timestamps.
- Trade outcome.
- Realised profit or loss.
- Risk amount.
- Account balance before and after the trade.
- Consecutive-loss count after closure.
- Whether a daily restriction was triggered.
- Strategy and setup identification.

The system must make it possible to audit why trading was paused or resumed.

## 10. Testing Requirements

Before this feature is considered complete, test:

1. Three consecutive losing trades trigger a daily lockout.
2. Two losses followed by a win reset the loss counter.
3. A break-even trade interrupts the consecutive-loss sequence.
4. Three winning trades do not automatically stop scanning or trading.
5. A daily monetary loss limit triggers independently.
6. A lockout prevents new orders but manages existing positions.
7. The scanner continues monitoring during lockout.
8. The next trading day resets eligibility correctly.
9. Historical trade records remain intact after reset.
10. Separate virtual accounts maintain independent risk counters.

## 11. Implementation Status

This document records an agreed design requirement.

The existing Paper Trading Engine currently provides an initial risk calculator. Automated simulated trade execution, persistent trade journaling, consecutive-loss enforcement and daily lockout behaviour have not yet been implemented or verified.

This specification must be followed during the future automated paper-trading development stage.

---

**Core principle:** TensoFx should behave like a disciplined trader managing a small account. It must remain selective, protect the account after consecutive losses and continue recognising valid opportunities without forcing trades or increasing risk.
