
/*
 * TensoFX V4 — Deterministic Analysis Engine
 * Phase 2.1: Analysis Foundation
 * Version: 1.2.0
 *
 * Improvements:
 * - Candle-based freshness validation.
 * - Independent Worker receipt-time validation.
 * - CAT Forex session detection.
 * - Session overlap detection.
 * - Weekly Forex market status.
 * - Timeframe-aware candle freshness.
 * - Safe strategy-module execution.
 *
 * Safety:
 * - Never invent market data or evidence.
 * - Never analyse stale data as fresh.
 * - Never execute strategies when the market is closed.
 * - Never approve live trading decisions.
 * - WAIT remains the default decision.
 */

(() => {
  'use strict';

  if (window.TensoFxAnalysis) {
    console.warn('TensoFX Analysis Engine is already loaded.');
    return;
  }

  const VERSION = '1.2.0';
  const SCHEMA_VERSION = '1.2';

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

    timezone: 'Africa/Blantyre',
    timezoneLabel: 'CAT',
    utcOffset: '+02:00',

    maxCandles: 500,

    // Worker receipt must be recent.
    receiptFreshnessLimitSeconds: 180,

    // Maximum allowed age of the latest candle.
    // Allows approximately 1.5 timeframe periods
    // plus 90 seconds of transmission tolerance.
    candleFreshnessLimits: Object.freeze({
      M5: 540,
      M15: 1440,
      H1: 5490,
      H4: 21690,
      D1: 129690
    }),

    // Session hours are CAT (UTC+2).
    sessions: Object.freeze({
      SYDNEY: Object.freeze({
        open: 0,
        close: 540
      }),

      TOKYO: Object.freeze({
        open: 120,
        close: 660
      }),

      LONDON: Object.freeze({
        open: 600,
        close: 1140
      }),

      NEW_YORK: Object.freeze({
        open: 900,
        close: 1440
      })
    }),

    // Monday 00:00 CAT to Saturday 00:00 CAT.
    weeklyOpenDay: 1,
    weeklyOpenMinute: 0,
    weeklyCloseDay: 6,
    weeklyCloseMinute: 0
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

  const WEEKDAYS = Object.freeze({
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6
  });

  const TIMEFRAME_SECONDS = Object.freeze({
    M5: 300,
    M15: 900,
    H1: 3600,
    H4: 14400,
    D1: 86400
  });

  const CAT_FORMATTER = new Intl.DateTimeFormat(
    'en-US',
    {
      timeZone: CONFIG.timezone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }
  );

  function isFiniteNumber(value) {
    return (
      typeof value === 'number' &&
      Number.isFinite(value)
    );
  }

  function isPositiveNumber(value) {
    return isFiniteNumber(value) && value > 0;
  }

  function isPlainObject(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    );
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

  function getCATClock(now = Date.now()) {
    if (!Number.isFinite(now)) {
      return null;
    }

    const parts = CAT_FORMATTER.formatToParts(
      new Date(now)
    );

    const values = {};

    for (const part of parts) {
      values[part.type] = part.value;
    }

    const weekday = WEEKDAYS[values.weekday];

    if (weekday === undefined) {
      return null;
    }

    const hour = Number(values.hour);
    const minute = Number(values.minute);
    const second = Number(values.second);

    return {
      weekday,
      hour,
      minute,
      second,
      minuteOfDay: hour * 60 + minute,
      time: `${values.hour}:${values.minute}:${values.second}`,
      timezone: CONFIG.timezoneLabel
    };
  }

  /*
   * Determine the Forex weekly market status.
   *
   * Configured schedule:
   * OPEN: Monday 00:00 CAT to Friday 23:59 CAT.
   * CLOSED: Saturday and Sunday.
   *
   * Broker holidays and special closures are
   * not independently verified by this schedule.
   */
  function getWeeklyMarketStatus(clock) {
    if (!clock) {
      return {
        status: 'UNKNOWN',
        reason: 'CAT clock could not be determined.'
      };
    }

    const day = clock.weekday;
    const minute = clock.minuteOfDay;

    const isOpen =
      (
        day >= CONFIG.weeklyOpenDay &&
        day < CONFIG.weeklyCloseDay
      ) ||
      (
        day === CONFIG.weeklyOpenDay &&
        minute >= CONFIG.weeklyOpenMinute
      ) ||
      (
        day === CONFIG.weeklyCloseDay &&
        minute < CONFIG.weeklyCloseMinute
      );

    return {
      status: isOpen ? 'OPEN' : 'CLOSED',

      reason: isOpen
        ? 'Inside the configured weekly Forex session.'
        : 'Outside the configured weekly Forex session.'
    };
  }

  /*
   * Determine all active Forex sessions.
   * Multiple sessions may be active simultaneously.
   */
  function getActiveSessions(minuteOfDay) {
    const active = [];

    for (const [name, hours] of Object.entries(
      CONFIG.sessions
    )) {
      if (
        minuteOfDay >= hours.open &&
        minuteOfDay < hours.close
      ) {
        active.push(name);
      }
    }

    return active;
  }

  function getSessionLabel(activeSessions) {
    if (
      activeSessions.includes('LONDON') &&
      activeSessions.includes('NEW_YORK')
    ) {
      return 'LONDON_NEW_YORK_OVERLAP';
    }

    if (
      activeSessions.includes('SYDNEY') &&
      activeSessions.includes('TOKYO')
    ) {
      return 'SYDNEY_TOKYO_OVERLAP';
    }

    if (
      activeSessions.includes('LONDON') &&
      activeSessions.includes('TOKYO')
    ) {
      return 'LONDON_TOKYO_OVERLAP';
    }

    if (activeSessions.length > 1) {
      return 'MULTI_SESSION_OVERLAP';
    }

    return activeSessions[0] || 'OFF_SESSION';
  }

  function getSessionContext(activeSessions) {
    if (activeSessions.length === 0) {
      return 'OFF_SESSION';
    }

    if (activeSessions.length > 1) {
      return 'OVERLAP';
    }

    if (
      activeSessions[0] === 'SYDNEY' ||
      activeSessions[0] === 'TOKYO'
    ) {
      return 'ASIA';
    }

    if (activeSessions[0] === 'LONDON') {
      return 'LONDON';
    }

    if (activeSessions[0] === 'NEW_YORK') {
      return 'NEW_YORK';
    }

    return 'UNASSESSED';
  }

  /*
   * Public market-session assessment.
   */
  function assessMarketSession(now = Date.now()) {
    const clock = getCATClock(now);

    if (!clock) {
      return {
        status: 'UNKNOWN',
        timezone: CONFIG.timezoneLabel,
        active_sessions: [],
        session_label: 'UNKNOWN',
        context: 'UNASSESSED'
      };
    }

    const weekly = getWeeklyMarketStatus(clock);

    const activeSessions =
      weekly.status === 'OPEN'
        ? getActiveSessions(clock.minuteOfDay)
        : [];

    return {
      status: weekly.status,

      reason: weekly.reason,

      timezone: CONFIG.timezoneLabel,

      local_time: clock.time,

      weekday: clock.weekday,

      active_sessions: activeSessions,

      session_label:
        weekly.status === 'OPEN'
          ? getSessionLabel(activeSessions)
          : 'MARKET_CLOSED',

      context:
        weekly.status === 'OPEN'
          ? getSessionContext(activeSessions)
          : 'OFF_SESSION'
    };
  }

  /*
   * Validate broker candle history.
   *
   * Expected timestamps:
   * Unix seconds.
   *
   * Required:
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
   * Assess data freshness using:
   * 1. Market session status.
   * 2. Worker receipt timestamp.
   * 3. Latest candle timestamp.
   * 4. Selected timeframe.
   *
   * A recent Worker upload cannot make old
   * historical candles appear fresh.
   */
  function assessFreshness(
    receivedAt,
    latestCandleTime,
    timeframe,
    now = Date.now()
  ) {
    const market = assessMarketSession(now);

    if (market.status === 'CLOSED') {
      return {
        status: 'MARKET_CLOSED',
        reason: 'Forex weekly market is closed.',
        ageSeconds: null,
        candleAgeSeconds: null,
        receiptAgeSeconds: null,
        market
      };
    }

    if (
      market.status !== 'OPEN' ||
      !Number.isFinite(now)
    ) {
      return {
        status: 'UNKNOWN',
        reason: 'Market status or clock could not be verified.',
        ageSeconds: null,
        candleAgeSeconds: null,
        receiptAgeSeconds: null,
        market
      };
    }

    if (
      typeof receivedAt !== 'string' ||
      !isPositiveNumber(latestCandleTime) ||
      !Number.isInteger(latestCandleTime) ||
      !CONFIG.timeframes.includes(timeframe)
    ) {
      return {
        status: 'UNKNOWN',
        reason: 'Required receipt time, candle time or timeframe is missing.',
        ageSeconds: null,
        candleAgeSeconds: null,
        receiptAgeSeconds: null,
        market
      };
    }

    const receiptTimestamp = Date.parse(receivedAt);

    if (!Number.isFinite(receiptTimestamp)) {
      return {
        status: 'UNKNOWN',
        reason: 'Worker receipt timestamp is invalid.',
        ageSeconds: null,
        candleAgeSeconds: null,
        receiptAgeSeconds: null,
        market
      };
    }

    const nowSeconds = now / 1000;

    const receiptAgeSeconds =
      (now - receiptTimestamp) / 1000;

    const candleAgeSeconds =
      nowSeconds - latestCandleTime;

    if (
      receiptAgeSeconds < -60 ||
      candleAgeSeconds < -60
    ) {
      return {
        status: 'UNKNOWN',
        reason: 'A timestamp is unexpectedly in the future.',
        ageSeconds: null,
        candleAgeSeconds: null,
        receiptAgeSeconds: null,
        market
      };
    }

    const safeReceiptAge = Math.max(
      0,
      receiptAgeSeconds
    );

    const safeCandleAge = Math.max(
      0,
      candleAgeSeconds
    );

    const candleLimit =
      CONFIG.candleFreshnessLimits[timeframe];

    const receiptIsFresh =
      safeReceiptAge <=
      CONFIG.receiptFreshnessLimitSeconds;

    const candleIsFresh =
      safeCandleAge <= candleLimit;

    let status = 'FRESH';
    let reason = 'Worker and candle timestamps are current.';

    if (!receiptIsFresh && !candleIsFresh) {
      status = 'STALE';

      reason =
        'Both Worker receipt time and candle data are stale.';
    } else if (!receiptIsFresh) {
      status = 'STALE';

      reason =
        'Worker has not reported a recent data update.';
    } else if (!candleIsFresh) {
      status = 'STALE';

      reason =
        'Latest candle is older than the allowed timeframe threshold.';
    }

    return {
      status,
      reason,

      ageSeconds: Math.floor(safeCandleAge),

      candleAgeSeconds: Math.floor(safeCandleAge),

      receiptAgeSeconds: Math.floor(safeReceiptAge),

      maxCandleAgeSeconds: candleLimit,

      maxReceiptAgeSeconds:
        CONFIG.receiptFreshnessLimitSeconds,

      market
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
        candle_age_seconds: null,
        receipt_age_seconds: null,
        candle_count: 0,
        first_candle_at: null,
        last_candle_at: null,
        received_at: null
      },

      market: {
        status: 'UNKNOWN',
        timezone: CONFIG.timezoneLabel,
        active_sessions: [],
        session_label: 'UNKNOWN'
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

    for (const key of Object.keys(
      MARKET_CONTEXT_OPTIONS
    )) {
      if (input[key] === undefined) {
        continue;
      }

      if (
        !MARKET_CONTEXT_OPTIONS[key].includes(
          input[key]
        )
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
   * Modules only run when:
   * - Weekly market is OPEN.
   * - Worker data is fresh.
   * - Latest candle is fresh.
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

    let marketContext = {
      ...createEmptyContext(),
      session: context.market.context
    };

    if (
      context.data.freshness !== 'FRESH' ||
      context.market.status !== 'OPEN'
    ) {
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
              const normalised =
                normaliseInvalidation(item, name);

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
   * Main analysis entry point.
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

      result.market = assessMarketSession();

      return result;
    }

    const bars = validation.bars;

    const market = assessMarketSession();

    const freshness = assessFreshness(
      input.received_at,
      bars[bars.length - 1].time,
      timeframe
    );

    result.market = {
      status: market.status,
      reason: market.reason,
      timezone: market.timezone,
      local_time: market.local_time,
      active_sessions: market.active_sessions,
      session_label: market.session_label
    };

    result.data = {
      source: 'TensoFxBridge',
      status: 'VALIDATED',

      freshness: freshness.status,

      age_seconds: freshness.ageSeconds,

      candle_age_seconds:
        freshness.candleAgeSeconds,

      receipt_age_seconds:
        freshness.receiptAgeSeconds,

      candle_count: bars.length,

      first_candle_at: new Date(
        bars[0].time * 1000
      ).toISOString(),

      last_candle_at: new Date(
        bars[bars.length - 1].time * 1000
      ).toISOString(),

      received_at:
        typeof input.received_at === 'string' &&
        Number.isFinite(Date.parse(input.received_at))
          ? new Date(
              Date.parse(input.received_at)
            ).toISOString()
          : null
    };

    if (freshness.status !== 'FRESH') {
      result.warnings.push(createIssue(
        'MARKET_DATA_NOT_FRESH',
        freshness.reason
      ));
    }

    if (market.status === 'CLOSED') {
      result.warnings.push(createIssue(
        'FOREX_MARKET_CLOSED',
        'The configured weekly Forex market session is closed. Strategy modules were not executed.'
      ));
    }

    /*
     * Freeze shared market data before modules
     * receive access to it.
     */
    const immutableBars = Object.freeze(
      bars.map(bar => Object.freeze({ ...bar }))
    );

    const immutableData = Object.freeze({
      ...result.data
    });

    const immutableMarket = Object.freeze({
      ...result.market,

      active_sessions: Object.freeze([
        ...result.market.active_sessions
      ])
    });

    const context = Object.freeze({
      symbol,
      timeframe,
      bars: immutableBars,
      data: immutableData,
      market: immutableMarket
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
     * Phase 2.1 remains evidence collection only.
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

    assessMarketSession,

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
