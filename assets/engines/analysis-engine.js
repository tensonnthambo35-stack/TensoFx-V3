/*
 * TensoFX V4 — Deterministic Analysis Engine
 * Phase 2.3: Setup and Annotation Integration
 * Version: 1.3.1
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

  const VERSION = '1.3.1';
  const SCHEMA_VERSION = '1.3';

  const CONFIG = Object.freeze({
    symbols: Object.freeze(['EURUSD']),
    timeframes: Object.freeze(['M5', 'M15', 'H1', 'H4', 'D1']),
    timezone: 'Africa/Blantyre',
    timezoneLabel: 'CAT',
    utcOffset: '+02:00',
    maxCandles: 2000,
    receiptFreshnessLimitSeconds: 180,
    liveTickFreshnessLimitSeconds: 300,
    connectionObservationFreshnessLimitSeconds: 30,

    candleFreshnessLimits: Object.freeze({
      M5: 540,
      M15: 1440,
      H1: 5490,
      H4: 21690,
      D1: 129690
    }),

    sessions: Object.freeze({
      SYDNEY: Object.freeze({ open: 0, close: 540 }),
      TOKYO: Object.freeze({ open: 120, close: 660 }),
      LONDON: Object.freeze({ open: 600, close: 1140 }),
      NEW_YORK: Object.freeze({ open: 900, close: 1440 })
    }),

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

  const SETUP_STATUSES = [
    'UNAVAILABLE',
    'FORMING',
    'QUALIFIED',
    'INVALIDATED',
    'EXPIRED'
  ];

  const ENTRY_STATUSES = [
    'NOT_READY',
    'WATCHING',
    'READY',
    'CONFIRMED',
    'INVALIDATED'
  ];

  const ANNOTATION_GEOMETRIES = [
    'LINE',
    'ZONE',
    'MARKER',
    'RANGE',
    'TRENDLINE'
  ];

  const ANNOTATION_STATUSES = [
    'DETECTED',
    'CANDIDATE',
    'QUALIFIED',
    'PARTIALLY_MITIGATED',
    'MIDPOINT_REACHED',
    'FULLY_MITIGATED',
    'INVALIDATED',
    'EXPIRED'
  ];

  const ANNOTATION_IMPORTANCE = [
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
  ];

  const SETUP_RELEVANCE = [
    'NONE',
    'SUPPORTING',
    'PRIMARY',
    'INVALIDATION'
  ];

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
    trend: ['UP', 'DOWN', 'RANGING', 'UNASSESSED'],
    structure: ['BULLISH', 'BEARISH', 'RANGING', 'UNASSESSED'],
    volatility: ['LOW', 'NORMAL', 'HIGH', 'UNASSESSED'],
    session: ['ASIA', 'LONDON', 'NEW_YORK', 'OVERLAP', 'OFF_SESSION', 'UNASSESSED']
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
            'Candle count must be between 1 and 2000.',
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
      reason = 'Both Worker receipt time and candle data are stale.';
    } else if (!receiptIsFresh) {
      status = 'STALE';
      reason = 'Worker has not reported a recent data update.';
    } else if (!candleIsFresh) {
      status = 'STALE';
      reason = 'Latest candle is older than the allowed timeframe threshold.';
    }

    return {
      status,
      reason,
      ageSeconds: Math.floor(safeCandleAge),
      candleAgeSeconds: Math.floor(safeCandleAge),
      receiptAgeSeconds: Math.floor(safeReceiptAge),
      maxCandleAgeSeconds: candleLimit,
      maxReceiptAgeSeconds: CONFIG.receiptFreshnessLimitSeconds,
      market
    };
  }

  function assessConnectionFreshness(
    input,
    market,
    now = Date.now()
  ) {
    const result = {
      status: 'UNKNOWN',
      state: 'unknown',
      reason: 'MT5 connection state has not been verified.',
      last_tick_time: null,
      tick_age_seconds: null,
      received_at: null,
      received_age_seconds: null,
      observed_at: null,
      observation_age_seconds: null,
      live_eligible: false
    };

    if (market.status === 'CLOSED') {
      return {
        ...result,
        status: 'MARKET_CLOSED',
        state: 'market_closed',
        reason: 'The weekly Forex market is closed.'
      };
    }

    if (market.status !== 'OPEN' || !Number.isFinite(now)) {
      return {
        ...result,
        reason: 'Market status or clock could not be verified.'
      };
    }

    if (!isPlainObject(input)) {
      return result;
    }

    const state = typeof input.state === 'string'
      ? input.state
      : 'unknown';

    const marketStatus = input.marketStatus;

    const lastTickTime = input.lastTickTime;
    const receivedAt = input.receivedAt;
    const observedAt = input.observedAt;

    const tickTimestamp = isPositiveNumber(lastTickTime)
      ? lastTickTime * 1000
      : NaN;

    const receivedTimestamp = typeof receivedAt === 'string'
      ? Date.parse(receivedAt)
      : NaN;

    const observedTimestamp = typeof observedAt === 'string'
      ? Date.parse(observedAt)
      : NaN;

    const tickAgeSeconds = Number.isFinite(tickTimestamp)
      ? (now - tickTimestamp) / 1000
      : null;

    const receivedAgeSeconds = Number.isFinite(receivedTimestamp)
      ? (now - receivedTimestamp) / 1000
      : null;

    const observationAgeSeconds = Number.isFinite(observedTimestamp)
      ? (now - observedTimestamp) / 1000
      : null;

    const details = {
      state,
      last_tick_time: isPositiveNumber(lastTickTime)
        ? lastTickTime
        : null,
      tick_age_seconds: tickAgeSeconds,
      received_at:
        Number.isFinite(receivedTimestamp)
          ? new Date(receivedTimestamp).toISOString()
          : null,
      received_age_seconds: receivedAgeSeconds,
      observed_at:
        Number.isFinite(observedTimestamp)
          ? new Date(observedTimestamp).toISOString()
          : null,
      observation_age_seconds: observationAgeSeconds,
      live_eligible: false
    };

    if (state === 'disconnected') {
      return {
        ...result,
        ...details,
        status: 'DISCONNECTED',
        reason: 'The MT5 market-data bridge is disconnected.'
      };
    }

    if (state === 'stale') {
      return {
        ...result,
        ...details,
        status: 'STALE',
        reason: 'The MT5 bridge is communicating, but its market ticks are stale.'
      };
    }

    if (
      state !== 'live' ||
      marketStatus !== 'OPEN' ||
      input.liveEligible !== true
    ) {
      return {
        ...result,
        ...details,
        reason: 'The MT5 connection has not confirmed live eligibility.'
      };
    }

    if (
      !Number.isFinite(tickAgeSeconds) ||
      !Number.isFinite(receivedAgeSeconds) ||
      !Number.isFinite(observationAgeSeconds)
    ) {
      return {
        ...result,
        ...details,
        reason: 'Required MT5 tick, heartbeat or observation timestamps are missing or invalid.'
      };
    }

    if (
      tickAgeSeconds < -60 ||
      receivedAgeSeconds < -60 ||
      observationAgeSeconds < -60
    ) {
      return {
        ...result,
        ...details,
        reason: 'An MT5 connection timestamp is unexpectedly in the future.'
      };
    }

    if (
      observationAgeSeconds >
      CONFIG.connectionObservationFreshnessLimitSeconds
    ) {
      return {
        ...result,
        ...details,
        reason: 'The latest MT5 connection-state observation is too old.'
      };
    }

    if (
      receivedAgeSeconds >
      CONFIG.receiptFreshnessLimitSeconds
    ) {
      return {
        ...result,
        ...details,
        status: 'DISCONNECTED',
        reason: 'The MT5 bridge heartbeat is too old.'
      };
    }

    if (
      tickAgeSeconds >
      CONFIG.liveTickFreshnessLimitSeconds
    ) {
      return {
        ...result,
        ...details,
        status: 'STALE',
        reason: 'The latest MT5 market tick is older than the live freshness limit.'
      };
    }

    return {
      ...result,
      ...details,
      status: 'LIVE',
      reason: 'MT5 heartbeat, market tick and connection observation are fresh.',
      live_eligible: true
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
      connection: {
        status: 'UNKNOWN',
        state: 'unknown',
        reason: 'MT5 connection state has not been verified.',
        live_eligible: false
      },
      live_eligibility: {
        allowed: false,
        reason: 'Live eligibility has not been verified.'
      },
      bias: 'NEUTRAL',
      decision: 'WAIT',
      evidence_quality: 'INSUFFICIENT',

      evidence: [],
      levels: [],
      invalidation: [],
      setups: [],
      annotations: [],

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
    const description = cleanText(item.description, 500);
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

    const description = cleanText(item.description, 500);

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

  function normaliseStringList(value, maxItems = 30, maxLength = 160) {
    if (value === undefined) return [];
    if (!Array.isArray(value)) return null;

    const output = [];

    for (const item of value.slice(0, maxItems)) {
      const text = cleanText(item, maxLength);

      if (!text) return null;

      output.push(text);
    }

    return output;
  }

  function normaliseSetup(item, moduleName, context) {
    if (!isPlainObject(item)) return null;

    const setupId = cleanText(item.setup_id, 120);
    const timeframe = item.timeframe || context.timeframe;

    if (
      !setupId ||
      !DIRECTIONS.includes(item.direction) ||
      !SETUP_STATUSES.includes(item.status) ||
      timeframe !== context.timeframe
    ) return null;

    const ci = item.conditions === undefined ? {} : item.conditions;
    const ei = item.entry === undefined ? {} : item.entry;

    if (!isPlainObject(ci) || !isPlainObject(ei)) return null;

    const conditions = {};

    for (const key of ['required', 'passed', 'failed', 'unknown']) {
      const values = normaliseStringList(ci[key], 40, 200);

      if (values === null) return null;

      conditions[key] = values;
    }

    const entryStatus = ei.status === undefined
      ? 'NOT_READY'
      : ei.status;

    if (!ENTRY_STATUSES.includes(entryStatus)) return null;

    const entry = {
      status: entryStatus,
      trigger: null,
      zone: null
    };

    if (ei.trigger !== undefined && ei.trigger !== null) {
      entry.trigger = cleanText(ei.trigger, 300);

      if (!entry.trigger) return null;
    }

    if (ei.zone !== undefined && ei.zone !== null) {
      if (!isPlainObject(ei.zone)) return null;

      const upper = ei.zone.upper_price;
      const lower = ei.zone.lower_price;

      if (
        !isPositiveNumber(upper) ||
        !isPositiveNumber(lower) ||
        upper < lower
      ) return null;

      entry.zone = {
        upper_price: upper,
        lower_price: lower
      };
    }

    const invalidation = normaliseStringList(item.invalidation, 30, 300);
    const evidenceIds = normaliseStringList(item.evidence_ids, 50, 120);
    const supportingConcepts = normaliseStringList(item.supporting_concepts, 30, 120);

    if (
      invalidation === null ||
      evidenceIds === null ||
      supportingConcepts === null
    ) return null;

    return {
      setup_id: setupId,
      strategy_id: moduleName,
      symbol: context.symbol,
      direction: item.direction,
      status: item.status,
      timeframe,
      conditions,
      entry,
      invalidation,
      evidence_ids: evidenceIds,
      supporting_concepts: supportingConcepts
    };
  }
   function normaliseMetadataValue(value, depth = 0) {
    if (depth > 5) return null;

    if (
      value === null ||
      typeof value === 'boolean'
    ) {
      return value;
    }

    if (typeof value === 'string') {
      return value.length <= 500
        ? value
        : value.slice(0, 500);
    }

    if (typeof value === 'number') {
      return Number.isFinite(value)
        ? value
        : null;
    }
     if (Array.isArray(value)) {
      return value
        .slice(0, 30)
        .map(item => normaliseMetadataValue(item, depth + 1));
    }

    if (!isPlainObject(value)) {
      return null;
    }

    const output = {};

    for (const [key, item] of Object.entries(value).slice(0, 30)) {
      if (
        key === '__proto__' ||
        key === 'prototype' ||
        key === 'constructor'
      ) {
        continue;
      }

      if (!/^[a-zA-Z0-9_-]{1,80}$/.test(key)) {
        continue;
      }

      output[key] = normaliseMetadataValue(
        item,
        depth + 1
      );
    }

    return output;
  }

  function normaliseAnnotation(item, moduleName, context) {
    if (!isPlainObject(item)) return null;

    const annotationId = cleanText(item.annotation_id, 160);
    const conceptId = cleanText(item.concept_id, 80);
    const label = cleanText(item.label, 160);

    const geometry = typeof item.geometry === 'string'
      ? item.geometry.toUpperCase()
      : '';

    if (
      !annotationId ||
      !conceptId ||
      !label ||
      item.symbol !== context.symbol ||
      item.timeframe !== context.timeframe ||
      !ANNOTATION_GEOMETRIES.includes(geometry) ||
      !DIRECTIONS.includes(item.direction) ||
      !ANNOTATION_STATUSES.includes(item.status) ||
      !isPlainObject(item.coordinates)
    ) return null;

    const c = item.coordinates;
    const coords = {};

    const candleTimes = new Set(
      context.bars.map(bar => bar.time)
    );

    const validTime = value =>
      Number.isInteger(value) && candleTimes.has(value);

    const validEnd = () =>
      c.end_time === undefined ||
      c.end_time === null ||
      (
        validTime(c.end_time) &&
        c.end_time >= c.start_time
      );

    if (geometry === 'LINE') {
      if (
        !validTime(c.start_time) ||
        !validEnd() ||
        !isPositiveNumber(c.price)
      ) return null;

      Object.assign(coords, {
        start_time: c.start_time,
        end_time: c.end_time ?? null,
        price: c.price
      });

    } else if (geometry === 'ZONE' || geometry === 'RANGE') {
      if (
        !validTime(c.start_time) ||
        !validEnd() ||
        !isPositiveNumber(c.upper_price) ||
        !isPositiveNumber(c.lower_price) ||
        c.upper_price < c.lower_price
      ) return null;

      Object.assign(coords, {
        start_time: c.start_time,
        end_time: c.end_time ?? null,
        upper_price: c.upper_price,
        lower_price: c.lower_price
      });

    } else if (geometry === 'MARKER') {
      if (
        !validTime(c.time) ||
        !isPositiveNumber(c.price)
      ) return null;

      Object.assign(coords, {
        time: c.time,
        price: c.price
      });

    } else if (geometry === 'TRENDLINE') {
      if (
        !validTime(c.start_time) ||
        !validTime(c.end_time) ||
        c.end_time <= c.start_time ||
        !isPositiveNumber(c.start_price) ||
        !isPositiveNumber(c.end_price)
      ) return null;

      Object.assign(coords, {
        start_time: c.start_time,
        end_time: c.end_time,
        start_price: c.start_price,
        end_price: c.end_price
      });
    }

    const strategyIds = normaliseStringList(item.strategy_ids, 20, 80);
    const evidenceIds = normaliseStringList(item.evidence_ids, 50, 120);
    const setupIds = normaliseStringList(item.setup_ids, 30, 120);

    if (
      strategyIds === null ||
      evidenceIds === null ||
      setupIds === null
    ) return null;

    if (!strategyIds.includes(moduleName)) {
      strategyIds.push(moduleName);
    }

    const explanation = item.explanation === undefined
      ? {}
      : item.explanation;

    if (!isPlainObject(explanation)) return null;

    const summary = cleanText(explanation.summary, 500);

    const detectionReason = normaliseStringList(
      explanation.detection_reason,
      30,
      300
    );

    const qualificationReason = normaliseStringList(
      explanation.qualification_reason,
      30,
      300
    );

    if (
      !summary ||
      detectionReason === null ||
      qualificationReason === null
    ) return null;

    let invalidationReason = null;

    if (
      explanation.invalidation_reason !== undefined &&
      explanation.invalidation_reason !== null
    ) {
      invalidationReason = cleanText(
        explanation.invalidation_reason,
        300
      );

      if (!invalidationReason) return null;
    }

    const result = {
      annotation_id: annotationId,
      concept_id: conceptId,
      label,
      symbol: context.symbol,
      timeframe: context.timeframe,
      geometry,
      direction: item.direction,
      status: item.status,
      coordinates: coords,
      strategy_ids: strategyIds,
      setup_ids: setupIds,
      evidence_ids: evidenceIds,

      explanation: {
        summary,
        detection_reason: detectionReason,
        qualification_reason: qualificationReason,
        invalidation_reason: invalidationReason
      },

      created_at: null,
      updated_at: null
    };

    if (ANNOTATION_IMPORTANCE.includes(item.importance)) {
      result.importance = item.importance;
    }

    if (ANNOTATION_STATUSES.includes(item.lifecycle)) {
      result.lifecycle = item.lifecycle;
    }

    if (SETUP_RELEVANCE.includes(item.setup_relevance)) {
      result.setup_relevance = item.setup_relevance;
    }

    if (isPlainObject(item.display)) {
      result.display = normaliseMetadataValue(item.display);
    }

    if (isPlainObject(item.market_data)) {
      result.market_data = normaliseMetadataValue(item.market_data);
    }

    for (const key of ['created_at', 'updated_at']) {
      if (item[key] !== undefined && item[key] !== null) {
        if (
          typeof item[key] !== 'string' ||
          !Number.isFinite(Date.parse(item[key]))
        ) return null;

        result[key] = new Date(
          Date.parse(item[key])
        ).toISOString();
      }
    }

    return result;
  }

  function mergeAnnotations(items) {
    const merged = new Map();

    const importanceRank = {
      LOW: 1,
      MEDIUM: 2,
      HIGH: 3,
      CRITICAL: 4
    };

    const terminalLifecycles = [
      'INVALIDATED',
      'EXPIRED',
      'FULLY_MITIGATED'
    ];

    for (const item of items) {
      const current = merged.get(item.annotation_id);

      if (!current) {
        merged.set(item.annotation_id, {
          ...item,
          strategy_ids: [...item.strategy_ids],
          setup_ids: [...(item.setup_ids || [])],
          evidence_ids: [...item.evidence_ids],
          display: item.display
            ? { ...item.display }
            : undefined,
          market_data: item.market_data
            ? { ...item.market_data }
            : undefined
        });

        continue;
      }

      current.strategy_ids = [
        ...new Set([
          ...current.strategy_ids,
          ...item.strategy_ids
        ])
      ];

      current.setup_ids = [
        ...new Set([
          ...(current.setup_ids || []),
          ...(item.setup_ids || [])
        ])
      ];

      current.evidence_ids = [
        ...new Set([
          ...current.evidence_ids,
          ...item.evidence_ids
        ])
      ];

      if (
        importanceRank[item.importance] >
        importanceRank[current.importance]
      ) {
        current.importance = item.importance;
       }

      if (
        terminalLifecycles.includes(item.lifecycle) ||
        !current.lifecycle
      ) {
        if (item.lifecycle) {
          current.lifecycle = item.lifecycle;
        }
      }

      if (
        item.setup_relevance &&
        (
          !current.setup_relevance ||
          current.setup_relevance === 'NONE' ||
          item.setup_relevance === 'INVALIDATION' ||
          item.setup_relevance === 'PRIMARY'
        )
      ) {
        current.setup_relevance = item.setup_relevance;
      }

      if (item.display) {
        current.display = {
          ...(current.display || {}),
          ...item.display
        };
      }

      if (item.market_data) {
        current.market_data = {
          ...(current.market_data || {}),
          ...item.market_data
        };
      }

      if (
        item.explanation &&
        item.explanation.qualification_reason
      ) {
        current.explanation.qualification_reason = [
          ...new Set([
            ...(current.explanation.qualification_reason || []),
            ...item.explanation.qualification_reason
          ])
        ];
      }
    }

    return [...merged.values()];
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
   * The Market Context Engine may analyse validated
   * historical candles when data is stale or the
   * weekly market is closed. This is context only.
   *
   * All other strategy modules require:
   * - Weekly market is OPEN.
   * - Worker data is fresh.
   * - Latest candle is fresh.
   *
   * Historical context must never create trading
   * evidence, levels, invalidation or directional bias.
   */
  function runModules(context, registeredNames) {
    const results = [];
    const executed = [];
    const skipped = [];
    const failed = [];

    const evidence = [];
    const levels = [];
    const invalidation = [];
    const setups = [];
    const annotations = [];

    const warnings = [];

    let marketContext = {
      ...createEmptyContext(),
      session: context.market.context
    };

    const liveAnalysisAllowed =
      context.data.freshness === 'FRESH' &&
      context.market.status === 'OPEN' &&
      context.live_eligibility?.allowed === true;

    for (const [name, analyser] of modules.entries()) {
      const isMarketContextModule =
        name === 'market-context';

      if (!liveAnalysisAllowed && !isMarketContextModule) {
        skipped.push(name);
        continue;
      }

      try {
        const output = analyser(context);

        if (!isPlainObject(output)) {
          throw new Error(
            'Module returned an invalid result object.'
          );
        }

        const contextOnly =
          !liveAnalysisAllowed && isMarketContextModule;

        const moduleEvidence = [];
        const moduleLevels = [];
        const moduleInvalidation = [];
        const moduleSetups = [];
        const moduleAnnotations = [];
        const moduleWarnings = [];

        if (!contextOnly && output.evidence !== undefined) {
          if (!Array.isArray(output.evidence)) {
            moduleWarnings.push('Evidence must be an array.');
          } else {
            for (const item of output.evidence) {
              const normalised = normaliseEvidence(item, name);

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

        if (!contextOnly && output.levels !== undefined) {
          if (!Array.isArray(output.levels)) {
            moduleWarnings.push('Levels must be an array.');
          } else {
            for (const item of output.levels) {
              const normalised = normaliseLevel(item, name);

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

        if (!contextOnly && output.invalidation !== undefined) {
          if (!Array.isArray(output.invalidation)) {
            moduleWarnings.push('Invalidation must be an array.');
          } else {
            for (const item of output.invalidation) {
              const normalised = normaliseInvalidation(item, name);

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

        if (!contextOnly && output.setups !== undefined) {
          if (!Array.isArray(output.setups)) {
            moduleWarnings.push('Setups must be an array.');
          } else {
            for (const item of output.setups) {
              const normalised = normaliseSetup(item, name, context);

              if (normalised) {
                moduleSetups.push(normalised);
              } else {
                moduleWarnings.push(
                  'An invalid setup record was ignored.'
                );
              }
            }
          }
        }

        if (!contextOnly && output.annotations !== undefined) {
          if (!Array.isArray(output.annotations)) {
            moduleWarnings.push('Annotations must be an array.');
          } else {
            for (const item of output.annotations) {
              const normalised = normaliseAnnotation(item, name, context);

              if (normalised) {
                moduleAnnotations.push(normalised);
              } else {
                moduleWarnings.push(
                  'An invalid annotation was ignored.'
                );
              }
            }
          }
        }

        const bias = contextOnly
          ? 'NEUTRAL'
          : DIRECTIONS.includes(output.bias)
            ? output.bias
            : 'NEUTRAL';

        if (
          !contextOnly &&
          output.bias !== undefined &&
          !DIRECTIONS.includes(output.bias)
        ) {
          moduleWarnings.push(
            'Invalid module bias was replaced with NEUTRAL.'
          );
        }

        if (isMarketContextModule || liveAnalysisAllowed) {
          marketContext = normaliseMarketContext(
            output.market_context,
            marketContext,
            name,
            warnings
          );
        }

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
        setups.push(...moduleSetups);
        annotations.push(...moduleAnnotations);

        results.push({
          name,
          status: 'ANALYZED',

          analysis_mode: contextOnly
            ? 'HISTORICAL_CONTEXT_ONLY'
            : 'LIVE_ELIGIBLE',

          bias,
          evidence: moduleEvidence,
          levels: moduleLevels,
          invalidation: moduleInvalidation,
          setups: moduleSetups,
          annotations: moduleAnnotations,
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
      setups,
      annotations: mergeAnnotations(annotations),
      marketContext,
      warnings
    };
  }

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

    const connection = assessConnectionFreshness(
      input.connection_state,
      market
    );

    const liveEligibility = {
      allowed:
        freshness.status === 'FRESH' &&
        market.status === 'OPEN' &&
        connection.live_eligible === true,
      reason: null
    };

    if (freshness.status !== 'FRESH') {
      liveEligibility.reason = freshness.reason;
    } else if (market.status !== 'OPEN') {
      liveEligibility.reason = 'The weekly Forex market is not open.';
    } else if (!connection.live_eligible) {
      liveEligibility.reason = connection.reason;
    } else {
      liveEligibility.reason = 'Candle data and MT5 connection are fresh.';
    }

    result.connection = connection;
    result.live_eligibility = liveEligibility;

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
      candle_age_seconds: freshness.candleAgeSeconds,
      receipt_age_seconds: freshness.receiptAgeSeconds,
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

    if (!liveEligibility.allowed) {
      result.warnings.push(createIssue(
        'LIVE_ANALYSIS_NOT_ELIGIBLE',
        liveEligibility.reason
      ));
    }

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

    const immutableConnection = Object.freeze({
      ...connection
    });

    const immutableLiveEligibility = Object.freeze({
      ...liveEligibility
    });

    const context = Object.freeze({
      symbol,
      timeframe,
      bars: immutableBars,
      data: immutableData,
      market: immutableMarket,
      connection: immutableConnection,
      live_eligibility: immutableLiveEligibility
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
    result.setups = moduleRun.setups;
    result.annotations = moduleRun.annotations;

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

  window.TensoFxAnalysis = Object.freeze({
    version: VERSION,
    schemaVersion: SCHEMA_VERSION,
    config: CONFIG,

    validateCandles,
    assessFreshness,
    assessConnectionFreshness,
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
