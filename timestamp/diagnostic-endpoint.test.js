
import test from "node:test";
import assert from "node:assert/strict";

import {
  handleTimestampDiagnostics
} from "./diagnostic-endpoint.js";

const API_KEY = "test-api-key";

function validPayload() {
  return {
    batch_id: "test-diagnostic-batch-001",
    records: [
      {
        broker_server_id: "TemplerSecuritiesJSC-Server 1",
        symbol: "EURUSD",
        timeframe: "H1",
        original_server_time: 1800000000,
        candidate_utc_time: 1799992800,
        applied_offset_seconds: 7200,
        offset_measured_at_utc: 1800000000,
        timestamp_source: "MT5_SERVER_TIME",
        conversion_rule_version: "diagnostic-test-v1",
        source_payload_json: {
          source: "automated-test",
          original_time: 1800000000
        }
      }
    ]
  };
}

function makeRequest({
  method = "POST",
  authorization = `Bearer ${API_KEY}`,
  body = validPayload()
} = {}) {
  return new Request(
    "https://tensofx-v4.tensonnthambo35.workers.dev/api/timestamp-diagnostics",
    {
      method,
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json"
      },
      body: method === "POST"
        ? JSON.stringify(body)
        : undefined
    }
  );
}

function makeDatabase({
  results = [{ meta: { changes: 1 } }],
  shouldFail = false
} = {}) {
  const state = {
    prepared: 0,
    batches: 0,
    statements: []
  };

  const db = {
    prepare(sql) {
      state.prepared++;

      const statement = {
        sql,
        values: [],

        bind(...values) {
          this.values = values;
          return this;
        }
      };

      return statement;
    },

    async batch(statements) {
      state.batches++;
      state.statements = statements;

      if (shouldFail) {
        throw new Error("Simulated D1 batch failure");
      }

      return results;
    }
  };

  return { db, state };
}

function makeEnv(db) {
  return {
    TENSOFX_API_KEY: API_KEY,
    MARKET_DB: db
  };
}

async function responseJson(response) {
  return response.json();
}

test("rejects requests using a method other than POST", async () => {
  const { db, state } = makeDatabase();

  const response = await handleTimestampDiagnostics(
    makeRequest({ method: "GET" }),
    makeEnv(db)
  );

  assert.equal(response.status, 405);
  assert.equal(state.batches, 0);
});

test("rejects missing or incorrect API credentials", async () => {
  const { db, state } = makeDatabase();

  const response = await handleTimestampDiagnostics(
    makeRequest({ authorization: "Bearer wrong-key" }),
    makeEnv(db)
  );

  assert.equal(response.status, 401);
  assert.equal(state.batches, 0);
});

test("rejects requests when the audit database is unavailable", async () => {
  const response = await handleTimestampDiagnostics(
    makeRequest(),
    {
      TENSOFX_API_KEY: API_KEY,
      MARKET_DB: null
    }
  );

  assert.equal(response.status, 503);
});

test("rejects invalid diagnostic payloads without database writes", async () => {
  const { db, state } = makeDatabase();
  const payload = validPayload();

  payload.records[0].broker_server_id = "UNKNOWN-SERVER";

  const response = await handleTimestampDiagnostics(
    makeRequest({ body: payload }),
    makeEnv(db)
  );

  const data = await responseJson(response);

  assert.equal(response.status, 400);
  assert.equal(data.error, "Diagnostic payload validation failed");
  assert.equal(state.batches, 0);
  assert.equal(state.prepared, 0);
});

test("rejects malformed JSON without database writes", async () => {
  const { db, state } = makeDatabase();

  const request = new Request(
    "https://tensofx-v4.tensonnthambo35.workers.dev/api/timestamp-diagnostics",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: "{invalid-json"
    }
  );

  const response = await handleTimestampDiagnostics(
    request,
    makeEnv(db)
  );

  assert.equal(response.status, 400);
  assert.equal(state.batches, 0);
});

test("persists valid diagnostics using one D1 batch", async () => {
  const { db, state } = makeDatabase({
    results: [{ meta: { changes: 1 } }]
  });

  const response = await handleTimestampDiagnostics(
    makeRequest(),
    makeEnv(db)
  );

  const data = await responseJson(response);

  assert.equal(response.status, 201);
  assert.equal(data.status, "diagnostics_saved");
  assert.equal(data.received, 1);
  assert.equal(data.inserted, 1);
  assert.equal(data.duplicates, 0);
  assert.equal(data.confidence, "UNKNOWN");
  assert.equal(data.validation_status, "PENDING");
  assert.equal(data.production_market_data_modified, false);

  assert.equal(state.batches, 1);
  assert.equal(state.statements.length, 1);

  assert.match(
    state.statements[0].sql,
    /INSERT OR IGNORE INTO timestamp_conversion_audit/
  );

  assert.doesNotMatch(
    state.statements[0].sql,
    /market_candles|market_latest_prices|timestamp_offset_registry/
  );
});

test("reports ignored duplicate records without treating them as inserted", async () => {
  const { db, state } = makeDatabase({
    results: [{ meta: { changes: 0 } }]
  });

  const response = await handleTimestampDiagnostics(
    makeRequest(),
    makeEnv(db)
  );

  const data = await responseJson(response);

  assert.equal(response.status, 201);
  assert.equal(data.inserted, 0);
  assert.equal(data.duplicates, 1);
  assert.equal(state.batches, 1);
});

test("returns a safe error when the D1 batch fails", async () => {
  const { db, state } = makeDatabase({
    shouldFail: true
  });

  const response = await handleTimestampDiagnostics(
    makeRequest(),
    makeEnv(db)
  );

  const data = await responseJson(response);

  assert.equal(response.status, 500);
  assert.equal(data.batch_saved, false);
  assert.equal(state.batches, 1);
  assert.equal(state.statements.length, 1);
});

test("prepares every diagnostic statement before executing one batch", async () => {
  const payload = validPayload();

  payload.records.push({
    ...payload.records[0],
    symbol: "GBPUSD",
    original_server_time: 1800003600,
    candidate_utc_time: 1799996400,
    source_payload_json: {
      source: "automated-test",
      original_time: 1800003600
    }
  });

  const { db, state } = makeDatabase({
    results: [
      { meta: { changes: 1 } },
      { meta: { changes: 1 } }
    ]
  });

  const response = await handleTimestampDiagnostics(
    makeRequest({ body: payload }),
    makeEnv(db)
  );

  const data = await responseJson(response);

  assert.equal(response.status, 201);
  assert.equal(data.received, 2);
  assert.equal(data.inserted, 2);
  assert.equal(data.duplicates, 0);
  assert.equal(state.prepared, 2);
  assert.equal(state.batches, 1);
  assert.equal(state.statements.length, 2);
});
