
/**
 * TensoFX V3
 * Independent Timestamp Resolver
 *
 * Version: 1.1.0
 *
 * Purpose:
 * Resolve original MT5 server timestamps into candidate UTC timestamps
 * using the evidence-backed UTC offset registry.
 *
 * IMPORTANT:
 * - This module is independent of the production candle pipeline.
 * - It performs no database reads or writes.
 * - It never modifies the original server timestamp.
 * - It never assumes a broker offset or DST calendar.
 * - Only one unambiguous VERIFIED registry match is accepted.
 * - VERIFIED entries require a rule version and evidence reference.
 */

const VALID_CONFIDENCE = new Set([
  "VERIFIED",
  "PROVISIONAL",
  "UNKNOWN"
]);

const MAX_OFFSET_SECONDS = 50400;

function unresolved(reason, details = {}) {
  return {
    status: "UNRESOLVED",
    accepted: false,
    original_server_time: null,
    candidate_utc_time: null,
    applied_offset_seconds: null,
    registry_id: null,
    confidence: "UNKNOWN",
    reason,
    candidates: [],
    ...details
  };
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
}

function isValidRegistryEntry(entry) {
  if (
    !entry ||
    typeof entry !== "object" ||
    Array.isArray(entry)
  ) {
    return false;
  }

  if (
    !isNonEmptyString(entry.registry_id) ||
    !isNonEmptyString(entry.broker_server_id) ||
    !isPositiveSafeInteger(entry.effective_utc_from) ||
    !Number.isSafeInteger(entry.utc_offset_seconds) ||
    Math.abs(entry.utc_offset_seconds) > MAX_OFFSET_SECONDS ||
    entry.utc_offset_seconds % 900 !== 0 ||
    !VALID_CONFIDENCE.has(entry.confidence)
  ) {
    return false;
  }

  if (
    entry.effective_utc_to !== null &&
    entry.effective_utc_to !== undefined &&
    (
      !isPositiveSafeInteger(entry.effective_utc_to) ||
      entry.effective_utc_to <= entry.effective_utc_from
    )
  ) {
    return false;
  }

  // A VERIFIED offset must have traceable conversion provenance.
  if (
    entry.confidence === "VERIFIED" &&
    (
      !isNonEmptyString(entry.rule_version) ||
      !isNonEmptyString(entry.evidence_reference)
    )
  ) {
    return false;
  }

  return true;
}

function isInsideUtcPeriod(candidateUtc, entry) {
  const startsAtOrAfterBeginning =
    candidateUtc >= entry.effective_utc_from;

  const beforeEnd =
    entry.effective_utc_to === null ||
    entry.effective_utc_to === undefined ||
    candidateUtc < entry.effective_utc_to;

  return startsAtOrAfterBeginning && beforeEnd;
}

/**
 * Resolve an original MT5 server timestamp.
 *
 * @param {Object} input
 * @param {number} input.originalServerTime
 *   Original MT5 server timestamp in Unix-style seconds.
 *
 * @param {string} input.brokerServerId
 *   Exact broker/server identifier used in the registry.
 *
 * @param {Array<Object>} input.registryEntries
 *   Registry rows containing:
 *   registry_id
 *   broker_server_id
 *   effective_utc_from
 *   effective_utc_to
 *   utc_offset_seconds
 *   confidence
 *   rule_version
 *   evidence_reference
 *
 * @returns {Object}
 */
export function resolveTimestamp({
  originalServerTime,
  brokerServerId,
  registryEntries
} = {}) {
  if (!isPositiveSafeInteger(originalServerTime)) {
    return unresolved(
      "INVALID_ORIGINAL_SERVER_TIMESTAMP"
    );
  }

  if (
    typeof brokerServerId !== "string" ||
    brokerServerId.trim() === ""
  ) {
    return unresolved(
      "INVALID_BROKER_SERVER_ID",
      {
        original_server_time: originalServerTime
      }
    );
  }

  if (!Array.isArray(registryEntries)) {
    return unresolved(
      "INVALID_REGISTRY_INPUT",
      {
        original_server_time: originalServerTime
      }
    );
  }

  const matchingBrokerEntries = registryEntries.filter(
    entry =>
      entry &&
      entry.broker_server_id === brokerServerId
  );

  if (matchingBrokerEntries.length === 0) {
    return unresolved(
      "NO_REGISTRY_ENTRIES_FOR_BROKER",
      {
        original_server_time: originalServerTime,
        broker_server_id: brokerServerId
      }
    );
  }

  // Fail closed if any entry for this broker is malformed.
  for (const entry of matchingBrokerEntries) {
    if (!isValidRegistryEntry(entry)) {
      return unresolved(
        "INVALID_REGISTRY_ENTRY",
        {
          original_server_time: originalServerTime,
          broker_server_id: brokerServerId
        }
      );
    }
  }

  const candidates = [];

  for (const entry of matchingBrokerEntries) {
    const candidateUtc =
      originalServerTime - entry.utc_offset_seconds;

    if (!Number.isSafeInteger(candidateUtc) || candidateUtc <= 0) {
      continue;
    }

    if (!isInsideUtcPeriod(candidateUtc, entry)) {
      continue;
    }

    candidates.push({
      registry_id: entry.registry_id,
      candidate_utc_time: candidateUtc,
      applied_offset_seconds: entry.utc_offset_seconds,
      confidence: entry.confidence,
      rule_version: entry.rule_version ?? null,
      evidence_reference: entry.evidence_reference ?? null
    });
  }

  if (candidates.length === 0) {
    return unresolved(
      "NO_MATCHING_UTC_PERIOD",
      {
        original_server_time: originalServerTime,
        broker_server_id: brokerServerId
      }
    );
  }

  // More than one matching registry record is not safe to resolve.
  // This includes repeated local times during a clock rollback.
  if (candidates.length > 1) {
    return {
      status: "AMBIGUOUS",
      accepted: false,
      original_server_time: originalServerTime,
      candidate_utc_time: null,
      applied_offset_seconds: null,
      registry_id: null,
      confidence: "UNKNOWN",
      reason: "MULTIPLE_REGISTRY_MATCHES",
      broker_server_id: brokerServerId,
      candidates
    };
  }

  const match = candidates[0];

  if (match.confidence !== "VERIFIED") {
    return {
      status: match.confidence === "PROVISIONAL"
        ? "PROVISIONAL"
        : "UNRESOLVED",
      accepted: false,
      original_server_time: originalServerTime,
      candidate_utc_time: match.candidate_utc_time,
      applied_offset_seconds: match.applied_offset_seconds,
      registry_id: match.registry_id,
      confidence: match.confidence,
      rule_version: match.rule_version,
      evidence_reference: match.evidence_reference,
      reason: match.confidence === "PROVISIONAL"
        ? "REGISTRY_EVIDENCE_NOT_VERIFIED"
        : "REGISTRY_CONFIDENCE_UNKNOWN",
      broker_server_id: brokerServerId,
      candidates
    };
  }

  return {
    status: "RESOLVED",
    accepted: true,
    original_server_time: originalServerTime,
    candidate_utc_time: match.candidate_utc_time,
    applied_offset_seconds: match.applied_offset_seconds,
    registry_id: match.registry_id,
    confidence: "VERIFIED",
    rule_version: match.rule_version,
    evidence_reference: match.evidence_reference,
    reason: "SINGLE_VERIFIED_REGISTRY_MATCH",
    broker_server_id: brokerServerId,
    candidates
  };
}

export default resolveTimestamp;
