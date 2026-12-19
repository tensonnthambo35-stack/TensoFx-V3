
-- TensoFX V3
-- Timestamp Engine: Independent Audit Storage
-- Migration: 0002
-- Database binding: MARKET_DB
--
-- Creates timestamp offset registry and conversion audit storage.
-- Does NOT modify market_candles or existing production records.
-- No historical broker offsets are assumed or pre-populated.

CREATE TABLE IF NOT EXISTS timestamp_offset_registry (
    registry_id TEXT PRIMARY KEY NOT NULL,

    broker_server_id TEXT NOT NULL,

    -- MT5 server wall-clock timestamps represented as Unix-style
    -- seconds for consistent range comparisons.
    effective_server_from INTEGER NOT NULL,
    effective_server_to INTEGER,

    utc_offset_seconds INTEGER NOT NULL CHECK (
        utc_offset_seconds BETWEEN -50400 AND 50400
        AND utc_offset_seconds % 900 = 0
    ),

    confidence TEXT NOT NULL CHECK (
        confidence IN (
            'VERIFIED',
            'PROVISIONAL',
            'UNKNOWN'
        )
    ),

    evidence_reference TEXT,
    rule_version TEXT NOT NULL,

    notes TEXT,

    recorded_at TEXT NOT NULL,

    CHECK (
        effective_server_to IS NULL
        OR effective_server_to > effective_server_from
    )
);

CREATE INDEX IF NOT EXISTS idx_timestamp_registry_period
ON timestamp_offset_registry (
    broker_server_id,
    effective_server_from,
    effective_server_to
);

CREATE INDEX IF NOT EXISTS idx_timestamp_registry_confidence
ON timestamp_offset_registry (
    broker_server_id,
    confidence
);


CREATE TABLE IF NOT EXISTS timestamp_conversion_audit (
    audit_id TEXT PRIMARY KEY NOT NULL,

    source_batch_id TEXT,

    broker_server_id TEXT NOT NULL,

    symbol TEXT NOT NULL,

    timeframe TEXT NOT NULL CHECK (
        timeframe IN ('M5', 'M15', 'H1', 'H4', 'D1')
    ),

    -- Original MT5 server timestamp, preserved without conversion.
    original_server_time INTEGER NOT NULL,

    -- NULL when no defensible UTC candidate can be established.
    candidate_utc_time INTEGER,

    applied_offset_seconds INTEGER,

    registry_id TEXT,

    conversion_rule_version TEXT NOT NULL,

    evidence_reference TEXT,

    confidence TEXT NOT NULL CHECK (
        confidence IN (
            'VERIFIED',
            'PROVISIONAL',
            'UNKNOWN'
        )
    ),

    validation_status TEXT NOT NULL CHECK (
        validation_status IN (
            'PENDING',
            'VALIDATED',
            'AMBIGUOUS',
            'UNRESOLVED',
            'REJECTED',
            'COMPARED'
        )
    ),

    -- Existing production timestamp, when a comparison is performed.
    production_bar_time INTEGER,

    -- Preserve source candle details for independent examination.
    source_payload_json TEXT,

    source_payload_hash TEXT,

    validation_details_json TEXT,

    created_at TEXT NOT NULL,

    updated_at TEXT NOT NULL,

    FOREIGN KEY (registry_id)
        REFERENCES timestamp_offset_registry(registry_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_timestamp_audit_series
ON timestamp_conversion_audit (
    broker_server_id,
    symbol,
    timeframe,
    original_server_time
);

CREATE INDEX IF NOT EXISTS idx_timestamp_audit_candidate
ON timestamp_conversion_audit (
    symbol,
    timeframe,
    candidate_utc_time
);

CREATE INDEX IF NOT EXISTS idx_timestamp_audit_status
ON timestamp_conversion_audit (
    validation_status,
    confidence
);

CREATE INDEX IF NOT EXISTS idx_timestamp_audit_batch
ON timestamp_conversion_audit (
    source_batch_id
);
