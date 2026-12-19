
# TensoFX MT5 Bridge v3.10 — Timestamp Source Audit

Version: 1.0.0
Status: SOURCE REVIEW COMPLETED
Source file: mt5/TensoFxBridge.mq5
Reviewed version: 3.10
Broker: TemplerFX
MT5 server: TemplerSecuritiesJSC-Server 1

## 1. Purpose

This document records how MT5 Bridge v3.10 currently handles
server timestamps and UTC conversion.

The purpose is to identify whether the bridge preserves enough
original timing information to independently validate
historical and live timestamp conversions.

This is a source-code review only.

No production bridge changes are authorized by this document.

## 2. Current Offset Measurement

The bridge uses:

- TimeTradeServer()
- TimeGMT()

The function GetServerUtcOffset() calculates their difference
and rounds the result to the nearest 15 minutes.

The result is stored in:

ServerUtcOffsetSeconds

This measurement is performed once during OnInit().

## 3. Current Conversion Behaviour

The function ServerTimeToUTC() subtracts the stored offset:

UTC = Server Timestamp - ServerUtcOffsetSeconds

The same stored offset is used for:

- Historical candle conversion.
- Incremental live candle conversion.
- Live tick timestamp conversion.

The offset is not dynamically recalculated during normal
bridge operation.

Consequently, an offset change after initialization is not
automatically reflected in subsequent conversions.

## 4. Data Sent to the Worker

Historical and live candle JSON currently contains:

- time
- open
- high
- low
- close
- tick_volume
- spread
- real_volume

The time field contains the already-converted UTC candidate.

The candle payload does not separately preserve:

- Original MT5 server timestamp.
- Measured UTC offset.
- Broker identifier.
- MT5 server identifier.
- Conversion-rule version.
- Offset measurement timestamp.
- Conversion confidence.

The live price payload contains a converted tick_time.

The payload timestamp is generated using TimeGMT(), but the
original server tick timestamp and measured offset are not
sent as separate audit fields.

## 5. Independent Verification Limitation

Because the original server timestamp and applied offset are
not transmitted alongside each candle, the Worker cannot
independently reconstruct the conversion from its received
candle payload.

The Worker receives the converted timestamp rather than
the complete conversion evidence.

This limits independent verification and future correction.

## 6. Relationship to the Historical CSV

The supplied TensoFx_History_Time_Audit.csv contains:

- server_bar_time
- utc_candidate_time
- current_offset_seconds

All 500 records use UTC+3.

The server and candidate timestamps differ by exactly
10800 seconds.

This demonstrates consistency with a fixed UTC+3 conversion.

It does not independently establish that UTC+3 was correct
for every historical candle.

The CSV's generation process must also be considered when
evaluating its evidential value.

## 7. Required Future Bridge Improvements

A future bridge version should preserve the original timestamp
and conversion evidence separately.

Proposed diagnostic fields:

- server_time
- utc_candidate_time
- applied_offset_seconds
- offset_measured_at_utc
- broker_server_id
- conversion_rule_version
- timestamp_source

Live offset measurements should include freshness and
validity checks.

Historical conversion should ultimately be controlled by
the evidence-backed Timestamp Engine registry rather than
a startup-only offset.

## 8. Safety Restrictions

Until the Timestamp Engine has a validated conversion method:

- Do not change production candle timestamps.
- Do not bulk-shift existing database records.
- Do not replace the current bridge conversion logic.
- Do not mark historical offsets VERIFIED without evidence.
- Preserve the existing bridge v3.10.
- Keep diagnostic collection separate from production writes.

## 9. Conclusion

MT5 Bridge v3.10 uses a startup-only server UTC offset.

It converts historical candles and live ticks using that
single stored offset.

It does not transmit the original server timestamp and
complete conversion evidence to the Worker.

A future diagnostic bridge upgrade is necessary to improve
timestamp traceability.

No production bridge modification or database migration
is authorized by this audit.
