
-- TensoFX V3
-- Historical Evidence Storage
-- Migration: 0001
-- Database: MARKET_DB
--
-- Purpose:
-- Persist detected market concepts and their lifecycle history.
-- Existing market candles and price snapshots remain untouched.
-- No automatic evidence deletion or expiry cleanup is performed.

CREATE TABLE IF NOT EXISTS market_evidence (
    evidence_id TEXT PRIMARY KEY NOT NULL,

    identity_key TEXT NOT NULL,

    symbol TEXT NOT NULL,
    timeframe TEXT NOT NULL,

    strategy_id TEXT NOT NULL,
    concept_id TEXT NOT NULL,
    label TEXT NOT NULL,

    geometry TEXT NOT NULL
        CHECK (
            geometry IN (
                'LINE',
                'ZONE',
                'MARKER',
                'RANGE',
                'TRENDLINE'
            )
        ),

    direction TEXT NOT NULL DEFAULT 'NEUTRAL'
        CHECK (
            direction IN (
                'BULLISH',
                'BEARISH',
                'NEUTRAL'
            )
        ),

    status TEXT NOT NULL DEFAULT 'DETECTED'
        CHECK (
            status IN (
                'DETECTED',
                'FORMING',
                'QUALIFIED',
                'ACTIVE',
                'MITIGATED',
                'INVALIDATED',
                'EXPIRED',
                'SUPERSEDED'
            )
        ),

    importance TEXT NOT NULL DEFAULT 'MEDIUM'
        CHECK (
            importance IN (
                'LOW',
                'MEDIUM',
                'HIGH',
                'CRITICAL'
            )
        ),

    origin_time INTEGER NOT NULL,
    end_time INTEGER,

    upper_price REAL,
    lower_price REAL,

    source_candle_refs_json TEXT NOT NULL DEFAULT '[]',
    evidence_json TEXT NOT NULL,

    source_data_status TEXT NOT NULL DEFAULT 'UNKNOWN'
        CHECK (
            source_data_status IN (
                'FRESH',
                'HISTORICAL',
                'STALE',
                'UNKNOWN'
            )
        ),

    first_detected_at TEXT NOT NULL,
    last_observed_at TEXT NOT NULL,
    last_transition_at TEXT,

    invalidated_at TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    UNIQUE (
        symbol,
        timeframe,
        strategy_id,
        concept_id,
        identity_key
    ),

    CHECK (
        upper_price IS NULL
        OR lower_price IS NULL
        OR upper_price >= lower_price
    )
);

-- Efficient retrieval of evidence by instrument and timeframe.
CREATE INDEX IF NOT EXISTS idx_market_evidence_series
ON market_evidence (
    symbol,
    timeframe,
    origin_time DESC
);

-- Strategy-specific historical analysis.
CREATE INDEX IF NOT EXISTS idx_market_evidence_strategy
ON market_evidence (
    strategy_id,
    symbol,
    timeframe
);

-- Retrieve concepts by type and lifecycle.
CREATE INDEX IF NOT EXISTS idx_market_evidence_concept
ON market_evidence (
    symbol,
    concept_id,
    status
);

-- Retrieve historical evidence by detection time.
CREATE INDEX IF NOT EXISTS idx_market_evidence_detected
ON market_evidence (
    first_detected_at
);


-- Append-only lifecycle event history.
CREATE TABLE IF NOT EXISTS market_evidence_events (
    event_id TEXT PRIMARY KEY NOT NULL,

    evidence_id TEXT NOT NULL,

    event_type TEXT NOT NULL
        CHECK (
            event_type IN (
                'DETECTED',
                'UPDATED',
                'STATUS_CHANGED',
                'MITIGATED',
                'INVALIDATED',
                'EXPIRED',
                'SUPERSEDED'
            )
        ),

    from_status TEXT,
    to_status TEXT,

    source_time INTEGER,

    event_key TEXT NOT NULL,

    event_payload_json TEXT NOT NULL DEFAULT '{}',

    occurred_at TEXT NOT NULL,

    FOREIGN KEY (evidence_id)
        REFERENCES market_evidence(evidence_id)
        ON DELETE RESTRICT,

    UNIQUE (
        evidence_id,
        event_key
    )
);

-- Retrieve the complete lifecycle of one concept.
CREATE INDEX IF NOT EXISTS idx_market_evidence_events_history
ON market_evidence_events (
    evidence_id,
    occurred_at
);

-- Retrieve recent lifecycle changes.
CREATE INDEX IF NOT EXISTS idx_market_evidence_events_recent
ON market_evidence_events (
    occurred_at DESC,
    event_type
);
