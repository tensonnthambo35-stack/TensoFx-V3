/*
 * TensoFx V3 — Multi-Timeframe Analysis Coordinator
 * Version: 1.1.0
 *
 * Responsibilities:
 * - Retrieve independent historical datasets for all supported timeframes.
 * - Run the deterministic Analysis Engine separately per timeframe.
 * - Reuse technical module results only when candle and module inputs are unchanged.
 * - Refresh live connection, session and freshness metadata on every run.
 * - Preserve stale, unavailable and partial-data states.
 *
 * Safety:
 * - Never generate or invent candle data.
 * - Never merge different timeframe candles into one series.
 * - Never allow one timeframe to overwrite another.
 * - Never treat historical context as live confirmation.
 * - Never use majority voting to manufacture a direction.
 * - WAIT remains the central decision until the evaluator exists.
 * - Never execute or submit trades.
 */

(() => {
  'use strict';

  if (window.TensoFxMultiTimeframeAnalysis) {
    console.warn('TensoFx Multi-Timeframe Analysis is already loaded.');
    return;
  }

  const VERSION = '1.1.0';
  const DEFAULT_SYMBOL = 'EURUSD';

  const TIMEFRAME_ROLES = Object.freeze({
    D1: 'MAJOR_DIRECTIONAL_CONTEXT',
    H4: 'PRIMARY_MARKET_STRUCTURE',
    H1: 'INTERMEDIATE_STRUCTURE',
    M15: 'ENTRY_CONFIRMATION_CONTEXT',
    M5: 'OPTIONAL_ENTRY_REFINEMENT'
  });

  const TIMEFRAMES = Object.freeze(['D1', 'H4', 'H1', 'M15', 'M5']);

  const CONNECTION_STATES = Object.freeze([
    'checking', 'live', 'stale', 'market_closed', 'disconnected'
  ]);

  // Cache is limited to the five active timeframes for the supported symbol.
  // It stores technical analysis, never a frozen live/freshness decision.
  const technicalCache = new Map();

  let latestSnapshot = null;
  let latestConnectionState = Object.freeze({
    state: 'unknown',
    lastTickTime: null,
    tickAgeSeconds: null,
    receivedAt: null,
    receivedAgeSeconds: null,
    marketStatus: 'UNKNOWN',
    observedAt: null,
    liveEligible: false
  });

  let requestInFlight = null;
  let completedRuns = 0;
  let failedRuns = 0;
  let cacheHits = 0;
  let cacheMisses = 0;

  function isValidTimestamp(value) {
    return typeof value === 'string' &&
      value.trim().length > 0 &&
      Number.isFinite(Date.parse(value));
  }

  function captureConnectionState(detail) {
    if (!detail || typeof detail !== 'object') {
      latestConnectionState = Object.freeze({
        state: 'unknown',
        lastTickTime: null,
        tickAgeSeconds: null,
        receivedAt: null,
        receivedAgeSeconds: null,
        marketStatus: 'UNKNOWN',
        observedAt: null,
        liveEligible: false
      });
      return;
    }

    const state = CONNECTION_STATES.includes(detail.state)
      ? detail.state
      : 'unknown';

    const marketStatus =
      detail.marketStatus === 'OPEN' || detail.marketStatus === 'CLOSED'
        ? detail.marketStatus
        : 'UNKNOWN';

    latestConnectionState = Object.freeze({
      state,
      lastTickTime: Number.isFinite(detail.lastTickTime)
        ? detail.lastTickTime : null,
      tickAgeSeconds: Number.isFinite(detail.tickAgeSeconds)
        ? detail.tickAgeSeconds : null,
      receivedAt: isValidTimestamp(detail.receivedAt)
        ? detail.receivedAt : null,
      receivedAgeSeconds: Number.isFinite(detail.receivedAgeSeconds)
        ? detail.receivedAgeSeconds : null,
      marketStatus,
      observedAt: isValidTimestamp(detail.observedAt)
        ? detail.observedAt : null,
      liveEligible: state === 'live' &&
        marketStatus === 'OPEN' &&
        detail.liveEligible === true
    });
  }

  function validateDependencies() {
    const repository = window.TensoFxMarketDataRepository;
    const engine = window.TensoFxAnalysis;

    if (!repository || typeof repository.getSnapshot !== 'function') {
      throw new Error('The independent Market Data Repository is not loaded.');
    }

    if (!engine || typeof engine.analyze !== 'function') {
      throw new Error('The deterministic Analysis Engine is not loaded.');
    }

    return { repository, engine };
  }

  function createUnavailableResult(symbol, timeframe, series) {
    return Object.freeze({
      symbol,
      timeframe,
      role: TIMEFRAME_ROLES[timeframe],
      status: 'UNAVAILABLE',
      data_status: series?.status || 'UNAVAILABLE',
      candle_count: 0,
      first_candle_at: null,
      last_candle_at: null,
      received_at: null,
      analysis_mode: 'NOT_ANALYSED',
      reason: series?.error ||
        'No validated historical candle series is available.',
      analysis: null
    });
  }

  function createDynamicContext(engine, series, timeframe, connectionState, now) {
    const requiredMethods = [
      'assessMarketSession',
      'assessFreshness',
      'assessConnectionFreshness',
      'getRegisteredModules'
    ];

    if (!requiredMethods.every(name => typeof engine[name] === 'function')) {
      return null;
    }

    const market = engine.assessMarketSession(now);
    const latestBar = series.bars[series.bars.length - 1];

    const freshness = engine.assessFreshness(
      series.received_at,
      latestBar.time,
      timeframe,
      now
    );

    const connection = engine.assessConnectionFreshness(
      connectionState,
      market,
      now
    );

    const liveAllowed = freshness.status === 'FRESH' &&
      market.status === 'OPEN' &&
      connection.live_eligible === true;

    return {
      market,
      freshness,
      connection,
      liveAllowed,
      moduleNames: engine.getRegisteredModules().slice().sort()
    };
  }

  function createTechnicalSignature(series) {
    // Exact serialisation avoids relying on a collision-prone short hash.
    // All candle fields are included because registered modules may use them.
    return JSON.stringify(series.bars);
  }

  function createDependencySignature(dynamic) {
    return JSON.stringify({
      freshness: dynamic.freshness.status,
      marketStatus: dynamic.market.status,
      marketContext: dynamic.market.context,
      connectionStatus: dynamic.connection.status,
      connectionState: dynamic.connection.state,
      liveAllowed: dynamic.liveAllowed,
      registeredModules: dynamic.moduleNames
    });
  }
    function refreshCachedAnalysis(cachedAnalysis, series, dynamic) {
    const now = Date.now();
    const receivedTimestamp = isValidTimestamp(series.received_at)
      ? Date.parse(series.received_at)
      : NaN;

    const firstBar = series.bars[0];
    const lastBar = series.bars[series.bars.length - 1];
    const freshness = dynamic.freshness;
    const market = dynamic.market;
    const connection = dynamic.connection;

    const liveEligibility = {
      allowed: dynamic.liveAllowed,
      reason: freshness.status !== 'FRESH'
        ? freshness.reason
        : market.status !== 'OPEN'
          ? 'The weekly Forex market is not open.'
          : !connection.live_eligible
            ? connection.reason
            : 'Candle data and MT5 connection are fresh.'
    };

    const warnings = (cachedAnalysis.warnings || []).filter(item =>
      ![
        'MARKET_DATA_NOT_FRESH',
        'FOREX_MARKET_CLOSED',
        'LIVE_ANALYSIS_NOT_ELIGIBLE'
      ].includes(item.code)
    );

    if (freshness.status !== 'FRESH') {
      warnings.push({
        code: 'MARKET_DATA_NOT_FRESH',
        message: freshness.reason,
        severity: 'WARNING'
      });
    }

    if (market.status === 'CLOSED') {
      warnings.push({
        code: 'FOREX_MARKET_CLOSED',
        message: 'The configured weekly Forex market session is closed. Strategy modules were not executed.',
        severity: 'WARNING'
      });
    }

    if (!liveEligibility.allowed) {
      warnings.push({
        code: 'LIVE_ANALYSIS_NOT_ELIGIBLE',
        message: liveEligibility.reason,
        severity: 'WARNING'
      });
    }

    return {
      ...cachedAnalysis,
      generated_at: new Date(now).toISOString(),

      data: {
        ...cachedAnalysis.data,
        source: 'TensoFxBridge',
        status: 'VALIDATED',
        freshness: freshness.status,
        age_seconds: freshness.ageSeconds,
        candle_age_seconds: freshness.candleAgeSeconds,
        receipt_age_seconds: freshness.receiptAgeSeconds,
        candle_count: series.bars.length,
        first_candle_at: new Date(firstBar.time * 1000).toISOString(),
        last_candle_at: new Date(lastBar.time * 1000).toISOString(),
        received_at: Number.isFinite(receivedTimestamp)
          ? new Date(receivedTimestamp).toISOString()
          : null
      },

      market: {
        status: market.status,
        reason: market.reason,
        timezone: market.timezone,
        local_time: market.local_time,
        active_sessions: [...(market.active_sessions || [])],
        session_label: market.session_label
      },

      connection: { ...connection },
      live_eligibility: liveEligibility,

      // Session context is dynamic metadata, not cached technical evidence.
      market_context: {
        ...cachedAnalysis.market_context,
        session: market.context
      },

      warnings
    };
  }

  function analyseTimeframe(engine, symbol, timeframe, series, connectionState) {
    if (!series || !Array.isArray(series.bars) || series.bars.length === 0) {
      return createUnavailableResult(symbol, timeframe, series);
    }

    if (series.symbol !== symbol) {
      return createUnavailableResult(symbol, timeframe, {
        ...series,
        error: 'Repository returned a different symbol.'
      });
    }

    if (series.timeframe !== timeframe) {
      return createUnavailableResult(symbol, timeframe, {
        ...series,
        error: 'Repository returned a different timeframe.'
      });
    }

    const cacheKey = `${symbol}:${timeframe}`;

    let technicalSignature;
    try {
      technicalSignature = createTechnicalSignature(series);
    } catch (error) {
      // If the candle data cannot be fingerprinted, do not reuse cached work.
      technicalSignature = null;
    }

    const dynamic = createDynamicContext(
      engine,
      series,
      timeframe,
      connectionState,
      Date.now()
    );

    const dependencySignature = dynamic
      ? createDependencySignature(dynamic)
      : null;

    const cached = technicalCache.get(cacheKey);

    let analysis;
    let reused = false;

    if (
      cached &&
      technicalSignature !== null &&
      dependencySignature !== null &&
      cached.technicalSignature === technicalSignature &&
      cached.dependencySignature === dependencySignature
    ) {
      analysis = refreshCachedAnalysis(
        cached.analysis,
        series,
        dynamic
      );
      reused = true;
      cacheHits += 1;
    } else {
      analysis = engine.analyze({
        symbol,
        timeframe,
        received_at: series.received_at,
        bars: series.bars,
        connection_state: connectionState
      });
      cacheMisses += 1;
    }

    if (!analysis || typeof analysis !== 'object') {
      throw new Error(`${timeframe} analysis returned an invalid result.`);
    }

    if (
      technicalSignature !== null &&
      dependencySignature !== null
    ) {
      technicalCache.set(cacheKey, {
        technicalSignature,
        dependencySignature,
        analysis
      });
    } else {
      technicalCache.delete(cacheKey);
    }

    const liveEligible =
      analysis.live_eligibility?.allowed === true &&
      analysis.data?.freshness === 'FRESH' &&
      analysis.market?.status === 'OPEN';

    return Object.freeze({
      symbol,
      timeframe,
      role: TIMEFRAME_ROLES[timeframe],
      status: 'ANALYSED',
      data_status: series.status,
      candle_count: series.bar_count,
      first_candle_at: analysis.data?.first_candle_at || null,
      last_candle_at: analysis.data?.last_candle_at || null,
      received_at: analysis.data?.received_at || null,
      analysis_mode: liveEligible ? 'LIVE_ELIGIBLE' : 'HISTORICAL_CONTEXT',
      live_eligible: liveEligible,
      technical_cache: reused ? 'REUSED' : 'RECALCULATED',
      analysis
    });
  }

  function buildSnapshot(repositorySnapshot, connectionState) {
    const { engine } = validateDependencies();
    const timeframes = {};

    let analysedCount = 0;
    let unavailableCount = 0;
    let liveEligibleCount = 0;
    let reusedCount = 0;

    for (const timeframe of TIMEFRAMES) {
      const series = repositorySnapshot.timeframes?.[timeframe];
      let result;

      try {
        result = analyseTimeframe(
          engine,
          repositorySnapshot.symbol,
          timeframe,
          series,
          connectionState
        );
      } catch (error) {
        result = Object.freeze({
          symbol: repositorySnapshot.symbol,
          timeframe,
          role: TIMEFRAME_ROLES[timeframe],
          status: 'ANALYSIS_FAILED',
          data_status: series?.status || 'UNKNOWN',
          candle_count: series?.bar_count || 0,
          first_candle_at: null,
          last_candle_at: null,
          received_at: series?.received_at || null,
          analysis_mode: 'NOT_ANALYSED',
          live_eligible: false,
          reason: String(error?.message || error),
          analysis: null
        });
      }

      timeframes[timeframe] = result;

      if (result.status === 'ANALYSED') {
        analysedCount += 1;
      } else {
        unavailableCount += 1;
      }

      if (result.live_eligible === true) liveEligibleCount += 1;
      if (result.technical_cache === 'REUSED') reusedCount += 1;
    }

    const analysisStatus = analysedCount === TIMEFRAMES.length
      ? 'COMPLETE'
      : analysedCount > 0
        ? 'PARTIAL'
        : 'UNAVAILABLE';

    return Object.freeze({
      version: VERSION,
      symbol: repositorySnapshot.symbol,
      source: 'MARKET_DB',
      generated_at: new Date().toISOString(),
      data_availability: repositorySnapshot.availability,
      analysis_status: analysisStatus,
      timeframe_count: TIMEFRAMES.length,
      analysed_timeframes: analysedCount,
      unavailable_timeframes: unavailableCount,
      live_eligible_timeframes: liveEligibleCount,
      technical_cache_reused_timeframes: reusedCount,
      connection_state: connectionState,
      timeframe_roles: TIMEFRAME_ROLES,
      timeframes: Object.freeze(timeframes),
      central_evaluation: 'NOT_IMPLEMENTED',
      bias: 'NEUTRAL',
      decision: 'WAIT'
    });
  }
   async function run(options = {}) {
    if (requestInFlight) return requestInFlight;

    const symbol = options.symbol || DEFAULT_SYMBOL;
    const forceRefresh = options.forceRefresh === true;
    const connectionState =
      options.connectionState && typeof options.connectionState === 'object'
        ? options.connectionState
        : latestConnectionState;

    const operation = (async () => {
      try {
        const { repository } = validateDependencies();
        const repositorySnapshot = await repository.getSnapshot(
          symbol,
          { forceRefresh }
        );

        if (!repositorySnapshot || !repositorySnapshot.timeframes) {
          throw new Error(
            'The repository returned an invalid multi-timeframe snapshot.'
          );
        }

        const snapshot = buildSnapshot(repositorySnapshot, connectionState);
        latestSnapshot = snapshot;
        completedRuns += 1;

        window.dispatchEvent(new CustomEvent(
          'tensofx:multi-timeframe-analysis-updated',
          { detail: snapshot }
        ));

        console.info(
          '[TensoFx Multi-Timeframe Analysis]',
          'Shared analysis snapshot completed.',
          {
            symbol: snapshot.symbol,
            status: snapshot.analysis_status,
            analysed: snapshot.analysed_timeframes,
            unavailable: snapshot.unavailable_timeframes,
            cacheReused: snapshot.technical_cache_reused_timeframes,
            decision: snapshot.decision
          }
        );

        return snapshot;
      } catch (error) {
        failedRuns += 1;
        window.dispatchEvent(new CustomEvent(
          'tensofx:multi-timeframe-analysis-error',
          {
            detail: {
              symbol,
              message: String(error?.message || error),
              occurred_at: new Date().toISOString()
            }
          }
        ));
        throw error;
      }
    })();

    requestInFlight = operation;
    try {
      return await operation;
    } finally {
      requestInFlight = null;
    }
  }

  async function refresh(symbol = DEFAULT_SYMBOL) {
    return run({ symbol, forceRefresh: true });
  }

  function getLatestSnapshot() {
    return latestSnapshot;
  }

  function getStatus() {
    return {
      version: VERSION,
      symbol: DEFAULT_SYMBOL,
      running: requestInFlight !== null,
      completed_runs: completedRuns,
      failed_runs: failedRuns,
      technical_cache_entries: technicalCache.size,
      technical_cache_hits: cacheHits,
      technical_cache_misses: cacheMisses,
      latest_snapshot_at: latestSnapshot?.generated_at || null,
      latest_snapshot_status: latestSnapshot?.analysis_status || 'NOT_RUN',
      connection_state: latestConnectionState
    };
  }

  window.addEventListener('tensofx:connection-state-updated', event => {
    captureConnectionState(event?.detail);
  });

  window.TensoFxMultiTimeframeAnalysis = Object.freeze({
    version: VERSION,
    symbol: DEFAULT_SYMBOL,
    timeframes: TIMEFRAMES,
    timeframeRoles: TIMEFRAME_ROLES,
    run,
    refresh,
    getLatestSnapshot,
    getStatus
  });

  console.info(`TensoFx Multi-Timeframe Analysis v${VERSION} initialised.`);
})(); 
