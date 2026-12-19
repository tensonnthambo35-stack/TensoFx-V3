
/**
 * TensoFX V3
 * Timestamp Diagnostic Worker Entry Point
 *
 * Version: 1.0.1
 *
 * Routes timestamp diagnostics to the isolated handler.
 * Preserves all existing Worker routes.
 */

import worker from "../worker.js";

import {
  handleTimestampDiagnostics
} from "./diagnostic-endpoint.js";

const corsHeaders = {
  "Access-Control-Allow-Origin":
    "https://tensofx-v4.tensonnthambo35.workers.dev",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization",
  "Cache-Control": "no-store"
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (
      url.pathname === "/api/timestamp-diagnostics"
    ) {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: corsHeaders
        });
      }

      return handleTimestampDiagnostics(request, env);
    }

    // All other requests retain the existing Worker behaviour.
    return worker.fetch(request, env, ctx);
  }
};
