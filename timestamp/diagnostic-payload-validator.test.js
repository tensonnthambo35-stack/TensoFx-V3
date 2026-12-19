
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateDiagnosticPayload
} from "./diagnostic-payload-validator.js";

const BROKER = "TemplerSecuritiesJSC-Server 1";
const SERVER_TIME = 1800000000;
const OFFSET_SECONDS = 10800;

function makeRecord(overrides = {}) {
  return {
    broker_server_id: BROKER,
    symbol: "EURUSD",
    timeframe: "H1",
    original_server_time: SERVER_TIME,
    candidate_utc_time: SERVER_TIME - OFFSET_SECONDS,
    applied_offset_seconds: OFFSET_SECONDS,
    offset_measured_at_utc: 1799999000,
    timestamp_source: "MT5_TimeTradeServer",
    conversion_rule_version: "bridge-v3.10",
    source_payload_json: {
      original_server_time: SERVER_TIME,
      measured_offset_seconds: OFFSET_SECONDS
    },
    ...overrides
  };
}

function makePayload(records = [makeRecord()], overrides = {}) {
  return {
    batch_id: "diagnostic-test-001",
    records,
    ...overrides
  };
}

test("accepts a valid diagnostic payload", () => {
  const result = validateDiagnosticPayload(makePayload());

  assert.equal(result.valid, true);
  assert.equal(result.record_count, 1);
  assert.equal(result.confidence, "UNKNOWN");
  assert.equal(result.validation_status, "PENDING");
});

test("preserves the original server timestamp", () => {
  const result = validateDiagnosticPayload(makePayload());

  assert.equal(
    result.records[0].original_server_time,
    SERVER_TIME
  );
});

test("accepts an observation without a candidate conversion", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({
        candidate_utc_time: null,
        applied_offset_seconds: null
      })
    ])
  );

  assert.equal(result.valid, true);
  assert.equal(result.records[0].candidate_utc_time, null);
  assert.equal(result.records[0].applied_offset_seconds, null);
});

test("rejects a missing or invalid payload", () => {
  assert.equal(
    validateDiagnosticPayload(null).error,
    "INVALID_DIAGNOSTIC_PAYLOAD"
  );

  assert.equal(
    validateDiagnosticPayload([]).error,
    "INVALID_DIAGNOSTIC_PAYLOAD"
  );
});

test("rejects a missing batch identifier", () => {
  const result = validateDiagnosticPayload(
    makePayload([makeRecord()], { batch_id: "   " })
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_BATCH_ID");
});

test("rejects an empty records array", () => {
  const result = validateDiagnosticPayload(
    makePayload([])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_OR_EMPTY_RECORDS");
});

test("rejects more than 100 records in one batch", () => {
  const records = Array.from(
    { length: 101 },
    () => makeRecord()
  );

  const result = validateDiagnosticPayload(
    makePayload(records)
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "TOO_MANY_DIAGNOSTIC_RECORDS");
});

test("rejects a record from an unexpected broker server", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({
        broker_server_id: "Another-MT5-Server"
      })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_BROKER_SERVER_ID");
});

test("rejects an invalid symbol", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ symbol: "eurusd" })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_SYMBOL");
});

test("rejects an unsupported timeframe", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ timeframe: "M1" })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "UNSUPPORTED_TIMEFRAME");
});

test("rejects an invalid original server timestamp", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ original_server_time: 0 })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(
    result.error,
    "INVALID_ORIGINAL_SERVER_TIMESTAMP"
  );
});

test("rejects an invalid candidate UTC timestamp", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ candidate_utc_time: -1 })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(
    result.error,
    "INVALID_CANDIDATE_UTC_TIMESTAMP"
  );
});

test("rejects an unreasonable or malformed offset", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ applied_offset_seconds: 7250 })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_APPLIED_OFFSET");
});

test("rejects an incomplete candidate and offset pair", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({
        candidate_utc_time: null,
        applied_offset_seconds: 10800
      })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INCOMPLETE_CONVERSION_PAIR");
});

test("rejects a candidate UTC timestamp inconsistent with the offset", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({
        candidate_utc_time: SERVER_TIME - 7200,
        applied_offset_seconds: 10800
      })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "CANDIDATE_TIMESTAMP_MISMATCH");
});

test("rejects an invalid offset measurement timestamp", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ offset_measured_at_utc: 0 })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(
    result.error,
    "INVALID_OFFSET_MEASUREMENT_TIMESTAMP"
  );
});

test("rejects a missing timestamp source", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ timestamp_source: " " })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_TIMESTAMP_SOURCE");
});

test("rejects a missing conversion rule version", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ conversion_rule_version: "" })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(
    result.error,
    "INVALID_CONVERSION_RULE_VERSION"
  );
});

test("rejects an invalid source payload", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({ source_payload_json: [] })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_SOURCE_PAYLOAD");
});

test("rejects an oversized individual source payload", () => {
  const result = validateDiagnosticPayload(
    makePayload([
      makeRecord({
        source_payload_json: {
          data: "x".repeat(17000)
        }
      })
    ])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "SOURCE_PAYLOAD_TOO_LARGE");
});

test("rejects a batch exceeding the total source payload limit", () => {
  const records = Array.from(
    { length: 20 },
    () => makeRecord({
      source_payload_json: {
        data: "x".repeat(15000)
      }
    })
  );

  const result = validateDiagnosticPayload(
    makePayload(records)
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "DIAGNOSTIC_BATCH_TOO_LARGE");
});

test("normalizes source payload objects into JSON strings", () => {
  const result = validateDiagnosticPayload(makePayload());

  assert.equal(result.valid, true);
  assert.equal(
    typeof result.records[0].source_payload_json,
    "string"
  );

  const parsed = JSON.parse(
    result.records[0].source_payload_json
  );

  assert.equal(
    parsed.original_server_time,
    SERVER_TIME
  );
});

test("does not modify the original input record", () => {
  const record = makeRecord();
  const originalTimestamp = record.original_server_time;

  validateDiagnosticPayload(makePayload([record]));

  assert.equal(
    record.original_server_time,
    originalTimestamp
  );

  assert.equal(
    typeof record.source_payload_json,
    "object"
  );
});

test("rejects a malformed record inside a batch", () => {
  const result = validateDiagnosticPayload(
    makePayload([null])
  );

  assert.equal(result.valid, false);
  assert.equal(result.error, "INVALID_DIAGNOSTIC_RECORD");
  assert.equal(result.record_index, 0);
});
