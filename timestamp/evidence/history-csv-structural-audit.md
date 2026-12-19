# TensoFX Historical Timestamp CSV — Structural Audit

Version: 1.0.0
Status: COMPLETED — STRUCTURAL REVIEW ONLY
Source: TensoFx_History_Time_Audit.csv
Instrument: EURUSD
Broker: TemplerFX
MT5 server: TemplerSecuritiesJSC-Server 1

## 1. Purpose

This audit examines the structure of the supplied historical
MT5 timestamp CSV.

It evaluates timestamp consistency, timeframe coverage,
record counts, interval distributions and offset fields.

It does not independently establish the correct historical
server-to-UTC offset.

## 2. Dataset Overview

Total records: 500

Columns: 14

Instrument:
- EURUSD

Timeframes:
- PERIOD_H4: 250 records
- PERIOD_D1: 250 records

Offset field:
- current_offset_seconds

Recorded offset:
- 10800 seconds (UTC+3)

All 500 records use the same offset value.

## 3. Historical Coverage

### H4

First server timestamp:
2026-10-16 08:00

Last server timestamp:
2026-12-14 20:00

Record count:
250

### D1

First server timestamp:
2025-12-29 00:00

Last server timestamp:
2026-12-14 00:00

Record count:
250

## 4. Server-to-Candidate UTC Comparison

Every record satisfies:

server_bar_time - utc_candidate_time = 10800 seconds

Therefore, every candidate UTC timestamp was generated
using UTC+3.

Important:

This is an internal consistency check only.

The candidate UTC field is not an independent UTC reference.
It cannot prove that UTC+3 was the historically correct offset.

## 5. H4 Interval Analysis

Expected ordinary interval:
14400 seconds (4 hours)

Observed interval distribution:

- 240 intervals of 14400 seconds.
- 9 intervals of 187200 seconds.
- 1 initial record with interval_seconds equal to zero.

The 187200-second intervals correspond to 52-hour
weekend-sized gaps between the last Friday and Monday data.

No one-hour or other irregular interval change was observed.

The initial zero interval is associated with the first
record and must not be treated as a valid candle interval.

## 6. D1 Interval Analysis

Expected ordinary interval:
86400 seconds (24 hours)

Observed interval distribution:

- 198 intervals of 86400 seconds.
- 1 interval of 172800 seconds.
- 50 intervals of 259200 seconds.
- 1 initial record with interval_seconds equal to zero.

The longer intervals are consistent with market closure
and weekend gaps in the supplied sequence.

No 23-hour or 25-hour interval was observed.

The initial zero interval is associated with the first
record and must not be treated as a valid candle interval.

## 7. Offset Transition Assessment

The dataset spans:

- December 2025 to December 2026 for D1.
- October 2026 to December 2026 for H4.

No obvious one-hour discontinuity appears in the supplied
server timestamp intervals.

This is a useful structural observation.

However, it does not establish the absolute UTC offset.

Possible explanations include:

1. The broker maintained a constant server offset during
   the observed period.

2. The exported timestamps were normalized before being
   written to the CSV.

3. The export process or bridge applied a fixed offset.

4. The broker used a different transition schedule.

The supplied CSV alone cannot distinguish these possibilities.

## 8. Data Quality Findings

- Total records: 500.
- Timeframes: H4 and D1 only.
- Offset values: one unique value, 10800 seconds.
- Server/candidate difference: consistently three hours.
- Initial zero intervals: one per timeframe.
- Weekend-sized gaps: present.
- Obvious one-hour transition intervals: none observed.

The dataset does not contain M5, M15 or H1 records.

## 9. Timestamp Engine Decision

The CSV is suitable for structural and chronology testing.

It is not sufficient evidence for historical offset registry
population.

No historical period may be marked VERIFIED based solely
on this dataset.

No production timestamps may be changed based on this audit.

Original server timestamps must remain preserved.

## 10. Recommended Next Evidence

The next investigation should compare:

1. Original MT5 server timestamps.
2. Independently observed UTC timestamps.
3. Live server-to-UTC measurements.
4. Dated broker announcements.
5. Candle timestamps around suspected transition periods.

The comparison must identify whether the exported timestamps
are original server time or have already been normalized.

## 11. Conclusion

The supplied CSV is internally consistent with a fixed
UTC+3 conversion.

It does not independently validate UTC+3 as the correct
historical offset.

Historical transition boundaries remain UNRESOLVED.

This audit authorizes no production migration or registry
population.
