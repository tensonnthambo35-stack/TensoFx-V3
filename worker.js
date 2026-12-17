
import { createAuth } from "./auth.js";

const APP_URL = "https://tensofx-v4.tensonnthambo35.workers.dev";

const ALLOWED_TIMEFRAMES = new Set(["M5", "M15", "H1", "H4", "D1"]);
const MAX_CANDLE_GROUPS = 20;
const MAX_BARS_PER_GROUP = 500;
const MAX_TOTAL_BARS = 5000;
const CANDLE_BATCH_SIZE = 250;
const MAX_CANDLE_RETRIEVAL = 2000;
const MAX_EVIDENCE_ANNOTATIONS = 100;
const MAX_EVIDENCE_BODY_SIZE = 1024 * 1024;
const MAX_ANNOTATION_SIZE = 65536;

const EVIDENCE_GEOMETRIES = new Set([
  "LINE", "ZONE", "MARKER", "RANGE", "TRENDLINE"
]);

const EVIDENCE_DIRECTIONS = new Set([
  "BULLISH", "BEARISH", "NEUTRAL"
]);

const EVIDENCE_STATUSES = new Set([
  "DETECTED",
  "CANDIDATE",
  "FORMING",
  "QUALIFIED",
  "PARTIALLY_MITIGATED",
  "MIDPOINT_REACHED",
  "FULLY_MITIGATED",
  "INVALIDATED",
  "EXPIRED"
]);

const EVIDENCE_IMPORTANCE = new Set([
  "LOW", "MEDIUM", "HIGH", "CRITICAL"
]);

const EVIDENCE_DATA_STATUSES = new Set([
  "FRESH", "HISTORICAL", "STALE", "UNKNOWN"
]);

