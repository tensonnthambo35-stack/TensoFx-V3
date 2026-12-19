
/**
 * TensoFX V3
 * Timestamp Diagnostic Payload Validator
 *
 * Version: 1.0.0
 *
 * Purpose:
 * Validate diagnostic MT5 timestamp observations before persistence.
 *
 * Safety:
 * - No database access or writes.
 * - No production market-data access.
 * - No timestamp conversion or offset assumptions.
 * - Original server timestamps are preserved.
 * - Unverified observations remain diagnostic only.
 */

const ALLOWED_TIMEFRAMES = new Set([
  "M5",
  "M15",
  "H1",
  "H4",
  "D1"
]);

const EXPECTED_BROKER_SERVER =
  "TemplerSecuritiesJSC-Server 1";

const MAX_RECORDS_PER_BATCH = 100;
const MAX_SOURCE_PAYLOAD_BYTES = 16384;
const MAX_TOTAL_PAYLOAD_BYTES = 262144;
const MAX_OFFSET_SECONDS = 50400;

function isNonEmptyString(value, maxLength = 256) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isValidOffset(value) {
  return (
    Number.isSafeInteger(value) &&
    Math.abs(value) <= MAX_OFFSET_SECONDS &&
    value % 900 === 0
  );
}

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function invalid(error, details = {}) {
  return {
    valid: false,
    error,
    ...details
  };
}

/**
 * Validate one diagnostic observation.
 *
 * Required fields:
 * - broker_server_id
 * - symbol
 * - timeframe
 * - original_server_time
 * - offset_measured_at_utc
 * - timestamp_source
 * - conversion_rule_version
 * - source_payload_json
 *
 * candidate_utc_time and applied_offset_seconds may be null
 * when no candidate conversion was produced.
 */
