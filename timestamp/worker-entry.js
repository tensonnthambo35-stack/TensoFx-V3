
/**
 * TensoFX V3
 * Timestamp Diagnostic Worker Entry Point
 *
 * Version: 1.0.0
 *
 * Purpose:
 * Route timestamp diagnostic requests to the isolated
 * diagnostic handler while preserving the existing Worker.
 *
 * All other requests are forwarded unchanged to worker.js.
 */

import worker from "../worker.js";

import {
  handleTimestampDiagnostics
} from "./diagnostic-endpoint.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (
      url.pathname === "/api/timestamp-diagnostics" &&
      request.method !== "OPTIONS"
    ) {
      return handleTimestampDiagnostics(request, env);
    }

    // Preserve all existing Worker routes and behaviour.
    return worker.fetch(request, env, ctx);
  }
};
