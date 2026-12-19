
import test from "node:test";
import assert from "node:assert/strict";

import { validateChronology } from "./chronology-validator.js";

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

test("rejects duplicate UTC instants even when server offsets differ", () => {
  const result = validateChronology({
    timeframe: "H1",
    bars: [
      {
        time: 100000,
        applied_offset_seconds: 7200
      },
      {
        time: 100000,
        applied_offset_seconds: 10800
      }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "DUPLICATE_TIMESTAMP"
    )
  );
});

test("accepts the expected UTC interval across a UTC+2 to UTC+3 transition", () => {
  const result = validateChronology({
    timeframe: "H4",
    bars: [
      {
        time: 100000,
        applied_offset_seconds: 7200
      },
      {
        time: 110800,
        applied_offset_seconds: 10800
      }
    ]
  });

  assert.equal(result.status, "VALID");
});

test("rejects an invalid applied offset", () => {
  const result = validateChronology({
    timeframe: "M5",
    bars: [
      {
        time: 100000,
        applied_offset_seconds: 7250
      },
      {
        time: 100300,
        applied_offset_seconds: 7250
      }
    ]
  });

  assert.equal(result.status, "REJECTED");
  assert.ok(
    result.issues.some(issue =>
      issue.type === "INVALID_OFFSET"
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