function validateDiagnosticRecord(record, index) {
  if (
    !record ||
    typeof record !== "object" ||
    Array.isArray(record)
  ) {
    return invalid(
      "INVALID_DIAGNOSTIC_RECORD",
      { record_index: index }
    );
  }

  if (
    record.broker_server_id !== EXPECTED_BROKER_SERVER
  ) {
    return invalid(
      "INVALID_BROKER_SERVER_ID",
      { record_index: index }
    );
  }

  if (
    typeof record.symbol !== "string" ||
    !/^[A-Z0-9._-]{1,20}$/.test(record.symbol)
  ) {
    return invalid(
      "INVALID_SYMBOL",
      { record_index: index }
    );
  }

  if (!ALLOWED_TIMEFRAMES.has(record.timeframe)) {
    return invalid(
      "UNSUPPORTED_TIMEFRAME",
      { record_index: index }
    );
  }

  if (!isPositiveSafeInteger(record.original_server_time)) {
    return invalid(
      "INVALID_ORIGINAL_SERVER_TIMESTAMP",
      { record_index: index }
    );
  }

  if (
    record.candidate_utc_time !== null &&
    record.candidate_utc_time !== undefined &&
    !isPositiveSafeInteger(record.candidate_utc_time)
  ) {
    return invalid(
      "INVALID_CANDIDATE_UTC_TIMESTAMP",
      { record_index: index }
    );
  }

  if (
    record.applied_offset_seconds !== null &&
    record.applied_offset_seconds !== undefined &&
    !isValidOffset(record.applied_offset_seconds)
  ) {
    return invalid(
      "INVALID_APPLIED_OFFSET",
      { record_index: index }
    );
  }

  if (
    !isPositiveSafeInteger(record.offset_measured_at_utc)
  ) {
    return invalid(
      "INVALID_OFFSET_MEASUREMENT_TIMESTAMP",
      { record_index: index }
    );
  }

  if (!isNonEmptyString(record.timestamp_source, 100)) {
    return invalid(
      "INVALID_TIMESTAMP_SOURCE",
      { record_index: index }
    );
  }

  if (
    !isNonEmptyString(record.conversion_rule_version, 100)
  ) {
    return invalid(
      "INVALID_CONVERSION_RULE_VERSION",
      { record_index: index }
    );
  }

  if (
    !record.source_payload_json ||
    typeof record.source_payload_json !== "object" ||
    Array.isArray(record.source_payload_json)
  ) {
    return invalid(
      "INVALID_SOURCE_PAYLOAD",
      { record_index: index }
    );
  }

  let sourcePayloadJson;

  try {
    sourcePayloadJson = JSON.stringify(
      record.source_payload_json
    );
  } catch {
    return invalid(
      "INVALID_SOURCE_PAYLOAD",
      { record_index: index }
    );
  }

  const sourcePayloadBytes =
    getUtf8ByteLength(sourcePayloadJson);

  if (sourcePayloadBytes > MAX_SOURCE_PAYLOAD_BYTES) {
    return invalid(
      "SOURCE_PAYLOAD_TOO_LARGE",
      { record_index: index }
    );
  }

  // An offset and candidate must either both exist or both be absent.
  const hasCandidate =
    record.candidate_utc_time !== null &&
    record.candidate_utc_time !== undefined;

  const hasOffset =
    record.applied_offset_seconds !== null &&
    record.applied_offset_seconds !== undefined;

  if (hasCandidate !== hasOffset) {
    return invalid(
      "INCOMPLETE_CONVERSION_PAIR",
      { record_index: index }
    );
  }

  if (
    hasCandidate &&
    record.candidate_utc_time !==
      record.original_server_time -
      record.applied_offset_seconds
  ) {
    return invalid(
      "CANDIDATE_TIMESTAMP_MISMATCH",
      { record_index: index }
    );
  }

  return {
    valid: true,
    record: {
      broker_server_id: record.broker_server_id,
      symbol: record.symbol,
      timeframe: record.timeframe,
      original_server_time: record.original_server_time,
      candidate_utc_time: hasCandidate
        ? record.candidate_utc_time
        : null,
      applied_offset_seconds: hasOffset
        ? record.applied_offset_seconds
        : null,
      offset_measured_at_utc:
        record.offset_measured_at_utc,
      timestamp_source: record.timestamp_source.trim(),
      conversion_rule_version:
        record.conversion_rule_version.trim(),
      source_payload_json: sourcePayloadJson
    },
    source_payload_bytes: sourcePayloadBytes
  };
}

/**
 * Validate a complete diagnostic batch.
 *
 * Expected input:
 * {
 *   batch_id: "diagnostic-batch-001",
 *   records: [...]
 * }
 */
export function validateDiagnosticPayload(payload) {
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return invalid("INVALID_DIAGNOSTIC_PAYLOAD");
  }

  if (!isNonEmptyString(payload.batch_id, 100)) {
    return invalid("INVALID_BATCH_ID");
  }

  if (
    !Array.isArray(payload.records) ||
    payload.records.length === 0
  ) {
    return invalid("INVALID_OR_EMPTY_RECORDS");
  }

  if (payload.records.length > MAX_RECORDS_PER_BATCH) {
    return invalid("TOO_MANY_DIAGNOSTIC_RECORDS");
  }

  const validatedRecords = [];
  let totalSourcePayloadBytes = 0;

  for (let index = 0; index < payload.records.length; index++) {
    const result = validateDiagnosticRecord(
      payload.records[index],
      index
    );

    if (!result.valid) {
      return result;
    }

    totalSourcePayloadBytes += result.source_payload_bytes;

    if (totalSourcePayloadBytes > MAX_TOTAL_PAYLOAD_BYTES) {
      return invalid("DIAGNOSTIC_BATCH_TOO_LARGE");
    }

    validatedRecords.push(result.record);
  }

  return {
    valid: true,
    batch_id: payload.batch_id.trim(),
    record_count: validatedRecords.length,
    records: validatedRecords,
    confidence: "UNKNOWN",
    validation_status: "PENDING"
  };
}

export default validateDiagnosticPayload;
