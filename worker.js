
import { runAuthMigrations } from "./auth-migration.js";
import { createAuth } from "./auth.js";

const APP_URL = "https://tensofx-v4.tensonnthambo35.workers.dev";

const corsHeaders = {
  "Access-Control-Allow-Origin": APP_URL,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }

  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {

      // Temporary protected database migration
      if (url.pathname === "/api/setup/migrate") {
        if (request.method !== "POST") {
          return json({ error: "Method not allowed" }, 405);
        }

        if (request.headers.get("Origin") !== APP_URL) {
          return json({ error: "Forbidden origin" }, 403);
        }

        const suppliedKey = request.headers.get("Authorization") || "";
        const expectedKey = env.TENSOFX_MIGRATION_KEY
          ? `Bearer ${env.TENSOFX_MIGRATION_KEY}`
          : "";

        if (!expectedKey || !safeEqual(suppliedKey, expectedKey)) {
          return json({ error: "Unauthorized" }, 401);
        }

        try {
          const result = await runAuthMigrations(env);
          return json(result);
        } catch (error) {
          console.error("TensoFX auth migration failed:", error);
          return json({
            error: "Migration failed. Check Worker logs for details."
          }, 500);
        }
      }

      // Better Auth endpoints
      if (url.pathname.startsWith("/api/auth/")) {
        const auth = createAuth(env);
        return auth.handler(request);
      }

      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders });
      }

      if (url.pathname === "/api/health" && request.method === "GET") {
        return json({ status: "online", service: "TensoFx API" });
      }

      if (url.pathname !== "/api/market-data") {
        return json({ error: "API route not found" }, 404);
      }

      if (request.method === "GET") {
        const latest = await env.MARKET_DATA.get("latest");

        if (!latest) {
          return json({ status: "waiting", message: "No MT5 data received yet" });
        }

        return json({ status: "received", data: JSON.parse(latest) });
      }

      if (request.method === "POST") {
        const auth = request.headers.get("Authorization") || "";
        if (!env.TENSOFX_API_KEY || auth !== `Bearer ${env.TENSOFX_API_KEY}`) {
          return json({ error: "Unauthorized" }, 401);
        }

        let body;
        try {
          body = await request.json();
        } catch {
          return json({ error: "Invalid JSON" }, 400);
        }

        if (!Array.isArray(body.prices) || body.prices.length === 0) {
          return json({ error: "No price records supplied" }, 400);
        }

        for (const item of body.prices) {
          if (
            typeof item.symbol !== "string" ||
            !Number.isFinite(item.bid) ||
            !Number.isFinite(item.ask) ||
            item.bid <= 0 ||
            item.ask <= item.bid
          ) {
            return json({ error: "Invalid price record" }, 400);
          }
        }

        const snapshot = {
          source: "TensoFxBridge",
          received_at: new Date().toISOString(),
          prices: body.prices
        };

        await env.MARKET_DATA.put(
          "latest",
          JSON.stringify(snapshot),
          { expirationTtl: 180 }
        );

        return json({ status: "saved", instruments: body.prices.length });
      }

      return json({ error: "Method not allowed" }, 405);
    }

    return env.ASSETS.fetch(request);
  }
};
