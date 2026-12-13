
import { createAuth } from "./auth.js";

const APP_URL = "https://tensofx-v4.tensonnthambo35.workers.dev";

const ALLOWED_TIMEFRAMES = new Set([
  "M5",
  "M15",
  "H1",
  "H4",
  "D1"
]);

const MAX_CANDLE_GROUPS = 20;
const MAX_BARS_PER_GROUP = 500;
const MAX_TOTAL_BARS = 5000;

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
  if (!candle || typeof candle !== "object") {
    return false;
  }

  const { time, open, high, low, close } = candle;

  if (
    !Number.isFinite(time) ||
    time <= 0 ||
    !Number.isFinite(open) ||
    !Number.isFinite(high) ||
    !Number.isFinite(low) ||
    !Number.isFinite(close)
  ) {
    return false;
  }

  if (
    open <= 0 ||
    high <= 0 ||
    low <= 0 ||
    close <= 0
  ) {
    return false;
  }

  if (
    high < low ||
    high < open ||
    high < close ||
    low > open ||
    low > close
  ) {
    return false;
  }

  for (const field of [
    "tick_volume",
    "spread",
    "real_volume"
  ]) {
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
    return {
      valid: false,
      error: "Candles must be an array"
    };
  }

  if (groups.length > MAX_CANDLE_GROUPS) {
    return {
      valid: false,
      error: "Too many candle groups"
    };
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
      return {
        valid: false,
        error: "Invalid candle group"
      };
    }

    const groupKey = `${group.symbol}:${group.timeframe}`;

    if (seenGroups.has(groupKey)) {
      return {
        valid: false,
        error: "Duplicate candle group"
      };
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

      const supportedRoutes = [
        "/api/market-data",
        "/api/candles"
      ];

      if (!supportedRoutes.includes(url.pathname)) {
        return json({
          error: "API route not found"
        }, 404);
      }

      if (request.method === "GET") {
        const latest = await env.MARKET_DATA.get("latest");

        if (!latest) {
          return json({
            status: "waiting",
            message: "No MT5 data received yet"
          });
        }

        let snapshot;

        try {
          snapshot = JSON.parse(latest);
        } catch {
          return json({
            error: "Stored market data is invalid"
          }, 500);
        }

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
            return json({
              error: "Invalid candle limit"
            }, 400);
          }

          const limit = Math.min(requestedLimit, 500);

          const group = Array.isArray(snapshot.candles)
            ? snapshot.candles.find(
                item =>
                  item.symbol === symbol &&
                  item.timeframe === timeframe
              )
            : null;

          if (!group) {
            return json({
              status: "waiting",
              symbol,
              timeframe,
              bars: [],
              message: "No candle data received for this series"
            });
          }

          const bars = group.bars.slice(-limit);

          return json({
            status: "received",
            symbol,
            timeframe,
            count: bars.length,
            received_at: snapshot.received_at,
            bars
          });
        }

        return json({
          status: "received",
          data: snapshot
        });
      }

      if (request.method === "POST") {
        const authHeader =
          request.headers.get("Authorization") || "";

        if (
          !env.TENSOFX_API_KEY ||
          authHeader !== `Bearer ${env.TENSOFX_API_KEY}`
        ) {
          return json({
            error: "Unauthorized"
          }, 401);
        }

        let body;

        try {
          body = await request.json();
        } catch {
          return json({
            error: "Invalid JSON"
          }, 400);
        }

        if (
          !Array.isArray(body.prices) ||
          body.prices.length === 0
        ) {
          return json({
            error: "No price records supplied"
          }, 400);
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
            return json({
              error: "Invalid price record"
            }, 400);
          }
        }

        let candleGroups = [];
        let totalBars = 0;

        if (body.candles !== undefined) {
          const validation = validateCandles(body.candles);

          if (!validation.valid) {
            return json({
              error: validation.error
            }, 400);
          }

          candleGroups = validation.groups;
          totalBars = validation.totalBars;
        }

        const snapshot = {
          source: "TensoFxBridge",
          received_at: new Date().toISOString(),
          timestamp: body.timestamp || null,
          prices: body.prices,
          candles: candleGroups
        };

        await env.MARKET_DATA.put(
          "latest",
          JSON.stringify(snapshot)
        );

        return json({
          status: "saved",
          instruments: body.prices.length,
          candle_groups: candleGroups.length,
          candle_bars: totalBars
        });
      }

      return json({
        error: "Method not allowed"
      }, 405);
    }

    // Protect the dashboard before serving its HTML.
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
              Location: new URL(
                "/login",
                request.url
              ).toString(),
              "Cache-Control": "no-store"
            }
          });
        }
      } catch (error) {
        console.error(
          "Dashboard session check failed:",
          error
        );

        return new Response(
          "Authentication service temporarily unavailable. Please try again.",
          {
            status: 503,
            headers: {
              "Cache-Control": "no-store"
            }
          }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
