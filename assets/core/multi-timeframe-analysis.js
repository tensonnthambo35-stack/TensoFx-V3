
/*
 * TensoFx V3 — Multi-Timeframe Analysis Coordinator
 * Version: 1.0.0
 *
 * Responsibilities:
 * - Retrieve independent historical datasets for all supported timeframes.
 * - Run the existing deterministic Analysis Engine separately per timeframe.
 * - Preserve each timeframe's independent analytical findings.
 * - Build and publish one shared multi-timeframe snapshot.
 * - Preserve stale, unavailable and partial-data states.
 * - Capture the latest MT5 connection state.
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
    console.warn(
      'TensoFx Multi-Timeframe Analysis is already loaded.'
    );
    return;
  }

  const VERSION = '1.0.0';

  const DEFAULT_SYMBOL = 'EURUSD';

  const TIMEFRAME_ROLES = Object.freeze({
    D1: 'MAJOR_DIRECTIONAL_CONTEXT',
    H4: 'PRIMARY_MARKET_STRUCTURE',
    H1: 'INTERMEDIATE_STRUCTURE',
    M15: 'ENTRY_CONFIRMATION_CONTEXT',
    M5: 'OPTIONAL_ENTRY_REFINEMENT'
  });

  const TIMEFRAMES = Object.freeze([
    'D1',
    'H4',
    'H1',
    'M15',
    'M5'
  ]);

  const CONNECTION_STATES = Object.freeze([
    'checking',
    'live',
    'stale',
    'market_closed',
    'disconnected'
  ]);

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

  function isValidTimestamp(value) {
    return (
      typeof value === 'string' &&
      value.trim().length > 0 &&
      Number.isFinite(Date.parse(value))
    );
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
      detail.marketStatus === 'OPEN' ||
      detail.marketStatus === 'CLOSED'
        ? detail.marketStatus
        : 'UNKNOWN';

    latestConnectionState = Object.freeze({
      state,

      lastTickTime:
        Number.isFinite(detail.lastTickTime)
          ? detail.lastTickTime
          : null,

      tickAgeSeconds:
        Number.isFinite(detail.tickAgeSeconds)
          ? detail.tickAgeSeconds
          : null,

      receivedAt:
        isValidTimestamp(detail.receivedAt)
          ? detail.receivedAt
          : null,

      receivedAgeSeconds:
        Number.isFinite(detail.receivedAgeSeconds)
          ? detail.receivedAgeSeconds
          : null,

      marketStatus,

      observedAt:
        isValidTimestamp(detail.observedAt)
          ? detail.observedAt
          : null,

      liveEligible:
        state === 'live' &&
        marketStatus === 'OPEN' &&
        detail.liveEligible === true
    });
  }

  function validateDependencies() {
    const repository =
      window.TensoFxMarketDataRepository;

    const engine =
      window.TensoFxAnalysis;

    if (
      !repository ||
      typeof repository.getSnapshot !== 'function'
    ) {
      throw new Error(
        'The independent Market Data Repository is not loaded.'
      );
    }

    if (
      !engine ||
      typeof engine.analyze !== 'function'
    ) {
      throw new Error(
        'The deterministic Analysis Engine is not loaded.'
      );
    }

    return {
      repository,
      engine
    };
  }

  function createUnavailableResult(
    symbol,
    timeframe,
    series
  ) {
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
      reason:
        series?.error ||
        'No validated historical candle series is available.',
      analysis: null
    });
  }

  function analyseTimeframe(
    engine,
    symbol,
    timeframe,
    series,
    connectionState
  ) {
    if (
      !series ||
      !Array.isArray(series.bars) ||
      series.bars.length === 0
    ) {
      return createUnavailableResult(
        symbol,
        timeframe,
        series
      );
    }

    if (series.symbol !== symbol) {
      return createUnavailableResult(
        symbol,
        timeframe,
        {
          ...series,
          error: 'Repository returned a different symbol.'
        }
      );
    }

    if (series.timeframe !== timeframe) {
      return createUnavailableResult(
        symbol,
        timeframe,
        {
          ...series,
          error: 'Repository returned a different timeframe.'
        }
      );
    }

    const analysis = engine.analyze({
      symbol,
      timeframe,
      received_at: series.received_at,
      bars: series.bars,
      connection_state: connectionState
    });

    if (!analysis || typeof analysis !== 'object') {
      throw new Error(
        `${timeframe} analysis returned an invalid result.`
      );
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

      first_candle_at:
        analysis.data?.first_candle_at || null,

      last_candle_at:
        analysis.data?.last_candle_at || null,

      received_at:
        analysis.data?.received_at || null,

      analysis_mode:
        liveEligible
          ? 'LIVE_ELIGIBLE'
          : 'HISTORICAL_CONTEXT',

      live_eligible: liveEligible,

      analysis
    });
  }

  function buildSnapshot(
    repositorySnapshot,
    connectionState
  ) {
    const { engine } = validateDependencies();

    const timeframes = {};

    let analysedCount = 0;
    let unavailableCount = 0;
    let liveEligibleCount = 0;

    for (const timeframe of TIMEFRAMES) {
      const series =
        repositorySnapshot.timeframes?.[timeframe];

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
          reason: String(
            error?.message || error
          ),
          analysis: null
        });
      }

      timeframes[timeframe] = result;

      if (result.status === 'ANALYSED') {
        analysedCount += 1;
      } else {
        unavailableCount += 1;
      }

      if (result.live_eligible === true) {
        liveEligibleCount += 1;
      }
    }

    const analysisStatus =
      analysedCount === TIMEFRAMES.length
        ? 'COMPLETE'
        : analysedCount > 0
          ? 'PARTIAL'
          : 'UNAVAILABLE';

    return Object.freeze({
      version: VERSION,
      symbol: repositorySnapshot.symbol,
      source: 'MARKET_DB',

      generated_at: new Date().toISOString(),

      data_availability:
        repositorySnapshot.availability,

      analysis_status: analysisStatus,

      timeframe_count: TIMEFRAMES.length,
      analysed_timeframes: analysedCount,
      unavailable_timeframes: unavailableCount,
      live_eligible_timeframes: liveEligibleCount,

      connection_state: connectionState,

      timeframe_roles: TIMEFRAME_ROLES,

      timeframes: Object.freeze(timeframes),

      /*
       * Central evaluation is deliberately not implemented here.
       * No directional consensus is manufactured.
       */
      central_evaluation: 'NOT_IMPLEMENTED',
      bias: 'NEUTRAL',
      decision: 'WAIT'
    });
  }

  async function run(options = {}) {
    if (requestInFlight) {
      return requestInFlight;
    }

    const symbol =
      options.symbol || DEFAULT_SYMBOL;

    const forceRefresh =
      options.forceRefresh === true;

    const connectionState =
      options.connectionState &&
      typeof options.connectionState === 'object'
        ? options.connectionState
        : latestConnectionState;

    const operation = (async () => {
      try {
        const { repository } =
          validateDependencies();

        const repositorySnapshot =
          await repository.getSnapshot(
            symbol,
            { forceRefresh }
          );

        if (
          !repositorySnapshot ||
          !repositorySnapshot.timeframes
        ) {
          throw new Error(
            'The repository returned an invalid multi-timeframe snapshot.'
          );
        }

        const snapshot = buildSnapshot(
          repositorySnapshot,
          connectionState
        );

        latestSnapshot = snapshot;
        completedRuns += 1;

        window.dispatchEvent(
          new CustomEvent(
            'tensofx:multi-timeframe-analysis-updated',
            {
              detail: snapshot
            }
          )
        );

        console.info(
          '[TensoFx Multi-Timeframe Analysis]',
          'Shared analysis snapshot completed.',
          {
            symbol: snapshot.symbol,
            status: snapshot.analysis_status,
            analysed: snapshot.analysed_timeframes,
            unavailable: snapshot.unavailable_timeframes,
            decision: snapshot.decision
          }
        );

        return snapshot;

      } catch (error) {
        failedRuns += 1;

        window.dispatchEvent(
          new CustomEvent(
            'tensofx:multi-timeframe-analysis-error',
            {
              detail: {
                symbol,
                message: String(
                  error?.message || error
                ),
                occurred_at: new Date().toISOString()
              }
            }
          )
        );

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
    return run({
      symbol,
      forceRefresh: true
    });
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
      latest_snapshot_at:
        latestSnapshot?.generated_at || null,
      latest_snapshot_status:
        latestSnapshot?.analysis_status || 'NOT_RUN',
      connection_state: latestConnectionState
    };
  }

  window.addEventListener(
    'tensofx:connection-state-updated',
    event => {
      captureConnectionState(event?.detail);
    }
  );

  window.TensoFxMultiTimeframeAnalysis =
    Object.freeze({
      version: VERSION,
      symbol: DEFAULT_SYMBOL,
      timeframes: TIMEFRAMES,
      timeframeRoles: TIMEFRAME_ROLES,

      run,
      refresh,
      getLatestSnapshot,
      getStatus
    });

  console.info(
    `TensoFx Multi-Timeframe Analysis v${VERSION} initialised.`
  );

})();
