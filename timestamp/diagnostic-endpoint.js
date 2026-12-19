
/**
 * TensoFX V3
 * Isolated Timestamp Diagnostic Endpoint
 *
 * Version: 1.1.0
 *
 * Route: POST /api/timestamp-diagnostics
 *
 * Safety:
 * - Uses existing TENSOFX_API_KEY authentication.
 * - Writes only to timestamp_conversion_audit.
 * - Uses transactional D1 batch persistence.
 * - Never modifies production candles or market snapshots.
 * - Preserves original MT5 server timestamps.
 * - Does not create historical offset registry entries.
 */

import {
  validateDiagnosticPayload
} from "./diagnostic-payload-validator.js";

const MAX_REQUEST_BYTES = 512 * 1024;

const APP_URL =
  "https://tensofx-v4.tensonnthambo35.workers.dev";

const corsHeaders = {
  "Access-Control-Allow-Origin": APP_URL,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function handleTimestampDiagnostics(request, env) {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const authHeader =
    request.headers.get("Authorization") || "";

  if (
    !env.TENSOFX_API_KEY ||
    authHeader !== `Bearer ${env.TENSOFX_API_KEY}`
  ) {
    return json({ error: "Unauthorized" }, 401);
  }

  if (!env.MARKET_DB) {
    return json({
      error: "Timestamp audit database is not configured",
      binding: "MARKET_DB"
    }, 503);
  }

  const contentLengthHeader =
    request.headers.get("Content-Length");

  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);

    if (
      !Number.isSafeInteger(contentLength) ||
      contentLength < 0 ||
      contentLength > MAX_REQUEST_BYTES
    ) {
      return json({
        error: "Diagnostic request is too large"
      }, 413);
    }
  }

  let rawBody;

  try {
    rawBody = await request.text();
  } catch {
    return json({
      error: "Unable to read request body"
    }, 400);
  }

  const actualBytes =
    new TextEncoder().encode(rawBody).length;

  if (actualBytes > MAX_REQUEST_BYTES) {
    return json({
      error: "Diagnostic request is too large"
    }, 413);
  }

  let body;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const validation = validateDiagnosticPayload(body);

  if (!validation.valid) {
    return json({
      error: "Diagnostic payload validation failed",
      reason: validation.error,
      record_index: validation.record_index ?? null
    }, 400);
  }

  const receivedAt = new Date().toISOString();

  try {
    // Prepare every statement before executing the batch.
    // D1 batch provides transactional execution.
    const statements = await Promise.all(
      validation.records.map(async record => {
        const sourcePayloadHash = await sha256(
          record.source_payload_json
        );

        // Stable identifier makes identical retries idempotent.
        const auditId = await sha256(
          `${validation.batch_id}:${JSON.stringify(record)}`
        );

        const validationDetails = JSON.stringify({
          timestamp_source: record.timestamp_source,
          offset_measured_at_utc:
            record.offset_measured_at_utc,
          collection_method: "timestamp-diagnostics-api",
          collection_version: "1.1.0"
        });

        return env.MARKET_DB.prepare(`
          INSERT OR IGNORE INTO timestamp_conversion_audit (
            audit_id,
            source_batch_id,
            broker_server_id,
            symbol,
            timeframe,
            original_server_time,
            candidate_utc_time,
            applied_offset_seconds,
            registry_id,
            conversion_rule_version,
            evidence_reference,
            confidence,
            validation_status,
            production_bar_time,
            source_payload_json,
            source_payload_hash,
            validation_details_json,
            created_at,
            updated_at
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL,
            'UNKNOWN', 'PENDING', NULL, ?, ?, ?, ?, ?
          )
        `).bind(
          auditId,
          validation.batch_id,
          record.broker_server_id,
          record.symbol,
          record.timeframe,
          record.original_server_time,
          record.candidate_utc_time,
          record.applied_offset_seconds,
          record.conversion_rule_version,
          record.source_payload_json,
          sourcePayloadHash,
          validationDetails,
          receivedAt,
          receivedAt
        );
      })
    );

    // Execute all records as one transactional batch.
    const results = await env.MARKET_DB.batch(statements);

    let inserted = 0;
    let duplicates = 0;

    for (const result of results) {
      if (result.meta?.changes > 0) {
        inserted++;
      } else {
        duplicates++;
      }
    }

    return json({
      status: "diagnostics_saved",
      batch_id: validation.batch_id,
      received: validation.record_count,
      inserted,
      duplicates,
      confidence: "UNKNOWN",
      validation_status: "PENDING",
      received_at: receivedAt,
      production_market_data_modified: false
    }, 201);

  } catch {
    // Do not expose SQL details, credentials or internal payloads.
    return json({
      error: "Unable to save timestamp diagnostics",
      batch_saved: false
    }, 500);
  }
}
