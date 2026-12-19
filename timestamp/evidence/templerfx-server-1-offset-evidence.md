# TemplerFX Server 1 — Historical UTC Offset Evidence

Document version: 1.0.0
Status: EVIDENCE COLLECTION — HISTORICAL BOUNDARIES UNRESOLVED
Broker: TemplerFX
MT5 server identifier: TemplerSecuritiesJSC-Server 1
Company displayed in MT5: Templer Securities JSC Podgorica
Instrument under initial investigation: EURUSD

## 1. Purpose

This document records available evidence concerning the historical
server-to-UTC offset for the identified TemplerFX MT5 server.

It is an evidence record, not an authorization to populate the
production timestamp offset registry.

No historical offset is considered VERIFIED solely because it
appears in a general broker document or an isolated trading notice.

## 2. Confirmed Server Identity

The user's MT5 login screen identifies the selected server as:

TemplerSecuritiesJSC-Server 1

The displayed company is:

Templer Securities JSC Podgorica

This identifier must be used consistently in future timestamp
registry entries and audit records.

The screenshot confirms the selected server name, but does not
independently establish its historical UTC offset.

## 3. Official Broker Documentation

### 3.1 Current trading FAQ

Source:
https://templerfx.com/en/support/faq/trading_related

The broker describes its platform server time as GMT+2, changing
to GMT+3 when daylight saving time is in effect.

Evidence classification:
- Source type: Official broker FAQ.
- Scope: General TemplerFX platform documentation.
- Limitation: Does not provide dated historical transition boundaries.
- Limitation: Does not explicitly identify
  TemplerSecuritiesJSC-Server 1 as a separately verified server.

### 3.2 Historical server-time announcement — 20 July 2015

Source:
https://templerfx.com/en/news/archive/2015

The broker announced that its MT4 server time would change to
EET, described as GMT+2 in winter and GMT+3 in summer.

The announcement also stated that the server time was based on
the 5:00 p.m. New York market close.

Evidence classification:
- Source type: Official historical broker announcement.
- Scope: MT4 server policy in 2015.
- Limitation: This is historical MT4 documentation.
- Limitation: It does not prove that the same rule remained
  unchanged for the current MT5 Server 1.

The 5:00 p.m. New York reference must not be treated as the
current conversion rule without further evidence.

## 4. Dated Broker Offset Observations

The following observations were found in official broker notices.

| Date of notice | Referenced trading date | Published offset |
|---|---|---|
| 10 January 2023 | 16 January 2023 | GMT+2 |
| 15 February 2023 | 20 February 2023 | GMT+2 |
| 12 January 2021 | 18 January 2021 | GMT+3 |
| 15 February 2026 | 16 February 2026 | GMT+3 |
| 25 May 2026 | 25 May 2026 | GMT+3 |
| 23 November 2026 | 26–27 November 2026 | GMT+3 |

Sources:

2023 archive:
https://templerfx.com/en/news/archive/2023

2021/2020 historical notices:
https://templerfx.com/en/news/all/page/25

2026 February announcement:
https://templerfx.com/en/news/view/1687

2026 May announcement:
https://templerfx.com/en/news/view/1689

2026 November archive:
https://templerfx.com/en/news/archive/2026

Important interpretation:

These notices establish that the broker published the stated
offsets for the referenced trading schedules.

They do not establish uninterrupted offset periods between
those dates.

The notices also do not independently establish that every
historical notice applies specifically to the current MT5
Server 1.

## 5. Evidence Conflicts and Limitations

The available material contains the following limitations:

1. The general FAQ describes a GMT+2/GMT+3 seasonal arrangement.

2. The 2015 announcement describes a 5:00 p.m. New York basis.

3. Dated notices from different years report different offsets
   for January and February.

4. Several 2026 notices report GMT+3, including February and
   November.

5. No authoritative dated transition schedule has been found
   for the exact MT5 Server 1.

6. The current server offset cannot establish historical offsets.

7. The existing candle audit uses UTC+3 conversions, but those
   conversions are not independent proof of the correct offsets.

Consequently, neither the European DST calendar nor the
New York DST calendar may be adopted automatically.

## 6. Historical Offset Registry Decision

Broker/server identifier:

TemplerSecuritiesJSC-Server 1

Possible offset values:

- UTC+2 = 7200 seconds.
- UTC+3 = 10800 seconds.

Current registry decision:

- VERIFIED periods: None established.
- PROVISIONAL periods: None inserted.
- UNKNOWN periods: Historical coverage remains unresolved.

No registry records are authorized by this document.

## 7. Required Further Evidence

Before any historical period can be marked VERIFIED, seek:

1. Dated MT5 server-time observations for the exact Server 1.
2. Original MT5 candle timestamps and corresponding UTC references.
3. Evidence around suspected offset transition dates.
4. Independent confirmation across multiple dates.
5. Chronological validation across supported timeframes.

Evidence should identify its source, observation date,
server identifier, offset, and confidence.

## 8. Safety Restrictions

Until sufficient evidence is available:

- Do not insert speculative VERIFIED registry entries.
- Do not bulk-shift existing D1 timestamps.
- Do not overwrite original market_candles records.
- Do not change the MT5 bridge's production conversion logic.
- Do not treat the current offset as a historical rule.
- Preserve original server timestamps for audit purposes.

## 9. Current Conclusion

The exact MT5 server identity has been established from the
user-provided login screen.

Official TemplerFX documentation and dated notices provide
useful offset observations, but they do not yet establish
complete historical UTC offset periods for this exact server.

Historical transition boundaries remain UNRESOLVED.

The timestamp engine must continue to fail closed for
unsupported historical periods.

No production timestamp migration is authorized.
