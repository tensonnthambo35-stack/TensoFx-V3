
/*
 * TensoFX V4 — Deterministic Analysis Engine
 * Phase 2.1: Analysis Foundation
 * Version: 1.1.0
 *
 * Responsibilities:
 * - Validate MT5 OHLC candle data.
 * - Assess market-data freshness.
 * - Standardise analysis results.
 * - Register independent strategy modules.
 * - Validate and aggregate module evidence.
 *
 * Safety:
 * - Never invent market data or evidence.
 * - Never approve a live trading decision.
 * - Never execute trades.
 * - WAIT remains the default decision.
 */

(() => {
  'use strict';

  if (window.TensoFxAnalysis) {
    console.warn('TensoFX Analysis Engine is already loaded.');
    return;
  }

  const VERSION = '1.1.0';
  const SCHEMA_VERSION = '1.1';

  const CONFIG = Object.freeze({
    symbols: Object.freeze([
      'EURUSD',
      'GBPUSD',
      'USDJPY',
      'USDCHF'
    ]),

    timeframes: Object.freeze([
      'M5',
      'M15',
      'H1',
      'H4',
      'D1'
    ]),

    maxCandles: 500,
    freshnessLimitSeconds: 180
  });

  const modules = new Map();

  const DIRECTIONS = Object.freeze([
    'BULLISH',
    'BEARISH',
    'NEUTRAL'
  ]);

  const EVIDENCE_STRENGTHS = Object.freeze([
    'LOW',
    'MEDIUM',
    'HIGH'
  ]);

  const LEVEL_TYPES = Object.freeze([
    'SUPPORT',
    'RESISTANCE',
    'SWING_HIGH',
    'SWING_LOW',
    'EQUILIBRIUM',
    'ENTRY',
    'STOP_LOSS',
    'TAKE_PROFIT',
    'OTHER'
  ]);

  const MARKET_CONTEXT_OPTIONS = Object.freeze({
    trend: [
      'UP',
      'DOWN',
      'RANGING',
      'UNASSESSED'
    ],

    structure: [
      'BULLISH',
      'BEARISH',
      'RANGING',
      'UNASSESSED'
    ],

    volatility: [
      'LOW',
      'NORMAL',
      'HIGH',
      'UNASSESSED'
    ],

    session: [
      'ASIA',
      'LONDON',
      'NEW_YORK',
      'OVERLAP',
      'OFF_SESSION',
      'UNASSESSED'
    ]
  });

  function isFiniteNumber(value) {
    return (
      typeof value === 'number' &&
      Number.isFinite(value)
    );
  }

  function isPositiveNumber(value) {
    return isFiniteNumber(value) && value > 0;
  }

  function createIssue(
    code,
    message,
    severity = 'WARNING'
  ) {
    return {
      code,
      message,
      severity
    };
  }

  function isPlainObject(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    );
  }

  function cleanText(value, maxLength = 300) {
    if (typeof value !== 'string') {
      return null;
    }

    const text = value.trim();

    if (!text || text.length > maxLength) {
      return null;
    }

    return text;
  }

  /*
   * Validate broker candle history.
   *
   * Expected timestamps:
   * Unix seconds.
   *
   * Required fields:
   * time, open, high, low, close.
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

      if (!isPlainObject(candle)) {
        issues.push(createIssue(
          'INVALID_CANDLE',
          `Candle ${i} is not a valid object.`,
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
      } = candle;

      if (
        !isPositiveNumber(time) ||
        !Number.isInteger(time) ||
        !isPositiveNumber(open) ||
        !isPositiveNumber(high) ||
        !isPositiveNumber(low) ||
        !isPositiveNumber(close)
      ) {
        issues.push(createIssue(
          'INVALID_OHLC_VALUE',
          `Candle ${i} contains invalid price or timestamp values.`,
          'ERROR'
        ));

        continue;
      }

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

      const tickVolume =
        candle.tick_volume === undefined
          ? 0
          : candle.tick_volume;

      if (
        !isFiniteNumber(tickVolume) ||
        tickVolume < 0
      ) {
        issues.push(createIssue(
          'INVALID_TICK_VOLUME',
          `Candle ${i} has invalid tick volume.`,
          'ERROR'
        ));

        continue;
      }

      const bar = {
        time,
        open,
        high,
        low,
        close,
        tick_volume: tickVolume
      };

      if (candle.spread !== undefined) {
        if (
          !isFiniteNumber(candle.spread) ||
          candle.spread < 0
        ) {
          issues.push(createIssue(
            'INVALID_SPREAD',
            `Candle ${i} has invalid spread.`,
            'ERROR'
          ));

          continue;
        }

        bar.spread = candle.spread;
      }

      if (candle.real_volume !== undefined) {
        if (
          !isFiniteNumber(candle.real_volume) ||
          candle.real_volume < 0
        ) {
          issues.push(createIssue(
            'INVALID_REAL_VOLUME',
            `Candle ${i} has invalid real volume.`,
            'ERROR'
          ));

          continue;
        }

        bar.real_volume = candle.real_volume;
      }

      bars.push(bar);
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
   * Freshness measures the time since the Worker
   * last received the market-data update.
   *
   * It does not prove that the Forex market is open.
   */
  function assessFreshness(
    receivedAt,
    now = Date.now()
  ) {
    if (
      typeof receivedAt !== 'string' ||
      !Number.isFinite(now)
    ) {
      return {
        status: 'UNKNOWN',
        ageSeconds: null,
        receivedAt: null
      };
    }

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

  function createResult(symbol, timeframe) {
    return {
      schema_version: SCHEMA_VERSION,
      engine_version: VERSION,

      symbol,
      timeframe,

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
        skipped: [],
        failed: []
      },

      module_results: [],

      warnings: []
    };
  }

  /*
   * Register an independent analysis module.
   */
  function registerModule(name, analyser) {
    if (
      typeof name !== 'string' ||
      !/^[a-z0-9_-]+$/i.test(name)
    ) {
      throw new TypeError(
        'Module name must contain only letters, numbers, underscores or hyphens.'
      );
    }

    if (typeof analyser !== 'function') {
      throw new TypeError(
        'Module analyser must be a function.'
      );
    }

    if (modules.has(name)) {
      throw new Error(
        `Module already registered: ${name}`
      );
    }

    modules.set(name, analyser);

    return true;
  }

  function unregisterModule(name) {
    return modules.delete(name);
  }

  /*
   * Validate and standardise one evidence item.
   *
   * Required:
   * {
   *   code: string,
   *   description: string,
   *   direction: BULLISH | BEARISH | NEUTRAL,
   *   strength: LOW | MEDIUM | HIGH
   * }
   *
   * Optional:
   * {
   *   price: number,
   *   confirmed: boolean
   * }
   */
  function normaliseEvidence(item, moduleName) {
    if (!isPlainObject(item)) {
      return null;
    }

    const code = cleanText(item.code, 80);
    const description = cleanText(
      item.description,
      500
    );

    const direction = item.direction;
    const strength = item.strength;

    if (
      !code ||
      !description ||
      !DIRECTIONS.includes(direction) ||
      !EVIDENCE_STRENGTHS.includes(strength)
    ) {
      return null;
    }

    const evidence = {
      code,
      description,
      direction,
      strength,
      source_module: moduleName
    };

    if (item.price !== undefined) {
      if (!isPositiveNumber(item.price)) {
        return null;
      }

      evidence.price = item.price;
    }

    if (item.confirmed !== undefined) {
      if (typeof item.confirmed !== 'boolean') {
        return null;
      }

      evidence.confirmed = item.confirmed;
    }

    return evidence;
  }

  /*
   * Validate and standardise a chart level.
   */
  function normaliseLevel(item, moduleName) {
    if (!isPlainObject(item)) {
      return null;
    }

    const type =
      typeof item.type === 'string'
        ? item.type.toUpperCase()
        : '';

    if (
      !LEVEL_TYPES.includes(type) ||
      !isPositiveNumber(item.price)
    ) {
      return null;
    }

    const level = {
      type,
      price: item.price,
      source_module: moduleName
    };

    const label = cleanText(item.label, 120);

    if (label) {
      level.label = label;
    }

    return level;
  }

  /*
   * Validate and standardise an invalidation condition.
   */
  function normaliseInvalidation(item, moduleName) {
    if (!isPlainObject(item)) {
      return null;
    }

    const description = cleanText(
      item.description,
      500
    );

    if (!description) {
      return null;
    }

    const invalidation = {
      description,
      source_module: moduleName
    };

    if (item.price !== undefined) {
      if (!isPositiveNumber(item.price)) {
        return null;
      }

      invalidation.price = item.price;
    }

    return invalidation;
  }

  function normaliseMarketContext(
    input,
    current,
    moduleName,
    warnings
  ) {
    if (input === undefined) {
      return current;
    }

    if (!isPlainObject(input)) {
      warnings.push(createIssue(
        'INVALID_MARKET_CONTEXT',
        `${moduleName} returned an invalid market context.`
      ));

      return current;
    }

    const updated = { ...current };

    for (const key of Object.keys(MARKET_CONTEXT_OPTIONS)) {
      if (input[key] === undefined) {
        continue;
      }

      if (
        !MARKET_CONTEXT_OPTIONS[key].includes(input[key])
      ) {
        warnings.push(createIssue(
          'INVALID_CONTEXT_VALUE',
          `${moduleName} returned an invalid ${key} value.`
        ));

        continue;
      }

      updated[key] = input[key];
    }

    return updated;
  }

  /*
   * Execute modules independently.
   *
   * Stale or unknown market data must never
   * be passed into strategy modules.
   */
  function runModules(context, registeredNames) {
    const results = [];
    const executed = [];
    const skipped = [];
    const failed = [];

    const evidence = [];
    const levels = [];
    const invalidation = [];

    const warnings = [];

    let marketContext = createEmptyContext();

    if (context.data.freshness !== 'FRESH') {
      for (const name of registeredNames) {
        skipped.push(name);
      }

      return {
        results,
        executed,
        skipped,
        failed,
        evidence,
        levels,
        invalidation,
        marketContext,
        warnings
      };
    }

    for (const [name, analyser] of modules.entries()) {
      try {
        const output = analyser(context);

        if (!isPlainObject(output)) {
          throw new Error(
            'Module returned an invalid result object.'
          );
        }

        const moduleEvidence = [];
        const moduleLevels = [];
        const moduleInvalidation = [];
        const moduleWarnings = [];

        if (output.evidence !== undefined) {
          if (!Array.isArray(output.evidence)) {
            moduleWarnings.push(
              'Evidence must be an array.'
            );
          } else {
            for (const item of output.evidence) {
              const normalised = normaliseEvidence(
                item,
                name
              );

              if (normalised) {
                moduleEvidence.push(normalised);
              } else {
                moduleWarnings.push(
                  'An invalid evidence item was ignored.'
                );
              }
            }
          }
        }

        if (output.levels !== undefined) {
          if (!Array.isArray(output.levels)) {
            moduleWarnings.push(
              'Levels must be an array.'
            );
          } else {
            for (const item of output.levels) {
              const normalised = normaliseLevel(
                item,
                name
              );

              if (normalised) {
                moduleLevels.push(normalised);
              } else {
                moduleWarnings.push(
                  'An invalid level was ignored.'
                );
              }
            }
          }
        }

        if (output.invalidation !== undefined) {
          if (!Array.isArray(output.invalidation)) {
            moduleWarnings.push(
              'Invalidation must be an array.'
            );
          } else {
            for (const item of output.invalidation) {
              const normalised = normaliseInvalidation(
                item,
                name
              );

              if (normalised) {
                moduleInvalidation.push(normalised);
              } else {
                moduleWarnings.push(
                  'An invalid invalidation condition was ignored.'
                );
              }
            }
          }
        }

        const bias = DIRECTIONS.includes(output.bias)
          ? output.bias
          : 'NEUTRAL';

        if (
          output.bias !== undefined &&
          !DIRECTIONS.includes(output.bias)
        ) {
          moduleWarnings.push(
            'Invalid module bias was replaced with NEUTRAL.'
          );
        }

        marketContext = normaliseMarketContext(
          output.market_context,
          marketContext,
          name,
          warnings
        );

        const notes = Array.isArray(output.notes)
          ? output.notes
              .filter(note => typeof note === 'string')
              .map(note => note.trim())
              .filter(Boolean)
              .slice(0, 20)
          : [];

        evidence.push(...moduleEvidence);
        levels.push(...moduleLevels);
        invalidation.push(...moduleInvalidation);

        results.push({
          name,
          status: 'ANALYZED',
          bias,
          evidence: moduleEvidence,
          levels: moduleLevels,
          invalidation: moduleInvalidation,
          notes,
          warnings: moduleWarnings
        });

        executed.push(name);

        if (moduleWarnings.length > 0) {
          warnings.push(createIssue(
            'MODULE_OUTPUT_WARNING',
            `${name}: ${moduleWarnings.join(' ')}`
          ));
        }

      } catch (error) {
        failed.push(name);

        results.push({
          name,
          status: 'ERROR',
          error: cleanText(
            error && error.message,
            300
          ) || 'Unknown module execution error.'
        });

        warnings.push(createIssue(
          'MODULE_EXECUTION_FAILURE',
          `${name} failed during analysis.`
        ));
      }
    }

    return {
      results,
      executed,
      skipped,
      failed,
      evidence,
      levels,
      invalidation,
      marketContext,
      warnings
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
    if (!isPlainObject(input)) {
      throw new TypeError(
        'Analysis input is required.'
      );
    }

    const symbol = input.symbol;
    const timeframe = input.timeframe;

    if (!CONFIG.symbols.includes(symbol)) {
      throw new Error(
        `Unsupported symbol: ${symbol}`
      );
    }

    if (!CONFIG.timeframes.includes(timeframe)) {
      throw new Error(
        `Unsupported timeframe: ${timeframe}`
      );
    }

    const result = createResult(
      symbol,
      timeframe
    );

    const validation = validateCandles(input.bars);

    if (!validation.valid) {
      result.data.status = 'INVALID';
      result.warnings.push(...validation.issues);

      return result;
    }

    const bars = validation.bars;

    const freshness = assessFreshness(
      input.received_at
    );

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
      result.warnings.push(createIssue(
        'MARKET_DATA_NOT_FRESH',
        'Market data is stale or its reception time cannot be verified. Strategy modules were not executed.'
      ));
    }

    /*
     * Freeze each candle and the array itself.
     * Modules cannot alter the shared input history.
     */
    const immutableBars = Object.freeze(
      bars.map(bar => Object.freeze({ ...bar }))
    );

    const immutableData = Object.freeze({
      ...result.data
    });

    const context = Object.freeze({
      symbol,
      timeframe,
      bars: immutableBars,
      data: immutableData
    });

    const registeredNames = [...modules.keys()];

    const moduleRun = runModules(
      context,
      registeredNames
    );

    result.modules = {
      registered: registeredNames,
      executed: moduleRun.executed,
      skipped: moduleRun.skipped,
      failed: moduleRun.failed
    };

    result.module_results = moduleRun.results;

    /*
     * Aggregate validated module output.
     * This is evidence collection only.
     * It does not approve trading signals.
     */
    result.evidence = moduleRun.evidence;
    result.levels = moduleRun.levels;
    result.invalidation = moduleRun.invalidation;

    result.market_context = moduleRun.marketContext;

    result.warnings.push(...moduleRun.warnings);

    if (registeredNames.length === 0) {
      result.warnings.push(createIssue(
        'NO_STRATEGY_MODULES',
        'No technical analysis modules have been registered.'
      ));
    }

    if (moduleRun.failed.length > 0) {
      result.warnings.push(createIssue(
        'MODULE_EXECUTION_FAILURE',
        'One or more analysis modules failed.'
      ));
    }

    /*
     * Phase 2.1 does not make trading decisions.
     * Phase 3 will implement confluence,
     * evidence quality and signal validation.
     */
    result.bias = 'NEUTRAL';
    result.decision = 'WAIT';
    result.evidence_quality = 'INSUFFICIENT';

    return result;
  }

  /*
   * Public API
   */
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
