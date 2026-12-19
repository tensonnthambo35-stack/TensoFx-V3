
/**
 * TensoFX V3
 * Independent Chronology and Timeframe Validator
 *
 * Version: 1.0.0
 *
 * Purpose:
 * Validate the chronological consistency of resolved UTC candle
 * timestamps without modifying source data or production records.
 *
 * SAFETY:
 * - Does not read or write databases.
 * - Does not modify original server timestamps.
 * - Does not assume UTC alignment to timeframe boundaries.
 * - Does not treat every gap as corrupt data.
 * - Uses verified per-candle offsets when supplied.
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
 * Validate an ordered sequence of resolved candle timestamps.
 *
 * @param {Object} input
 * @param {string} input.timeframe
 *   M5, M15, H1, H4 or D1.
 *
 * @param {Array<Object>} input.bars
 *   Candles in their original supplied order.
 *
 * Each candle must contain:
 *   time OR candidate_utc_time
 *
 * Optional:
 *   applied_offset_seconds
 *
 * Offsets should only be supplied when established by the
 * timestamp resolver using the historical registry.
 *
 * @returns {Object}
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

  let gapCount = 0;
  let estimatedMissingIntervals = 0;
  let reviewRequired = false;

  const normalizedBars = [];

  // Validate every timestamp before checking intervals.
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

    const timestamp =
      bar.candidate_utc_time ?? bar.time;

    if (!validTimestamp(timestamp)) {
      issues.push({
        type: "INVALID_TIMESTAMP",
        index,
        reason: "INVALID_UTC_TIMESTAMP"
      });

      continue;
    }

    const offset =
      bar.applied_offset_seconds ??
      bar.offset_seconds ??
      null;

    if (offset !== null && !validOffset(offset)) {
      issues.push({
        type: "INVALID_OFFSET",
        index,
        reason: "INVALID_APPLIED_OFFSET"
      });

      continue;
    }

    normalizedBars.push({
      index,
      timestamp,
      offset
    });
  }

  if (normalizedBars.length !== bars.length) {
    return result("REJECTED", {
      timeframe,
      total_bars: bars.length,
      issues
    });
  }

  // Check intervals in the original supplied order.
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

    /*
     * When both offsets are known, account for a verified
     * server offset change between adjacent candle opens.
     *
     * Expected UTC interval:
     * timeframe + previous offset - current offset
     *
     * Example:
     * UTC+2 to UTC+3:
     * expected interval = timeframe - 3600 seconds.
     *
     * This does not assume that a transition occurred.
     * Both offsets must be supplied by the trusted resolver.
     */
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
    issue.type === "INVALID_OFFSET" ||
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
