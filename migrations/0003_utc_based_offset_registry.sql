
-- TensoFX V3
-- Migration: 0003
-- Timestamp Engine: UTC-Based Historical Offset Registry
--
-- Changes registry period boundaries from server wall-clock
-- timestamps to actual UTC timestamps.
--
-- UTC periods use Unix epoch seconds.
-- Period semantics: [effective_utc_from, effective_utc_to)
-- A NULL effective_utc_to means the period has no defined end.
--
-- Original MT5 server timestamps remain unchanged.
-- Existing audit records and production candles are untouched.
-- No broker offset assumptions or registry entries are added.

ALTER TABLE timestamp_offset_registry
RENAME COLUMN effective_server_from TO effective_utc_from;

ALTER TABLE timestamp_offset_registry
RENAME COLUMN effective_server_to TO effective_utc_to;

-- Recreate the period index using the new column names.
DROP INDEX IF EXISTS idx_timestamp_registry_period;

CREATE INDEX idx_timestamp_registry_period
ON timestamp_offset_registry (
    broker_server_id,
    effective_utc_from,
    effective_utc_to
);
