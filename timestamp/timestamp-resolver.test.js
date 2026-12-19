
import test from "node:test";
import assert from "node:assert/strict";

import { resolveTimestamp } from "./timestamp-resolver.js";

const BROKER = "TemplerFX-MT5";
const UTC_TIME = 1800000000;

function makeRegistryEntry(overrides = {}) {
  return {
    registry_id: "registry-test-001",
    broker_server_id: BROKER,
    effective_utc_from: UTC_TIME - 86400,
    effective_utc_to: UTC_TIME + 86400,
    utc_offset_seconds: 10800,
    confidence: "VERIFIED",
    rule_version: "timestamp-engine-v1",
    evidence_reference: "test-evidence-001",
    ...overrides
  };
}

test("resolves a single VERIFIED UTC offset", () => {
  const offset = 10800;

  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + offset,
    brokerServerId: BROKER,
    registryEntries: [makeRegistryEntry()]
  });

  assert.equal(result.status, "RESOLVED");
  assert.equal(result.accepted, true);
  assert.equal(result.original_server_time, UTC_TIME + offset);
  assert.equal(result.candidate_utc_time, UTC_TIME);
  assert.equal(result.applied_offset_seconds, offset);
  assert.equal(result.confidence, "VERIFIED");
});

test("does not accept a PROVISIONAL registry entry", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({ confidence: "PROVISIONAL" })
    ]
  });

  assert.equal(result.status, "PROVISIONAL");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "REGISTRY_EVIDENCE_NOT_VERIFIED");
});

test("does not accept an UNKNOWN registry entry", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({ confidence: "UNKNOWN" })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "REGISTRY_CONFIDENCE_UNKNOWN");
});

test("rejects a VERIFIED entry without a rule version", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({ rule_version: null })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "INVALID_REGISTRY_ENTRY");
});

test("rejects a VERIFIED entry with a blank rule version", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({ rule_version: "   " })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "INVALID_REGISTRY_ENTRY");
});

test("rejects a VERIFIED entry without an evidence reference", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({ evidence_reference: null })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "INVALID_REGISTRY_ENTRY");
});

test("rejects a VERIFIED entry with a blank evidence reference", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({ evidence_reference: "   " })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "INVALID_REGISTRY_ENTRY");
});

test("rejects an invalid original timestamp", () => {
  const result = resolveTimestamp({
    originalServerTime: 0,
    brokerServerId: BROKER,
    registryEntries: [makeRegistryEntry()]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "INVALID_ORIGINAL_SERVER_TIMESTAMP");
});

test("rejects a missing broker server ID", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: "",
    registryEntries: [makeRegistryEntry()]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "INVALID_BROKER_SERVER_ID");
});

test("rejects invalid registry input", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: null
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "INVALID_REGISTRY_INPUT");
});

test("returns unresolved when no registry exists for the broker", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: []
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "NO_REGISTRY_ENTRIES_FOR_BROKER");
});

test("does not use an entry belonging to another broker", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({
        broker_server_id: "Another-Broker"
      })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "NO_REGISTRY_ENTRIES_FOR_BROKER");
});

test("returns unresolved when the timestamp falls outside all UTC periods", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({
        effective_utc_from: UTC_TIME + 1000,
        effective_utc_to: UTC_TIME + 2000
      })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "NO_MATCHING_UTC_PERIOD");
});

test("uses the UTC period start as an inclusive boundary", () => {
  const entry = makeRegistryEntry({
    effective_utc_from: UTC_TIME,
    effective_utc_to: UTC_TIME + 3600
  });

  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [entry]
  });

  assert.equal(result.status, "RESOLVED");
  assert.equal(result.candidate_utc_time, UTC_TIME);
});

test("uses the UTC period end as an exclusive boundary", () => {
  const entry = makeRegistryEntry({
    effective_utc_from: UTC_TIME - 3600,
    effective_utc_to: UTC_TIME
  });

  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [entry]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "NO_MATCHING_UTC_PERIOD");
});

test("returns ambiguous when multiple registry entries match", () => {
  const entries = [
    makeRegistryEntry({
      registry_id: "registry-plus-two",
      utc_offset_seconds: 7200,
      effective_utc_from: UTC_TIME - 86400,
      effective_utc_to: UTC_TIME + 86400
    }),
    makeRegistryEntry({
      registry_id: "registry-plus-three",
      utc_offset_seconds: 10800,
      effective_utc_from: UTC_TIME - 86400,
      effective_utc_to: UTC_TIME + 86400
    })
  ];

  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: entries
  });

  assert.equal(result.status, "AMBIGUOUS");
  assert.equal(result.accepted, false);
  assert.equal(result.candidate_utc_time, null);
  assert.equal(result.candidates.length, 2);
});

test("fails closed when a matching broker registry entry is malformed", () => {
  const result = resolveTimestamp({
    originalServerTime: UTC_TIME + 10800,
    brokerServerId: BROKER,
    registryEntries: [
      makeRegistryEntry({
        utc_offset_seconds: 10801
      })
    ]
  });

  assert.equal(result.status, "UNRESOLVED");
  assert.equal(result.reason, "INVALID_REGISTRY_ENTRY");
});

test("preserves the original server timestamp", () => {
  const originalTime = UTC_TIME + 10800;

  const result = resolveTimestamp({
    originalServerTime: originalTime,
    brokerServerId: BROKER,
    registryEntries: [makeRegistryEntry()]
  });

  assert.equal(result.original_server_time, originalTime);
  assert.equal(result.candidate_utc_time, UTC_TIME);
});
