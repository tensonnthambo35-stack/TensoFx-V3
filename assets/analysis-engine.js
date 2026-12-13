
/*
 * TensoFX V4 — Deterministic Analysis Engine
 * Phase 2.1: Analysis Result Schema and Foundation
 *
 * Responsibilities:
 * - Validate MT5 OHLC candle data.
 * - Check candle-data freshness.
 * - Standardise analysis results.
 * - Register independent strategy modules.
 * - Collect structured evidence.
 *
 * Safety:
 * - No invented market data.
 * - No automatic BUY or SELL decisions.
 * - No live order execution.
 * - WAIT remains the default decision.
 */

(() => {
  'use strict';

  if (window.TensoFxAnalysis) {
    console.warn('TensoFX Analysis Engine is already loaded.');
    return;
  }

  const VERSION = '1.0.0';
  const SCHEMA_VERSION = '1.0';

  const CONFIG = Object.freeze({
    symbols: [
      'EURUSD',
      'GBPUSD',
      'USDJPY',
      'USDCHF'
    ],

    timeframes: [
      'M5',
      'M15',
      'H1',
      'H4',
      'D1'
    ],

    maxCandles: 500,
    freshnessLimitSeconds: 180
  });

  const modules = new Map();

  const ALLOWED_DIRECTIONS = [
    'BULLISH',
    'BEARISH',
    'NEUTRAL'
  ];

  const ALLOWED_DECISIONS = [
    'BUY',
    'SELL',
    'WAIT'
  ];

  function isFiniteNumber(value) {
    return (
      typeof value === 'number' &&
      Number.isFinite(value)
    );
  }

  function createIssue(code, message, severity = 'WARNING') {
    return {
      code,
      message,
      severity
    };
  }

  /*
   * Validate and normalise broker candle history.
   * Input timestamps use Unix seconds.
   */
  function validateCandles(input) {
    const issues = [];

    if (!Array.isArray(input)) {
      return {
        valid: false,
        bars: [],
        issues: [
          createIssue(
            'INVALID_CANDLE_ARRAY',
            'Candle history must be an array.',
            'ERROR'
          )
        ]
      };
    }

    if (
      input.length === 0 ||
      input.length > CONFIG.maxCandles
    ) {
      return {
        valid: false,
        bars: [],
        issues: [
          createIssue(
            'INVALID_CANDLE_COUNT',
            'Candle count must be between 1 and 500.',
            'ERROR'
          )
        ]
      };
    }

    const bars = [];

    for (let i = 0; i < input.length; i++) {
      const candle = input[i];

      if (!candle || typeof candle !== 'object') {
        issues.push(createIssue(
          'INVALID_CANDLE',
          `Candle ${i} is not a valid object.`,
          'ERROR'
        ));
        continue;
      }

      const fields = [
        'time',
        'open',
        'high',
        'low',
        'close'
      ];

      const values = {};

      let valid = true;

      for (const field of fields) {
        const value = Number(candle[field]);

        if (!Number.isFinite(value) || value <= 0) {
          valid = false;
          break;
        }

        values[field] = value;
      }

      if (!valid) {
        issues.push(createIssue(
          'INVALID_OHLC_VALUE',
          `Candle ${i} contains an invalid OHLC value.`,
          'ERROR'
        ));
        continue;
      }

      const {
        time,
        open,
        high,
        low,
        close
      } = values;

      if (
        high < low ||
        high < open ||
        high < close ||
        low > open ||
        low > close
      ) {
        issues.push(createIssue(
          'INVALID_OHLC_STRUCTURE',
          `Candle ${i} violates OHLC price relationships.`,
          'ERROR'
        ));
        continue;
      }

      const tickVolume = Number(candle.tick_volume ?? 0);

      if (
        !Number.isFinite(tickVolume) ||
        tickVolume < 0
      ) {
        issues.push(createIssue(
          'INVALID_TICK_VOLUME',
          `Candle ${i} has invalid tick volume.`,
          'ERROR'
        ));
        continue;
      }

      bars.push({
        time,
        open,
        high,
        low,
        close,
        tick_volume: tickVolume
      });
    }

    if (bars.length !== input.length) {
      return {
        valid: false,
        bars: [],
        issues
      };
    }

    for (let i = 1; i < bars.length; i++) {
      if (bars[i].time <= bars[i - 1].time) {
        issues.push(createIssue(
          'INVALID_CHRONOLOGY',
          'Candles must have strictly increasing timestamps.',
          'ERROR'
        ));

        return {
          valid: false,
          bars: [],
          issues
        };
      }
    }

    return {
      valid: true,
      bars,
      issues
    };
  }

  /*
   * Assess data upload freshness.
   * Freshness describes data reception, not proof
   * that the Forex market is currently open.
   */
  function assessFreshness(receivedAt, now = Date.now()) {
    const timestamp = Date.parse(receivedAt);

    if (!Number.isFinite(timestamp)) {
      return {
        status: 'UNKNOWN',
        ageSeconds: null,
        receivedAt: null
      };
    }

    const difference = (now - timestamp) / 1000;

    if (difference < -60) {
      return {
        status: 'UNKNOWN',
        ageSeconds: null,
        receivedAt: new Date(timestamp).toISOString()
      };
    }

    const ageSeconds = Math.max(0, difference);

    return {
      status:
        ageSeconds <= CONFIG.freshnessLimitSeconds
          ? 'FRESH'
          : 'STALE',

      ageSeconds: Math.floor(ageSeconds),

      receivedAt: new Date(timestamp).toISOString()
    };
  }

  function createEmptyContext() {
    return {
      trend: 'UNASSESSED',
      structure: 'UNASSESSED',
      volatility: 'UNASSESSED',
      session: 'UNASSESSED'
    };
  }

  /*
   * Standard result structure.
   * All analysis begins with WAIT.
   */
  function createResult(context) {
    return {
      schema_version: SCHEMA_VERSION,
      engine_version: VERSION,

      symbol: context.symbol,
      timeframe: context.timeframe,

      generated_at: new Date().toISOString(),

      data: {
        source: 'TensoFxBridge',
        status: 'UNVERIFIED',
        freshness: 'UNKNOWN',
        age_seconds: null,
        candle_count: 0,
        first_candle_at: null,
        last_candle_at: null,
        received_at: null
      },

      market_context: createEmptyContext(),

      bias: 'NEUTRAL',
      decision: 'WAIT',
      evidence_quality: 'INSUFFICIENT',

      evidence: [],
      levels: [],
      invalidation: [],

      modules: {
        registered: [],
        executed: [],
        failed: []
      },

      module_results: [],

      warnings: []
    };
  }

  function registerModule(name, analyser) {
    if (
      typeof name !== 'string' ||
      !/^[a-z0-9_-]+$/i.test(name)
    ) {
      throw new TypeError('Invalid analysis module name.');
    }

    if (typeof analyser !== 'function') {
      throw new TypeError('Module analyser must be a function.');
    }

    if (modules.has(name)) {
      throw new Error(`Module already registered: ${name}`);
    }

    modules.set(name, analyser);

    return true;
  }

  function unregisterModule(name) {
    return modules.delete(name);
  }

  /*
   * Run all registered modules independently.
   * This stage collects findings but does not
   * combine them into a trading signal.
   */
  function runModules(context) {
    const results = [];
    const executed = [];
    const failed = [];

    for (const [name, analyser] of modules.entries()) {
      try {
        const output = analyser(context);

        if (!output || typeof output !== 'object') {
          throw new Error('Module returned an invalid result.');
        }

        const result = {
          name,
          status: 'ANALYZED',
          bias: ALLOWED_DIRECTIONS.includes(output.bias)
            ? output.bias
            : 'NEUTRAL',

          evidence: Array.isArray(output.evidence)
            ? output.evidence
            : [],

          levels: Array.isArray(output.levels)
            ? output.levels
            : [],

          invalidation: Array.isArray(output.invalidation)
            ? output.invalidation
            : [],

          notes: Array.isArray(output.notes)
            ? output.notes
            : []
        };

        results.push(result);
        executed.push(name);

      } catch (error) {
        failed.push(name);

        results.push({
          name,
          status: 'ERROR',
          error: error.message
        });
      }
    }

    return {
      results,
      executed,
      failed
    };
  }

  /*
   * Main public analysis entry point.
   *
   * Input:
   * {
   *   symbol: 'EURUSD',
   *   timeframe: 'M5',
   *   bars: [...],
   *   received_at: 'ISO timestamp'
   * }
   */
  function analyze(input) {
    if (!input || typeof input !== 'object') {
      throw new TypeError('Analysis input is required.');
    }

    const symbol = input.symbol;
    const timeframe = input.timeframe;

    if (!CONFIG.symbols.includes(symbol)) {
      throw new Error(`Unsupported symbol: ${symbol}`);
    }

    if (!CONFIG.timeframes.includes(timeframe)) {
      throw new Error(`Unsupported timeframe: ${timeframe}`);
    }

    const result = createResult({
      symbol,
      timeframe
    });

    const validation = validateCandles(input.bars);

    if (!validation.valid) {
      result.data.status = 'INVALID';
      result.warnings = validation.issues;

      return result;
    }

    const bars = validation.bars;

    const freshness = assessFreshness(input.received_at);

    result.data = {
      source: 'TensoFxBridge',
      status: 'VALIDATED',
      freshness: freshness.status,
      age_seconds: freshness.ageSeconds,
      candle_count: bars.length,
      first_candle_at: new Date(
        bars[0].time * 1000
      ).toISOString(),
      last_candle_at: new Date(
        bars[bars.length - 1].time * 1000
      ).toISOString(),
      received_at: freshness.receivedAt
    };

    if (freshness.status !== 'FRESH') {
      result.warnings.push(
        createIssue(
          'MARKET_DATA_NOT_FRESH',
          'Candle data is stale or its reception time cannot be verified.',
          'WARNING'
        )
      );
    }

    const context = Object.freeze({
      symbol,
      timeframe,
      bars,
      data: result.data
    });

    const moduleRun = runModules(context);

    result.modules = {
      registered: [...modules.keys()],
      executed: moduleRun.executed,
      failed: moduleRun.failed
    };

    result.module_results = moduleRun.results;

    if (modules.size === 0) {
      result.warnings.push(
        createIssue(
          'NO_STRATEGY_MODULES',
          'No technical analysis modules have been registered.'
        )
      );
    }

    if (moduleRun.failed.length > 0) {
      result.warnings.push(
        createIssue(
          'MODULE_EXECUTION_FAILURE',
          'One or more analysis modules failed.'
        )
      );
    }

    // Phase 2.1 does not approve trading signals.
    // Phase 3 will implement evidence confluence.
    result.bias = 'NEUTRAL';
    result.decision = 'WAIT';
    result.evidence_quality = 'INSUFFICIENT';

    return result;
  }

  window.TensoFxAnalysis = Object.freeze({
    version: VERSION,
    schemaVersion: SCHEMA_VERSION,
    config: CONFIG,

    validateCandles,
    assessFreshness,

    registerModule,
    unregisterModule,

    analyze,

    getRegisteredModules() {
      return [...modules.keys()];
    }
  });

  console.info(
    `TensoFX Analysis Engine v${VERSION} initialised.`
  );

})();
