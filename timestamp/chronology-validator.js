
/**
 * TensoFX V3
 * Independent Chronology and Timeframe Validator
 *
 * Version: 1.2.0
 *
 * Purpose:
 * Validate chronological consistency of UTC candle timestamps.
 *
 * SAFETY:
 * - No database reads or writes.
 * - No production candle modifications.
 * - No assumed broker offsets.
 * - DST adjustments require verified resolver provenance.
 * - Resolver timestamps must match the candle's own timestamp.
 * - Unverified offsets cannot influence interval calculations.
 */

const TIMEFRAME_SECONDS = Object.freeze({
  M5: 300,
  M15: 900,
  H1: 3600,
  H4: 14400,
  D1: 86400
});

function result(status, details = {}) {
  return {
    status,
    accepted: status === "VALID",
    timeframe: null,
    total_bars: 0,
    checked_intervals: 0,
    gap_count: 0,
    estimated_missing_intervals: 0,
    issues: [],
    ...details
  };
}

function validTimestamp(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function validOffset(value) {
  return (
    Number.isSafeInteger(value) &&
    Math.abs(value) <= 50400 &&
    value % 900 === 0
  );
}

/**
 * Only a complete, accepted VERIFIED resolver result
 * can authorize offset-adjusted chronology calculations.
 */
function validateOffsetProvenance(resolution, timestamp) {
  if (
    !resolution ||
    typeof resolution !== "object" ||
    Array.isArray(resolution)
  ) {
    return {
      valid: false,
      reason: "INVALID_RESOLUTION_OBJECT"
    };
  }

  if (
    resolution.status !== "RESOLVED" ||
    resolution.accepted !== true ||
    resolution.confidence !== "VERIFIED"
  ) {
    return {
      valid: false,
      reason: "RESOLUTION_NOT_VERIFIED"
    };
  }

  if (
    !validTimestamp(resolution.candidate_utc_time) ||
    resolution.candidate_utc_time !== timestamp
  ) {
    return {
      valid: false,
      reason: "RESOLVED_TIMESTAMP_MISMATCH"
    };
  }

  if (!validOffset(resolution.applied_offset_seconds)) {
    return {
      valid: false,
      reason: "INVALID_VERIFIED_OFFSET"
    };
  }

  if (
    typeof resolution.registry_id !== "string" ||
    resolution.registry_id.trim() === "" ||
    typeof resolution.broker_server_id !== "string" ||
    resolution.broker_server_id.trim() === "" ||
    typeof resolution.rule_version !== "string" ||
    resolution.rule_version.trim() === "" ||
    typeof resolution.evidence_reference !== "string" ||
    resolution.evidence_reference.trim() === ""
  ) {
    return {
      valid: false,
      reason: "INCOMPLETE_RESOLUTION_PROVENANCE"
    };
  }

  return {
    valid: true,
    offset: resolution.applied_offset_seconds,
    registry_id: resolution.registry_id,
    broker_server_id: resolution.broker_server_id,
    rule_version: resolution.rule_version,
    evidence_reference: resolution.evidence_reference
  };
}

/**
 * Validate an ordered sequence of UTC candle timestamps.
 *
 * Each bar must contain:
 * - time OR candidate_utc_time
 *
 * Optional:
 * - timestamp_resolution: complete result from resolveTimestamp()
 *
 * If timestamp_resolution is supplied, its candidate UTC timestamp
 * must exactly match the candle's own supplied timestamp.
 *
 * Legacy applied_offset_seconds and offset_seconds fields are
 * deliberately not accepted as proof of a verified offset.
 */
export function validateChronology({
  timeframe,
  bars
} = {}) {
  if (!Object.hasOwn(TIMEFRAME_SECONDS, timeframe)) {
    return result("REJECTED", {
      reason: "UNSUPPORTED_TIMEFRAME"
    });
  }

  if (!Array.isArray(bars) || bars.length === 0) {
    return result("REJECTED", {
      timeframe,
      reason: "INVALID_OR_EMPTY_BAR_SEQUENCE"
    });
  }

  const timeframeSeconds = TIMEFRAME_SECONDS[timeframe];
  const issues = [];
  const normalizedBars = [];

  let gapCount = 0;
  let estimatedMissingIntervals = 0;
  let reviewRequired = false;

  // Validate every candle before checking intervals.
  for (let index = 0; index < bars.length; index++) {
    const bar = bars[index];

    if (!bar || typeof bar !== "object" || Array.isArray(bar)) {
      issues.push({
        type: "INVALID_BAR",
        index,
        reason: "BAR_MUST_BE_AN_OBJECT"
      });

      continue;
    }

    const resolution = bar.timestamp_resolution;

    // The candle's own timestamp is the independent reference.
    const suppliedTimestamp =
      bar.candidate_utc_time ?? bar.time;

    if (!validTimestamp(suppliedTimestamp)) {
      issues.push({
        type: "INVALID_TIMESTAMP",
        index,
        reason: "INVALID_OR_MISSING_CANDLE_UTC_TIMESTAMP"
      });

      continue;
    }

    const legacyOffsetSupplied =
      bar.applied_offset_seconds !== undefined ||
      bar.offset_seconds !== undefined;

    if (legacyOffsetSupplied && resolution === undefined) {
      issues.push({
        type: "INVALID_OFFSET_PROVENANCE",
        index,
        reason: "OFFSET_REQUIRES_VERIFIED_RESOLVER_RESULT"
      });

      continue;
    }

    let offset = null;
    let provenance = null;

    if (resolution !== undefined) {
      provenance = validateOffsetProvenance(
        resolution,
        suppliedTimestamp
      );

      if (!provenance.valid) {
        issues.push({
          type: "INVALID_OFFSET_PROVENANCE",
          index,
          reason: provenance.reason
        });

        continue;
      }

      offset = provenance.offset;
    }

    normalizedBars.push({
      index,
      timestamp: suppliedTimestamp,
      offset,
      provenance
    });
  }

  if (normalizedBars.length !== bars.length) {
    return result("REJECTED", {
      timeframe,
      total_bars: bars.length,
      issues
    });
  }

  // Validate intervals without sorting the original sequence.
  for (let i = 1; i < normalizedBars.length; i++) {
    const previous = normalizedBars[i - 1];
    const current = normalizedBars[i];

    const delta = current.timestamp - previous.timestamp;

    if (delta === 0) {
      issues.push({
        type: "DUPLICATE_TIMESTAMP",
        previous_index: previous.index,
        current_index: current.index,
        timestamp: current.timestamp
      });

      continue;
    }

    if (delta < 0) {
      issues.push({
        type: "OUT_OF_ORDER",
        previous_index: previous.index,
        current_index: current.index,
        difference_seconds: delta
      });

      continue;
    }

    let expectedInterval = timeframeSeconds;

    const offsetsAvailable =
      previous.offset !== null &&
      current.offset !== null;

    if (offsetsAvailable) {
      expectedInterval +=
        previous.offset - current.offset;
    }

    if (expectedInterval <= 0) {
      issues.push({
        type: "INVALID_EXPECTED_INTERVAL",
        previous_index: previous.index,
        current_index: current.index
      });

      reviewRequired = true;
      continue;
    }

    if (delta < expectedInterval) {
      issues.push({
        type: "SHORT_INTERVAL",
        previous_index: previous.index,
        current_index: current.index,
        actual_seconds: delta,
        expected_seconds: expectedInterval,
        offsets_available: offsetsAvailable
      });

      reviewRequired = true;
      continue;
    }

    if (delta > expectedInterval) {
      gapCount++;

      const exactMultiple =
        delta % expectedInterval === 0;

      const missingIntervals = exactMultiple
        ? (delta / expectedInterval) - 1
        : null;

      if (missingIntervals !== null) {
        estimatedMissingIntervals += missingIntervals;
      }

      issues.push({
        type: "TIME_GAP",
        previous_index: previous.index,
        current_index: current.index,
        actual_seconds: delta,
        expected_seconds: expectedInterval,
        gap_seconds: delta - expectedInterval,
        estimated_missing_intervals: missingIntervals,
        offsets_available: offsetsAvailable,
        note: "Gap detected; market closure or missing data may explain it."
      });
    }
  }

  const hasHardError = issues.some(issue =>
    issue.type === "DUPLICATE_TIMESTAMP" ||
    issue.type === "OUT_OF_ORDER" ||
    issue.type === "INVALID_TIMESTAMP" ||
    issue.type === "INVALID_BAR" ||
    issue.type === "INVALID_OFFSET_PROVENANCE" ||
    issue.type === "INVALID_EXPECTED_INTERVAL"
  );

  if (hasHardError) {
    return result("REJECTED", {
      timeframe,
      total_bars: bars.length,
      checked_intervals: Math.max(0, bars.length - 1),
      gap_count: gapCount,
      estimated_missing_intervals: estimatedMissingIntervals,
      issues
    });
  }

  if (reviewRequired) {
    return result("REVIEW_REQUIRED", {
      timeframe,
      total_bars: bars.length,
      checked_intervals: Math.max(0, bars.length - 1),
      gap_count: gapCount,
      estimated_missing_intervals: estimatedMissingIntervals,
      issues
    });
  }

  if (gapCount > 0) {
    return result("VALID_WITH_GAPS", {
      timeframe,
      total_bars: bars.length,
      checked_intervals: Math.max(0, bars.length - 1),
      gap_count: gapCount,
      estimated_missing_intervals: estimatedMissingIntervals,
      issues
    });
  }

  return result("VALID", {
    timeframe,
    total_bars: bars.length,
    checked_intervals: Math.max(0, bars.length - 1),
    issues
  });
}

export default validateChronology;