const corsHeaders = {
  "Access-Control-Allow-Origin": APP_URL,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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

function validSymbol(symbol) {
  return (
    typeof symbol === "string" &&
    /^[A-Z0-9._-]{1,20}$/.test(symbol)
  );
}

function validCandle(candle) {
  if (!candle || typeof candle !== "object") return false;

  const { time, open, high, low, close } = candle;

  if (
    !Number.isFinite(time) ||
    time <= 0 ||
    !Number.isFinite(open) ||
    !Number.isFinite(high) ||
    !Number.isFinite(low) ||
    !Number.isFinite(close) ||
    open <= 0 ||
    high <= 0 ||
    low <= 0 ||
    close <= 0 ||
    high < low ||
    high < open ||
    high < close ||
    low > open ||
    low > close
  ) {
    return false;
  }

  for (const field of ["tick_volume", "spread", "real_volume"]) {
    if (
      candle[field] !== undefined &&
      (
        !Number.isFinite(candle[field]) ||
        candle[field] < 0
      )
    ) {
      return false;
    }
  }

  return true;
}

function validateCandles(groups) {
  if (!Array.isArray(groups)) {
    return { valid: false, error: "Candles must be an array" };
  }

  if (groups.length > MAX_CANDLE_GROUPS) {
    return { valid: false, error: "Too many candle groups" };
  }

  let totalBars = 0;
  const validatedGroups = [];
  const seenGroups = new Set();

  for (const group of groups) {
    if (
      !group ||
      typeof group !== "object" ||
      !validSymbol(group.symbol) ||
      !ALLOWED_TIMEFRAMES.has(group.timeframe) ||
      !Array.isArray(group.bars) ||
      group.bars.length === 0 ||
      group.bars.length > MAX_BARS_PER_GROUP
    ) {
      return { valid: false, error: "Invalid candle group" };
    }

    const groupKey = `${group.symbol}:${group.timeframe}`;

    if (seenGroups.has(groupKey)) {
      return { valid: false, error: "Duplicate candle group" };
    }

    seenGroups.add(groupKey);
    totalBars += group.bars.length;

    if (totalBars > MAX_TOTAL_BARS) {
      return {
        valid: false,
        error: "Candle upload exceeds the total bar limit"
      };
    }

    for (const candle of group.bars) {
      if (!validCandle(candle)) {
        return {
          valid: false,
          error: `Invalid candle in ${groupKey}`
        };
      }
    }

    const sortedBars = [...group.bars].sort(
      (a, b) => a.time - b.time
    );

    for (let i = 1; i < sortedBars.length; i++) {
      if (sortedBars[i].time === sortedBars[i - 1].time) {
        return {
          valid: false,
          error: `Duplicate candle timestamp in ${groupKey}`
        };
      }
    }

    validatedGroups.push({
      symbol: group.symbol,
      timeframe: group.timeframe,
      bars: sortedBars
    });
  }

  return {
    valid: true,
    groups: validatedGroups,
    totalBars
  };
}

async function persistCandles(
  db,
  groups,
  updatedAt,
  writeMode = "live"
) {
  const statements = [];

  const updateGuard = writeMode === "live"
    ? `
      WHERE
        CAST(strftime('%s', excluded.updated_at) AS INTEGER)
        -
        CAST(strftime('%s', market_candles.updated_at) AS INTEGER)
        >= 30
    `
    : "";

  const sql = `
    INSERT INTO market_candles (
      symbol, timeframe, bar_time, open, high, low, close,
      tick_volume, spread, real_volume, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(symbol, timeframe, bar_time)
    DO UPDATE SET
      open = excluded.open,
      high = excluded.high,
      low = excluded.low,
      close = excluded.close,
      tick_volume = excluded.tick_volume,
      spread = excluded.spread,
      real_volume = excluded.real_volume,
      updated_at = excluded.updated_at
    ${updateGuard}
  `;

  for (const group of groups) {
    for (const candle of group.bars) {
      statements.push(
        db.prepare(sql).bind(
          group.symbol,
          group.timeframe,
          Math.floor(candle.time),
          candle.open,
          candle.high,
          candle.low,
          candle.close,
          candle.tick_volume ?? 0,
          candle.spread ?? 0,
          candle.real_volume ?? 0,
          updatedAt
        )
      );
    }
  }

  for (let i = 0; i < statements.length; i += CANDLE_BATCH_SIZE) {
    await db.batch(
      statements.slice(i, i + CANDLE_BATCH_SIZE)
    );
  }

  return statements.length;
}

async function saveLatestSnapshot(db, snapshot) {
  await db.prepare(`
    INSERT INTO market_latest_prices (id, snapshot_json, received_at)
    VALUES (1, ?, ?)
    ON CONFLICT(id)
    DO UPDATE SET
      snapshot_json = excluded.snapshot_json,
      received_at = excluded.received_at
  `).bind(
    JSON.stringify(snapshot),
    snapshot.received_at
  ).run();
}

async function getAuthenticatedUser(request, env) {
  const auth = createAuth(env);

  const session = await auth.api.getSession({
    headers: request.headers
  });

  return session?.user || null;
}

/* =========================================================
   PAPER ACCOUNT
   ========================================================= */

async function handlePaperAccount(request, env) {
  let user;

  try {
    user = await getAuthenticatedUser(request, env);
  } catch (error) {
    console.error("Paper account authentication failed:", error);
    return json({ error: "Unable to verify your session" }, 503);
  }

  if (!user) {
    return json({ error: "Authentication required" }, 401);
  }

  if (request.method === "GET") {
    try {
      const account = await env.DB.prepare(`
        SELECT
          account_id, account_name, currency,
          initial_balance, balance, risk_mode,
          risk_value, daily_loss_limit_pct,
          status, created_at, updated_at, blown_at
        FROM paper_accounts
        WHERE user_id = ?
          AND status = 'ACTIVE'
        LIMIT 1
      `).bind(user.id).first();

      if (!account) {
        return json({ status: "not_created", account: null });
      }

      return json({ status: "active", account });
    } catch (error) {
      console.error("Paper account read failed:", error);
      return json({ error: "Unable to retrieve paper account" }, 500);
    }
  }

  if (request.method === "POST") {
    let body;

    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const initialBalance = body.initial_balance;
    const riskMode = body.risk_mode ?? "percent";
    const riskValue = body.risk_value ?? 1;
    const dailyLossLimit = body.daily_loss_limit_pct ?? 3;
    const currency = body.currency ?? "USD";
    const accountName = body.account_name ?? "Paper Account";

    if (
      !Number.isFinite(initialBalance) ||
      initialBalance <= 0 ||
      initialBalance > 1000000000
    ) {
      return json({
        error: "Initial balance must be greater than zero and within the allowed limit"
      }, 400);
    }

    if (!["fixed", "percent"].includes(riskMode)) {
      return json({ error: "Risk mode must be fixed or percent" }, 400);
    }

    if (
      !Number.isFinite(riskValue) ||
      riskValue <= 0 ||
      riskValue > 1000000 ||
      (riskMode === "percent" && riskValue > 100)
    ) {
      return json({ error: "Invalid risk value" }, 400);
    }

    if (
      !Number.isFinite(dailyLossLimit) ||
      dailyLossLimit <= 0 ||
      dailyLossLimit > 100
    ) {
      return json({
        error: "Daily loss limit must be greater than zero and no more than 100 percent"
      }, 400);
    }

    if (
      typeof currency !== "string" ||
      !/^[A-Z]{3}$/.test(currency)
    ) {
      return json({
        error: "Currency must be a valid three-letter uppercase code"
      }, 400);
    }

    if (
      typeof accountName !== "string" ||
      accountName.trim().length === 0 ||
      accountName.trim().length > 40
    ) {
      return json({
        error: "Account name must contain between 1 and 40 characters"
      }, 400);
    }

    try {
      const existing = await env.DB.prepare(`
        SELECT account_id
        FROM paper_accounts
        WHERE user_id = ?
          AND status = 'ACTIVE'
        LIMIT 1
      `).bind(user.id).first();

      if (existing) {
        return json({
          error: "An active paper account already exists",
          account_id: existing.account_id
        }, 409);
      }

      const now = new Date().toISOString();
      const accountId = crypto.randomUUID();

      await env.DB.prepare(`
        INSERT INTO paper_accounts (
          account_id, user_id, account_name, currency,
          initial_balance, balance, risk_mode, risk_value,
          daily_loss_limit_pct, status, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
      `).bind(
        accountId,
        user.id,
        accountName.trim(),
        currency,
        initialBalance,
        initialBalance,
        riskMode,
        riskValue,
        dailyLossLimit,
        now,
        now
      ).run();

      const account = await env.DB.prepare(`
        SELECT
          account_id, account_name, currency,
          initial_balance, balance, risk_mode,
          risk_value, daily_loss_limit_pct,
          status, created_at, updated_at, blown_at
        FROM paper_accounts
        WHERE account_id = ?
          AND user_id = ?
        LIMIT 1
      `).bind(accountId, user.id).first();

      return json({ status: "created", account }, 201);
    } catch (error) {
      console.error("Paper account creation failed:", error);

      if (String(error?.message || "").toLowerCase().includes("unique")) {
        return json({
          error: "An active paper account already exists"
        }, 409);
      }

      return json({ error: "Unable to create paper account" }, 500);
    }
  }

  return json({ error: "Method not allowed" }, 405);
}

/* =========================================================
   HISTORICAL EVIDENCE
   ========================================================= */

function validEvidenceIdentifier(value, maxLength = 160) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

function parseEvidenceTime(value) {
  if (Number.isSafeInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Date.parse(value);

    if (Number.isFinite(parsed)) {
      return Math.floor(parsed / 1000);
    }
  }

  return null;
}

function validateEvidenceAnnotation(annotation, sourceDataStatus) {
  if (
    !annotation ||
    typeof annotation !== "object" ||
    Array.isArray(annotation)
  ) {
    return null;
  }

  const strategyIds = Array.isArray(annotation.strategy_ids)
    ? annotation.strategy_ids
    : [];

  const strategyId = strategyIds.find(
    value =>
      typeof value === "string" &&
      /^[a-z0-9_-]{1,40}$/i.test(value)
  );

  const coordinates = annotation.coordinates;

  if (
    !validEvidenceIdentifier(annotation.annotation_id) ||
    !validEvidenceIdentifier(annotation.concept_id, 100) ||
    !validEvidenceIdentifier(annotation.label, 120) ||
    !validSymbol(annotation.symbol) ||
    !ALLOWED_TIMEFRAMES.has(annotation.timeframe) ||
    !strategyId ||
    !EVIDENCE_GEOMETRIES.has(annotation.geometry) ||
    !EVIDENCE_DIRECTIONS.has(annotation.direction) ||
    !EVIDENCE_STATUSES.has(annotation.status) ||
    !EVIDENCE_IMPORTANCE.has(annotation.importance || "LOW") ||
    !coordinates ||
    typeof coordinates !== "object" ||
    Array.isArray(coordinates)
  ) {
    return null;
  }

  const upperPrice =
    coordinates.upper_price ?? coordinates.upper ?? null;

  const lowerPrice =
    coordinates.lower_price ?? coordinates.lower ?? null;

  if (
    (upperPrice !== null &&
      (typeof upperPrice !== "number" || !Number.isFinite(upperPrice))) ||
    (lowerPrice !== null &&
      (typeof lowerPrice !== "number" || !Number.isFinite(lowerPrice))) ||
    (
      upperPrice !== null &&
      lowerPrice !== null &&
      upperPrice < lowerPrice
    )
  ) {
    return null;
  }

  const evidenceJson = JSON.stringify(annotation);

  if (
    typeof evidenceJson !== "string" ||
    evidenceJson.length > MAX_ANNOTATION_SIZE
  ) {
    return null;
  }

  const sourceReferences = Array.isArray(annotation.source_candle_refs)
    ? annotation.source_candle_refs
    : [];

  const origin = coordinates.start_time ?? coordinates.time ?? null;
  const end = coordinates.end_time ?? null;

  return {
    evidence_id: annotation.annotation_id,
    identity_key: annotation.annotation_id,
    symbol: annotation.symbol,
    timeframe: annotation.timeframe,
    strategy_id: strategyId,
    concept_id: annotation.concept_id,
    label: annotation.label,
    geometry: annotation.geometry,
    direction: annotation.direction,
    status: annotation.status,
    importance: annotation.importance || "LOW",
    origin_time:
      Number.isSafeInteger(origin) && origin > 0 ? origin : null,
    end_time:
      Number.isSafeInteger(end) && end > 0 ? end : null,
    upper_price: upperPrice,
    lower_price: lowerPrice,
    coordinates_json: JSON.stringify(coordinates),
    source_candle_refs_json: JSON.stringify(sourceReferences),
    evidence_json: evidenceJson,
    source_data_status: sourceDataStatus
  };
}

async function hashEvidence(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function handleEvidenceGet(request, env) {
  const url = new URL(request.url);
  const evidenceId = url.searchParams.get("evidence_id");

  try {
    if (evidenceId) {
      if (!validEvidenceIdentifier(evidenceId)) {
        return json({ error: "Invalid evidence ID" }, 400);
      }

      const evidence = await env.MARKET_DB.prepare(`
        SELECT *
        FROM market_evidence
        WHERE evidence_id = ?
        LIMIT 1
      `).bind(evidenceId).first();

      if (!evidence) {
        return json({
          status: "not_found",
          evidence: null,
          events: []
        });
      }

      const events = await env.MARKET_DB.prepare(`
        SELECT
          event_id, event_type, from_status, to_status,
          source_time, event_payload_json, occurred_at
        FROM market_evidence_events
        WHERE evidence_id = ?
        ORDER BY occurred_at ASC
        LIMIT 500
      `).bind(evidenceId).all();

      return json({
        status: "received",
        evidence,
        events: events.results || []
      });
    }

    const symbol = url.searchParams.get("symbol");
    const timeframe = url.searchParams.get("timeframe");
    const strategyId = url.searchParams.get("strategy_id");
    const conceptId = url.searchParams.get("concept_id");
    const requestedLimit = Number(
      url.searchParams.get("limit") || 100
    );

    if (
      (symbol && !validSymbol(symbol)) ||
      (timeframe && !ALLOWED_TIMEFRAMES.has(timeframe)) ||
      (strategyId && !/^[a-z0-9_-]{1,40}$/i.test(strategyId)) ||
      (conceptId && !validEvidenceIdentifier(conceptId, 100)) ||
      !Number.isInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return json({ error: "Invalid historical evidence filters" }, 400);
    }

    const limit = Math.min(requestedLimit, 200);
    const conditions = [];
    const parameters = [];

    if (symbol) {
      conditions.push("symbol = ?");
      parameters.push(symbol);
    }

    if (timeframe) {
      conditions.push("timeframe = ?");
      parameters.push(timeframe);
    }

    if (strategyId) {
      conditions.push("strategy_id = ?");
      parameters.push(strategyId);
    }

    if (conceptId) {
      conditions.push("concept_id = ?");
      parameters.push(conceptId);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await env.MARKET_DB.prepare(`
      SELECT *
      FROM market_evidence
      ${where}
      ORDER BY last_observed_at DESC
      LIMIT ?
    `).bind(...parameters, limit).all();

    return json({
      status: "received",
      count: (result.results || []).length,
      evidence: result.results || []
    });
  } catch (error) {
    console.error("Historical evidence retrieval failed:", error);
    return json({
      error: "Unable to retrieve historical evidence"
    }, 500);
  }
}

async function handleEvidencePost(request, env) {
  const contentLength = Number(
    request.headers.get("Content-Length") || 0
  );

  if (contentLength > MAX_EVIDENCE_BODY_SIZE) {
    return json({ error: "Evidence upload is too large" }, 413);
  }

  let rawBody;

  try {
    rawBody = await request.text();
  } catch {
    return json({ error: "Unable to read request body" }, 400);
  }

  if (rawBody.length > MAX_EVIDENCE_BODY_SIZE) {
    return json({ error: "Evidence upload is too large" }, 413);
  }

  let body;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  if (
    !body ||
    !Array.isArray(body.annotations) ||
    body.annotations.length === 0 ||
    body.annotations.length > MAX_EVIDENCE_ANNOTATIONS
  ) {
    return json({
      error: "Supply between 1 and 100 annotations"
    }, 400);
  }

  const sourceDataStatus = EVIDENCE_DATA_STATUSES.has(
    body.source_data_status
  )
    ? body.source_data_status
    : "UNKNOWN";

  const sourceTime = parseEvidenceTime(body.source_time);
  const annotations = [];
  const seenIds = new Set();

  for (const rawAnnotation of body.annotations) {
    const annotation = validateEvidenceAnnotation(
      rawAnnotation,
      sourceDataStatus
    );

    if (!annotation) {
      return json({
        error: "An annotation failed validation"
      }, 400);
    }

    if (seenIds.has(annotation.evidence_id)) {
      return json({
        error: "Duplicate annotation IDs in one upload"
      }, 400);
    }

    seenIds.add(annotation.evidence_id);
    annotations.push(annotation);
  }

  const now = new Date().toISOString();

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let eventsCreated = 0;

  try {
    for (const item of annotations) {
      const existing = await env.MARKET_DB.prepare(`
        SELECT
          evidence_id, symbol, timeframe, strategy_id,
          concept_id, identity_key, status, evidence_json,
          source_data_status, first_detected_at,
          last_transition_at, invalidated_at
        FROM market_evidence
        WHERE evidence_id = ?
        LIMIT 1
      `).bind(item.evidence_id).first();

      if (
        existing &&
        (
          existing.symbol !== item.symbol ||
          existing.timeframe !== item.timeframe ||
          existing.strategy_id !== item.strategy_id ||
          existing.concept_id !== item.concept_id ||
          existing.identity_key !== item.identity_key
        )
      ) {
        return json({
          error: "Evidence identity collision detected"
        }, 409);
      }

      const isNew = !existing;
      const statusChanged =
        existing && existing.status !== item.status;

      const payloadChanged =
        existing &&
        (
          existing.evidence_json !== item.evidence_json ||
          existing.source_data_status !== item.source_data_status
        );

      const transitionTime = statusChanged
        ? now
        : existing?.last_transition_at || null;

      const invalidatedAt = item.status === "INVALIDATED"
        ? (existing?.invalidated_at || now)
        : (existing?.invalidated_at || null);

      await env.MARKET_DB.prepare(`
        INSERT INTO market_evidence (
          evidence_id, identity_key, symbol, timeframe,
          strategy_id, concept_id, label, geometry,
          direction, status, importance, origin_time,
          end_time, upper_price, lower_price,
          coordinates_json, source_candle_refs_json,
          evidence_json, source_data_status,
          first_detected_at, last_observed_at,
          last_transition_at, invalidated_at,
          created_at, updated_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        ON CONFLICT(evidence_id)
        DO UPDATE SET
          label = excluded.label,
          geometry = excluded.geometry,
          direction = excluded.direction,
          status = excluded.status,
          importance = excluded.importance,
          origin_time = excluded.origin_time,
          end_time = excluded.end_time,
          upper_price = excluded.upper_price,
          lower_price = excluded.lower_price,
          coordinates_json = excluded.coordinates_json,
          source_candle_refs_json = excluded.source_candle_refs_json,
          evidence_json = excluded.evidence_json,
          source_data_status = excluded.source_data_status,
          last_observed_at = excluded.last_observed_at,
          last_transition_at = excluded.last_transition_at,
          invalidated_at = excluded.invalidated_at,
          updated_at = excluded.updated_at
      `).bind(
        item.evidence_id,
        item.identity_key,
        item.symbol,
        item.timeframe,
        item.strategy_id,
        item.concept_id,
        item.label,
        item.geometry,
        item.direction,
        item.status,
        item.importance,
        item.origin_time,
        item.end_time,
        item.upper_price,
        item.lower_price,
        item.coordinates_json,
        item.source_candle_refs_json,
        item.evidence_json,
        item.source_data_status,
        existing?.first_detected_at || now,
        now,
        transitionTime,
        invalidatedAt,
        now,
        now
      ).run();

      if (isNew) {
        inserted++;
      } else if (statusChanged || payloadChanged) {
        updated++;
      } else {
        unchanged++;
      }

      let eventType = null;
      const fromStatus = existing?.status || null;

      if (isNew) {
        eventType = "DETECTED";
      } else if (statusChanged) {
        if (item.status === "INVALIDATED") {
          eventType = "INVALIDATED";
        } else if (item.status === "EXPIRED") {
          eventType = "EXPIRED";
        } else {
          eventType = "STATUS_CHANGED";
        }
      } else if (payloadChanged) {
        eventType = "UPDATED";
      }

      if (!eventType) continue;

      const contentHash = await hashEvidence(
        item.evidence_json + "|" + item.source_data_status
      );

      const eventKey = [
        eventType,
        fromStatus || "NONE",
        item.status,
        sourceTime || item.origin_time || 0,
        contentHash
      ].join(":");

      const eventResult = await env.MARKET_DB.prepare(`
        INSERT OR IGNORE INTO market_evidence_events (
          event_id, evidence_id, event_type,
          from_status, to_status, source_time,
          event_key, event_payload_json, occurred_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        crypto.randomUUID(),
        item.evidence_id,
        eventType,
        fromStatus,
        item.status,
        sourceTime,
        eventKey,
        item.evidence_json,
        now
      ).run();

      if (eventResult.meta?.changes > 0) {
        eventsCreated++;
      }
    }

    return json({
      status: "saved",
      received: annotations.length,
      inserted,
      updated,
      unchanged,
      events_created: eventsCreated,
      source_data_status: sourceDataStatus,
      source_time: sourceTime
    });
  } catch (error) {
    console.error("Historical evidence persistence failed:", error);

    return json({
      error: "Unable to persist historical evidence"
    }, 500);
  }
}

async function handleMarketEvidence(request, env) {
  if (!env.MARKET_DB) {
    return json({
      error: "Market evidence database is not configured",
      binding: "MARKET_DB"
    }, 503);
  }

  let user;

  try {
    user = await getAuthenticatedUser(request, env);
  } catch (error) {
    console.error("Evidence authentication failed:", error);
    return json({ error: "Unable to verify your session" }, 503);
  }

  if (!user) {
    return json({ error: "Authentication required" }, 401);
  }

  if (request.method === "GET") {
    return handleEvidenceGet(request, env);
  }

  if (request.method === "POST") {
    return handleEvidencePost(request, env);
  }

  return json({ error: "Method not allowed" }, 405);
}

/* =========================================================
   WORKER ROUTING
   ========================================================= */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      if (url.pathname.startsWith("/api/auth/")) {
        const auth = createAuth(env);
        return auth.handler(request);
      }

      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: corsHeaders
        });
      }

      if (
        url.pathname === "/api/health" &&
        request.method === "GET"
      ) {
        return json({
          status: "online",
          service: "TensoFx API"
        });
      }

      if (url.pathname === "/api/paper-account") {
        return handlePaperAccount(request, env);
      }

      // Historical evidence is session-authenticated.
      // It uses MARKET_DB and never modifies market snapshots.
      if (url.pathname === "/api/evidence") {
        return handleMarketEvidence(request, env);
      }

      const supportedRoutes = [
        "/api/market-data",
        "/api/history-candles",
        "/api/candles"
      ];

      if (!supportedRoutes.includes(url.pathname)) {
        return json({ error: "API route not found" }, 404);
      }

      if (!env.MARKET_DB) {
        return json({
          error: "Market data database is not configured",
          binding: "MARKET_DB"
        }, 503);
      }

      if (request.method === "GET") {
        if (url.pathname === "/api/candles") {
          const symbol = url.searchParams.get("symbol");
          const timeframe = url.searchParams.get("timeframe");

          if (
            !validSymbol(symbol) ||
            !ALLOWED_TIMEFRAMES.has(timeframe)
          ) {
            return json({
              error: "Valid symbol and timeframe are required"
            }, 400);
          }

          const requestedLimit = Number(
            url.searchParams.get("limit") || 200
          );

          if (
            !Number.isInteger(requestedLimit) ||
            requestedLimit < 1
          ) {
            return json({ error: "Invalid candle limit" }, 400);
          }

          const limit = Math.min(
            requestedLimit,
            MAX_CANDLE_RETRIEVAL
          );

          const beforeParam = url.searchParams.get("before");
          const before = beforeParam === null
            ? null
            : Number(beforeParam);

          if (
            before !== null &&
            (!Number.isSafeInteger(before) || before <= 0)
          ) {
            return json({
              error: "Invalid candle history timestamp"
            }, 400);
          }

          try {
            const statement = before === null
              ? env.MARKET_DB.prepare(`
                  SELECT
                    bar_time, open, high, low, close,
                    tick_volume, spread, real_volume, updated_at
                  FROM market_candles
                  WHERE symbol = ?
                    AND timeframe = ?
                  ORDER BY bar_time DESC
                  LIMIT ?
                `).bind(symbol, timeframe, limit + 1)
              : env.MARKET_DB.prepare(`
                  SELECT
                    bar_time, open, high, low, close,
                    tick_volume, spread, real_volume, updated_at
                  FROM market_candles
                  WHERE symbol = ?
                    AND timeframe = ?
                    AND bar_time < ?
                  ORDER BY bar_time DESC
                  LIMIT ?
                `).bind(symbol, timeframe, before, limit + 1);

            const result = await statement.all();
            const rows = result.results || [];

            if (rows.length === 0) {
              return json({
                status: "waiting",
                symbol,
                timeframe,
                bars: [],
                count: 0,
                has_more: false,
                oldest_time: null,
                newest_time: null,
                message: "No candle data received for this series"
              });
            }

            const hasMore = rows.length > limit;

            if (hasMore) {
              rows.pop();
            }

            const receivedAt = rows[0].updated_at;

            const bars = rows.reverse().map(row => ({
              time: row.bar_time,
              open: row.open,
              high: row.high,
              low: row.low,
              close: row.close,
              tick_volume: row.tick_volume,
              spread: row.spread,
              real_volume: row.real_volume
            }));

            return json({
              status: "received",
              symbol,
              timeframe,
              count: bars.length,
              received_at: receivedAt,
              has_more: hasMore,
              oldest_time: bars[0].time,
              newest_time: bars[bars.length - 1].time,
              bars
            });
          } catch (error) {
            console.error("Candle database read failed:", error);
            return json({
              error: "Unable to retrieve candle history"
            }, 500);
          }
        }

        try {
          const stored = await env.MARKET_DB.prepare(`
            SELECT snapshot_json, received_at
            FROM market_latest_prices
            WHERE id = 1
          `).first();

          if (!stored) {
            return json({
              status: "waiting",
              message: "No MT5 data received yet"
            });
          }

          let snapshot;

          try {
            snapshot = JSON.parse(stored.snapshot_json);
          } catch {
            return json({
              error: "Stored market data is invalid"
            }, 500);
          }

          return json({
            status: "received",
            data: snapshot
          });
        } catch (error) {
          console.error("Market data database read failed:", error);
          return json({
            error: "Unable to retrieve market data"
          }, 500);
        }
      }

      if (request.method === "POST") {
        const authHeader =
          request.headers.get("Authorization") || "";

        if (
          !env.TENSOFX_API_KEY ||
          authHeader !== `Bearer ${env.TENSOFX_API_KEY}`
        ) {
          return json({ error: "Unauthorized" }, 401);
        }

        let body;

        try {
          body = await request.json();
        } catch {
          return json({ error: "Invalid JSON" }, 400);
        }

        if (url.pathname === "/api/history-candles") {
          if (
            !Array.isArray(body.candles) ||
            body.candles.length === 0
          ) {
            return json({
              error: "No historical candle groups supplied"
            }, 400);
          }

          const validation = validateCandles(body.candles);

          if (!validation.valid) {
            return json({ error: validation.error }, 400);
          }

          const receivedAt = new Date().toISOString();

          try {
            const persistedBars = await persistCandles(
              env.MARKET_DB,
              validation.groups,
              receivedAt,
              "history"
            );

            return json({
              status: "history_saved",
              candle_groups: validation.groups.length,
              candle_bars: validation.totalBars,
              persisted_bars: persistedBars,
              received_at: receivedAt,
              latest_price_snapshot_updated: false
            });
          } catch (error) {
            console.error("Historical candle database write failed:", error);
            return json({
              error: "Unable to save historical candle data"
            }, 500);
          }
        }

        if (
          !Array.isArray(body.prices) ||
          body.prices.length === 0
        ) {
          return json({ error: "No price records supplied" }, 400);
        }

        for (const item of body.prices) {
          if (
            !item ||
            !validSymbol(item.symbol) ||
            !Number.isFinite(item.bid) ||
            !Number.isFinite(item.ask) ||
            item.bid <= 0 ||
            item.ask <= item.bid ||
            (
              item.spread_points !== undefined &&
              (
                !Number.isFinite(item.spread_points) ||
                item.spread_points < 0
              )
            ) ||
            (
              item.digits !== undefined &&
              (
                !Number.isInteger(item.digits) ||
                item.digits < 0 ||
                item.digits > 12
              )
            ) ||
            (
              item.tick_time !== undefined &&
              (
                !Number.isFinite(item.tick_time) ||
                item.tick_time <= 0
              )
            )
          ) {
            return json({ error: "Invalid price record" }, 400);
          }
        }

        let candleGroups = [];
        let totalBars = 0;

        if (body.candles !== undefined) {
          const validation = validateCandles(body.candles);

          if (!validation.valid) {
            return json({ error: validation.error }, 400);
          }

          candleGroups = validation.groups;
          totalBars = validation.totalBars;
        }

        const receivedAt = new Date().toISOString();

        const snapshot = {
          source: "TensoFxBridge",
          received_at: receivedAt,
          timestamp: body.timestamp || null,
          prices: body.prices,
          candles: candleGroups
        };

        try {
          const persistedBars = await persistCandles(
            env.MARKET_DB,
            candleGroups,
            receivedAt
          );

          await saveLatestSnapshot(env.MARKET_DB, snapshot);

          return json({
            status: "saved",
            instruments: body.prices.length,
            candle_groups: candleGroups.length,
            candle_bars: totalBars,
            persisted_bars: persistedBars,
            received_at: receivedAt
          });
        } catch (error) {
          console.error("Market data database write failed:", error);
          return json({ error: "Unable to save market data" }, 500);
        }
      }

      return json({ error: "Method not allowed" }, 405);
    }

    if (
      request.method === "GET" &&
      (
        url.pathname === "/" ||
        url.pathname === "/index.html"
      )
    ) {
      try {
        const auth = createAuth(env);

        const session = await auth.api.getSession({
          headers: request.headers
        });

        if (!session?.user) {
          return new Response(null, {
            status: 302,
            headers: {
              Location: new URL("/login", request.url).toString(),
              "Cache-Control": "no-store"
            }
          });
        }
      } catch (error) {
        console.error("Dashboard session check failed:", error);

        return new Response(
          "Authentication service temporarily unavailable. Please try again.",
          {
            status: 503,
            headers: { "Cache-Control": "no-store" }
          }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
