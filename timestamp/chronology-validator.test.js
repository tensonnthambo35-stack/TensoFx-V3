
import test from "node:test";
import assert from "node:assert/strict";

import { validateChronology } from "./chronology-validator.js";
import { resolveTimestamp } from "./timestamp-resolver.js";

const BROKER = "TemplerFX-MT5";

function makeResolvedBar(candidateUtc, offsetSeconds, registryId) {
  const result = resolveTimestamp({
    originalServerTime: candidateUtc + offsetSeconds,
    brokerServerId: BROKER,
    registryEntries: [{
      registry_id: registryId,
      broker_server_id: BROKER,
      effective_utc_from: candidateUtc - 86400,
      effective_utc_to: candidateUtc + 86400,
      utc_offset_seconds: offsetSeconds,
      confidence: "VERIFIED",
      rule_version: "timestamp-engine-v1",
      evidence_reference: `test-evidence-${registryId}`
    }]
  });

  assert.equal(result.status, "RESOLVED");
  assert.equal(result.accepted, true);

  return {
    time: candidateUtc,
    timestamp_resolution: result
  };
}

test("accepts a valid M5 sequence", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100000 },
      { time: 100300 },
      { time: 100600 }
    ]
  });

  assert.equal(result.status, "VALID");
  assert.equal(result.accepted, true);
  assert.equal(result.checked_intervals, 2);
});

test("accepts a valid M15 sequence", () => {
  const result = validateChronology({
    timeframe: "M15",
    bars: [
      { time: 100000 },
      { time: 100900 }
    ]
  });

  assert.equal(result.status, "VALID");
});

test("accepts a valid H1 sequence", () => {
  const result = validateChronology({
    timeframe: "H1",
    bars: [
      { time: 100000 },
      { time: 103600 }
    ]
  });

  assert.equal(result.status, "VALID");
});

test("accepts a valid H4 sequence", () => {
  const result = validateChronology({
    timeframe: "H4",
    bars: [
      { time: 100000 },
      { time: 114400 }
    ]
  });

  assert.equal(result.status, "VALID");
});

test("accepts a valid D1 sequence", () => {
  const result = validateChronology({
    timeframe: "D1",
    bars: [
      { time: 100000 },
      { time: 186400 }
    ]
  });

  assert.equal(result.status, "VALID");
});

test("detects duplicate candle timestamps", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100000 },
      { time: 100000 }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "DUPLICATE_TIMESTAMP"
    )
  );
});

test("detects out-of-order candles", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100300 },
      { time: 100000 }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "OUT_OF_ORDER"
    )
  );
});

test("identifies a gap without rejecting the sequence", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100000 },
      { time: 100900 }
    ]
  });

  assert.equal(result.status, "VALID_WITH_GAPS");
  assert.equal(result.accepted, false);
  assert.equal(result.gap_count, 1);
  assert.equal(result.estimated_missing_intervals, 2);
});

test("does not estimate missing candles for an irregular gap", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100000 },
      { time: 100750 }
    ]
  });

  assert.equal(result.status, "VALID_WITH_GAPS");
  assert.equal(result.estimated_missing_intervals, 0);

  const gap = result.issues.find(issue =>
    issue.type === "TIME_GAP"
  );

  assert.equal(gap.estimated_missing_intervals, null);
});

test("requires review for an unexplained short interval", () => {
  const result = validateChronology({
    timeframe: "H1",
    bars: [
      { time: 100000 },
      { time: 101800 }
    ]
  });

  assert.equal(result.status, "REVIEW_REQUIRED");
  assert.equal(result.accepted, false);
});

test("rejects duplicate UTC instants even when verified server offsets differ", () => {
  const result = validateChronology({
    timeframe: "H1",
    bars: [
      makeResolvedBar(100000, 7200, "registry-plus-two"),
      makeResolvedBar(100000, 10800, "registry-plus-three")
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "DUPLICATE_TIMESTAMP"
    )
  );
});

test("accepts the expected UTC interval across a verified UTC+2 to UTC+3 transition", () => {
  const result = validateChronology({
    timeframe: "H4",
    bars: [
      makeResolvedBar(100000, 7200, "registry-before-transition"),
      makeResolvedBar(110800, 10800, "registry-after-transition")
    ]
  });

  assert.equal(result.status, "VALID");
});

test("rejects a verified resolution with an invalid applied offset", () => {
  const first = makeResolvedBar(
    100000,
    7200,
    "registry-invalid-offset"
  );

  const second = makeResolvedBar(
    100300,
    7200,
    "registry-invalid-offset-2"
  );

  first.timestamp_resolution.applied_offset_seconds = 7250;
  second.timestamp_resolution.applied_offset_seconds = 7250;

  const result = validateChronology({
    timeframe: "M5",
    bars: [first, second]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "INVALID_OFFSET_PROVENANCE" &&
      issue.reason === "INVALID_VERIFIED_OFFSET"
    )
  );
});

test("rejects an offset supplied without verified resolver provenance", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      {
        time: 100000,
        applied_offset_seconds: 7200
      },
      {
        time: 100300,
        applied_offset_seconds: 7200
      }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "INVALID_OFFSET_PROVENANCE" &&
      issue.reason === "OFFSET_REQUIRES_VERIFIED_RESOLVER_RESULT"
    )
  );
});

test("rejects a resolver timestamp that differs from the candle timestamp", () => {
  const bar = makeResolvedBar(
    100000,
    7200,
    "registry-timestamp-mismatch"
  );

  bar.time = 100300;

  const result = validateChronology({
    timeframe: "M5",
    bars: [
      bar,
      { time: 100600 }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "INVALID_OFFSET_PROVENANCE" &&
      issue.reason === "RESOLVED_TIMESTAMP_MISMATCH"
    )
  );
});

test("rejects unsupported timeframes", () => {
  const result = validateChronology({
    timeframe: "M1",
    bars: [
      { time: 100000 },
      { time: 100060 }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.equal(result.reason, "UNSUPPORTED_TIMEFRAME");
});

test("rejects an empty candle sequence", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: []
  });

  assert.equal(result.status, "REJECTED");
  assert.equal(result.reason, "INVALID_OR_EMPTY_BAR_SEQUENCE");
});

test("rejects invalid candle timestamps", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100000 },
      { time: -1 }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "INVALID_TIMESTAMP"
    )
  );
});

test("does not silently sort candles into chronological order", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      { time: 100600 },
      { time: 100300 },
      { time: 100900 }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "OUT_OF_ORDER"
    )
  );
});
