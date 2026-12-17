
(() => {
  'use strict';

  /*
   * TensoFX V4 — Market Data Repository
   * Version: 1.0.0
   *
   * Responsibilities:
   * - Retrieve analytical candle history independently of the chart.
   * - Maintain separate datasets for all five timeframes.
   * - Apply timeframe-specific retrieval limits.
   * - Cache retrieved historical data.
   * - Avoid unnecessary repeated API requests.
   * - Preserve cached data during temporary API failures.
   * - Publish shared multi-timeframe data snapshots.
   *
   * Safety:
   * - Never generate or invent candle data.
   * - Never modify broker market data.
   * - Never treat retrieval time as candle time.
   * - Never silently repair invalid candle sequences.
   * - Never interpret historical data as live confirmation.
   */

  if (window.TensoFxMarketDataRepository) {
    console.warn(
      'TensoFx Market Data Repository is already loaded.'
    );
    return;
  }

  const VERSION = '1.0.0';

  const CANDLES_API = '/api/candles';

  const DEFAULT_SYMBOL = 'EURUSD';

  const SERIES_CONFIG = Object.freeze({
    M5: Object.freeze({
      limit: 2000,
      refreshInterval: 15000
    }),

    M15: Object.freeze({
      limit: 2000,
      refreshInterval: 60000
    }),

    H1: Object.freeze({
      limit: 1500,
      refreshInterval: 300000
    }),

    H4: Object.freeze({
      limit: 1000,
      refreshInterval: 900000
    }),

    D1: Object.freeze({
      limit: 1000,
      refreshInterval: 1800000
    })
  });

  const SUPPORTED_SYMBOLS = Object.freeze([
    'EURUSD'
  ]);

  const TIMEFRAMES = Object.freeze([
    'M5',
    'M15',
    'H1',
    'H4',
    'D1'
  ]);

  const cache = new Map();
  const requestsInFlight = new Map();

  function createKey(symbol, timeframe) {
    return `${symbol}:${timeframe}`;
  }

  function validateRequest(symbol, timeframe) {
    if (!SUPPORTED_SYMBOLS.includes(symbol)) {
      throw new Error(
        `Unsupported analytical symbol: ${symbol}`
      );
    }

    if (!TIMEFRAMES.includes(timeframe)) {
      throw new Error(
        `Unsupported analytical timeframe: ${timeframe}`
      );
    }
  }

  function validateCandle(candle) {
    if (!candle || typeof candle !== 'object') {
      return false;
    }

    const {
      time,
      open,
      high,
      low,
      close
    } = candle;

    return (
      Number.isInteger(time) &&
      time > 0 &&

      Number.isFinite(open) &&
      Number.isFinite(high) &&
      Number.isFinite(low) &&
      Number.isFinite(close) &&

      open > 0 &&
      high > 0 &&
      low > 0 &&
      close > 0 &&

      high >= low &&
      high >= open &&
      high >= close &&
      low <= open &&
      low <= close
    );
  }

  function validateSeries(payload, symbol, timeframe) {
    if (
      !payload ||
      payload.status !== 'received' ||
      payload.symbol !== symbol ||
      payload.timeframe !== timeframe ||
      !Array.isArray(payload.bars) ||
      payload.bars.length === 0
    ) {
      throw new Error(
        'The Worker returned no usable candle history.'
      );
    }

    if (
      payload.count !== undefined &&
      payload.count !== payload.bars.length
    ) {
      throw new Error(
        'The returned candle count does not match its payload.'
      );
    }

    if (
      typeof payload.received_at !== 'string' ||
      !Number.isFinite(Date.parse(payload.received_at))
    ) {
      throw new Error(
        'The Worker returned an invalid candle receipt timestamp.'
      );
    }

    const bars = [];

    let previousTime = 0;

    for (let i = 0; i < payload.bars.length; i++) {
      const raw = payload.bars[i];

      const bar = {
        time: Number(raw?.time),
        open: Number(raw?.open),
        high: Number(raw?.high),
        low: Number(raw?.low),
        close: Number(raw?.close),
        tick_volume: Number(raw?.tick_volume || 0),
        spread: Number(raw?.spread || 0),
        real_volume: Number(raw?.real_volume || 0)
      };

      if (!validateCandle(bar)) {
        throw new Error(
          `Invalid OHLC candle at position ${i}.`
        );
      }

      if (bar.time <= previousTime) {
        throw new Error(
          'Candle timestamps are duplicated or not chronological.'
        );
      }

      previousTime = bar.time;

      bars.push(Object.freeze(bar));
    }

    return Object.freeze(bars);
  }

  function createUnavailableSeries(
    symbol,
    timeframe,
    error,
    previous = null
  ) {
    const attemptedAt = new Date().toISOString();

    if (previous && previous.bars.length > 0) {
      return Object.freeze({
        ...previous,
        status: 'STALE',
        last_attempt_at: attemptedAt,
        error: String(error?.message || error)
      });
    }

    return Object.freeze({
      symbol,
      timeframe,
      status: 'UNAVAILABLE',
      requested_limit: SERIES_CONFIG[timeframe].limit,
      bar_count: 0,
      bars: [],
      received_at: null,
      fetched_at: null,
      last_attempt_at: attemptedAt,
      first_candle_at: null,
      last_candle_at: null,
      error: String(error?.message || error)
    });
  }

  async function requestSeries(symbol, timeframe) {
    const config = SERIES_CONFIG[timeframe];

    const query = new URLSearchParams({
      symbol,
      timeframe,
      limit: String(config.limit)
    });

    const response = await fetch(
      `${CANDLES_API}?${query.toString()}`,
      {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          Accept: 'application/json'
        }
      }
    );

    let payload;

    try {
      payload = await response.json();
    } catch {
      throw new Error(
        'The candle service returned an unreadable response.'
      );
    }

    if (!response.ok) {
      throw new Error(
        payload?.error ||
        `Candle retrieval failed: HTTP ${response.status}.`
      );
    }

    const bars = validateSeries(
      payload,
      symbol,
      timeframe
    );

    const fetchedAt = new Date().toISOString();

    return Object.freeze({
      symbol,
      timeframe,
      status: 'RECEIVED',
      requested_limit: config.limit,
      bar_count: bars.length,
      bars,
      received_at: payload.received_at,
      fetched_at: fetchedAt,
      last_attempt_at: fetchedAt,

      first_candle_at: new Date(
        bars[0].time * 1000
      ).toISOString(),

      last_candle_at: new Date(
        bars[bars.length - 1].time * 1000
      ).toISOString(),

      error: null
    });
  }

  async function getSeries(
    symbol,
    timeframe,
    options = {}
  ) {
    validateRequest(symbol, timeframe);

    const key = createKey(symbol, timeframe);

    const existing = cache.get(key) || null;

    const forceRefresh =
      options.forceRefresh === true;

    const config = SERIES_CONFIG[timeframe];

    const lastAttempt = existing
      ? Date.parse(existing.last_attempt_at)
      : NaN;

    const age = Number.isFinite(lastAttempt)
      ? Date.now() - lastAttempt
      : Infinity;

    if (
      !forceRefresh &&
      existing &&
      age < config.refreshInterval
    ) {
      return existing;
    }

    if (requestsInFlight.has(key)) {
      return requestsInFlight.get(key);
    }

    const request = requestSeries(
      symbol,
      timeframe
    )
      .then(series => {
        cache.set(key, series);

        window.dispatchEvent(
          new CustomEvent(
            'tensofx:market-data-series-updated',
            {
              detail: {
                symbol,
                timeframe,
                bar_count: series.bar_count,
                received_at: series.received_at
              }
            }
          )
        );

        return series;
      })
      .catch(error => {
        const unavailable = createUnavailableSeries(
          symbol,
          timeframe,
          error,
          existing
        );

        cache.set(key, unavailable);

        console.warn(
          '[TensoFx Market Data Repository]',
          `${symbol} ${timeframe} retrieval failed.`,
          error
        );

        return unavailable;
      })
      .finally(() => {
        requestsInFlight.delete(key);
      });

    requestsInFlight.set(key, request);

    return request;
  }

  async function getSnapshot(
    symbol = DEFAULT_SYMBOL,
    options = {}
  ) {
    if (!SUPPORTED_SYMBOLS.includes(symbol)) {
      throw new Error(
        `Unsupported snapshot symbol: ${symbol}`
      );
    }

    const forceRefresh =
      options.forceRefresh === true;

    const results = await Promise.all(
      TIMEFRAMES.map(timeframe =>
        getSeries(
          symbol,
          timeframe,
          { forceRefresh }
        )
      )
    );

    const timeframes = {};

    for (const series of results) {
      timeframes[series.timeframe] = series;
    }

    const availableCount = results.filter(
      series => series.bars.length > 0
    ).length;

    const receivedCount = results.filter(
      series => series.status === 'RECEIVED'
    ).length;

    const snapshot = Object.freeze({
      version: VERSION,
      symbol,
      source: 'MARKET_DB',
      generated_at: new Date().toISOString(),

      availability:
        availableCount === TIMEFRAMES.length
          ? 'COMPLETE'
          : availableCount > 0
            ? 'PARTIAL'
            : 'UNAVAILABLE',

      available_timeframes: availableCount,
      successfully_retrieved_timeframes: receivedCount,

      timeframes: Object.freeze(timeframes)
    });

    window.dispatchEvent(
      new CustomEvent(
        'tensofx:market-data-snapshot-updated',
        {
          detail: snapshot
        }
      )
    );

    return snapshot;
  }

  async function refreshSnapshot(
    symbol = DEFAULT_SYMBOL
  ) {
    return getSnapshot(symbol, {
      forceRefresh: true
    });
  }

  function getStatus() {
    const series = {};

    for (const timeframe of TIMEFRAMES) {
      const item = cache.get(
        createKey(DEFAULT_SYMBOL, timeframe)
      );

      series[timeframe] = item
        ? {
            status: item.status,
            bar_count: item.bar_count,
            received_at: item.received_at,
            fetched_at: item.fetched_at,
            last_attempt_at: item.last_attempt_at,
            error: item.error
          }
        : {
            status: 'NOT_LOADED',
            bar_count: 0,
            received_at: null,
            fetched_at: null,
            last_attempt_at: null,
            error: null
          };
    }

    return {
      version: VERSION,
      symbol: DEFAULT_SYMBOL,
      timeframes: series
    };
  }

  window.TensoFxMarketDataRepository = Object.freeze({
    version: VERSION,
    defaultSymbol: DEFAULT_SYMBOL,
    timeframes: TIMEFRAMES,
    config: SERIES_CONFIG,

    getSeries,
    getSnapshot,
    refreshSnapshot,
    getStatus
  });

  console.info(
    `TensoFx Market Data Repository v${VERSION} initialised.`
  );

})();
