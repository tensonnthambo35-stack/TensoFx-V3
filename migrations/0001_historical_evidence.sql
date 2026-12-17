
-- TensoFX V3
-- Historical Evidence Storage
-- Migration: 0001
-- Database binding: MARKET_DB
--
-- Stores durable market concepts and their lifecycle history.
-- Does not modify market candles or latest-price snapshots.
-- Historical evidence is retained; no automatic deletion is performed.

CREATE TABLE IF NOT EXISTS market_evidence (
    evidence_id TEXT PRIMARY KEY NOT NULL,

    -- Stable identity supplied by the originating strategy.
    identity_key TEXT NOT NULL,

    symbol TEXT NOT NULL,
    timeframe TEXT NOT NULL,

    strategy_id TEXT NOT NULL,
    concept_id TEXT NOT NULL,
    label TEXT NOT NULL,

    geometry TEXT NOT NULL CHECK (
        geometry IN (
            'LINE',
            'ZONE',
            'MARKER',
            'RANGE',
            'TRENDLINE'
        )
    ),

    direction TEXT NOT NULL DEFAULT 'NEUTRAL' CHECK (
        direction IN ('BULLISH', 'BEARISH', 'NEUTRAL')
    ),

    -- Preserve the actual annotation lifecycle used by TensoFX.
    status TEXT NOT NULL DEFAULT 'DETECTED' CHECK (
        status IN (
            'DETECTED',
            'CANDIDATE',
            'FORMING',
            'QUALIFIED',
            'PARTIALLY_MITIGATED',
            'MIDPOINT_REACHED',
            'FULLY_MITIGATED',
            'INVALIDATED',
            'EXPIRED'
        )
    ),

    importance TEXT NOT NULL DEFAULT 'LOW' CHECK (
        importance IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
    ),

    -- Source candle times, when supplied by the annotation.
    origin_time INTEGER,
    end_time INTEGER,

    -- Optional normalised price boundaries.
    upper_price REAL,
    lower_price REAL,

    -- Preserve complete source coordinates and annotation payload.
    coordinates_json TEXT NOT NULL DEFAULT '{}',
    source_candle_refs_json TEXT NOT NULL DEFAULT '[]',
    evidence_json TEXT NOT NULL,

    source_data_status TEXT NOT NULL DEFAULT 'UNKNOWN' CHECK (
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

CREATE INDEX IF NOT EXISTS idx_market_evidence_series
ON market_evidence (
    symbol,
    timeframe,
    origin_time DESC
);

CREATE INDEX IF NOT EXISTS idx_market_evidence_strategy
ON market_evidence (
    strategy_id,
    symbol,
    timeframe
);

CREATE INDEX IF NOT EXISTS idx_market_evidence_concept
ON market_evidence (
    symbol,
    concept_id,
    status
);

CREATE INDEX IF NOT EXISTS idx_market_evidence_detected
ON market_evidence (
    first_detected_at
);

-- Append-only lifecycle history.
CREATE TABLE IF NOT EXISTS market_evidence_events (
    event_id TEXT PRIMARY KEY NOT NULL,

    evidence_id TEXT NOT NULL,

    event_type TEXT NOT NULL CHECK (
        event_type IN (
            'DETECTED',
            'UPDATED',
            'STATUS_CHANGED',
            'INVALIDATED',
            'EXPIRED'
        )
    ),

    from_status TEXT,
    to_status TEXT,

    source_time INTEGER,

    -- Deterministic key prevents duplicate lifecycle events.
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

CREATE INDEX IF NOT EXISTS idx_market_evidence_events_history
ON market_evidence_events (
    evidence_id,
    occurred_at
);

CREATE INDEX IF NOT EXISTS idx_market_evidence_events_recent
ON market_evidence_events (
    occurred_at DESC,
    event_type
);
