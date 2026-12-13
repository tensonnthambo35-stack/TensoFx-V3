/*
 * TensoFX V4 — Market Context Engine
 * Phase 2: Technical Analysis and Strategy Modules
 * Version: 1.0.0
 *
 * Responsibilities:
 * - Assess directional trend using SMA 20 and SMA 50.
 * - Assess trend persistence using SMA movement.
 * - Classify relative volatility using ATR(14).
 * - Report data sufficiency and historical context.
 * - Supply structured market-context findings.
 *
 * Safety:
 * - No BUY or SELL signals.
 * - No fabricated market evidence.
 * - Insufficient candles produce UNASSESSED results.
 * - Historical context is not live trade confirmation.
 */

(() => {
  'use strict';

  if (window.TensoFxMarketContext) {
    console.warn('TensoFX Market Context Engine is already loaded.');
    return;
  }

  const VERSION = '1.0.0';
  const MODULE_NAME = 'market-context';

  const CONFIG = Object.freeze({
    fastSmaPeriod: 20,
    slowSmaPeriod: 50,
    slopeLookback: 5,
    atrPeriod: 14,
    volatilityLookback: 100,
    minimumCandles: 120,
    lowVolatilityRatio: 0.75,
    highVolatilityRatio: 1.50
  });

  function isValidNumber(value) {
    return typeof value === 'number' &&
      Number.isFinite(value);
  }

  function sma(values, period) {
    if (!Array.isArray(values) || values.length < period) {
      return null;
    }

    const selected = values.slice(-period);

    if (!selected.every(isValidNumber)) {
      return null;
    }

    return selected.reduce((sum, value) => sum + value, 0) / period;
  }

  function calculateSmaSeries(values, period) {
    const result = [];

    for (let i = period - 1; i < values.length; i++) {
      result.push(
        sma(values.slice(0, i + 1), period)
      );
    }

    return result;
  }

  function calculateTrueRange(current, previous) {
    return Math.max(
      current.high - current.low,
      Math.abs(current.high - previous.close),
      Math.abs(current.low - previous.close)
    );
  }

  function calculateAtrSeries(bars, period) {
    if (bars.length <= period) {
      return [];
    }

    const ranges = [];

    for (let i = 1; i < bars.length; i++) {
      ranges.push(
        calculateTrueRange(bars[i], bars[i - 1])
      );
    }

    const result = [];

    let previousAtr = sma(ranges.slice(0, period), period);

    if (previousAtr === null) {
      return [];
    }

    result.push(previousAtr);

    for (let i = period; i < ranges.length; i++) {
      previousAtr =
        ((previousAtr * (period - 1)) + ranges[i]) / period;

      result.push(previousAtr);
    }

    return result;
  }

  function percentile(values, fraction) {
    if (!values.length) {
      return null;
    }

    const sorted = [...values].sort((a, b) => a - b);

    const index = Math.min(
      sorted.length - 1,
      Math.max(0, Math.ceil(fraction * sorted.length) - 1)
    );

    return sorted[index];
  }

  function validateBars(bars) {
    if (!Array.isArray(bars)) {
      return {
        valid: false,
        reason: 'Candle history is not an array.'
      };
    }

    if (bars.length < CONFIG.minimumCandles) {
      return {
        valid: false,
        reason: `At least ${CONFIG.minimumCandles} candles are required; ${bars.length} received.`
      };
    }

    for (const bar of bars) {
      if (
        !bar ||
        !isValidNumber(bar.time) ||
        !isValidNumber(bar.open) ||
        !isValidNumber(bar.high) ||
        !isValidNumber(bar.low) ||
        !isValidNumber(bar.close) ||
        bar.open <= 0 ||
        bar.high <= 0 ||
        bar.low <= 0 ||
        bar.close <= 0 ||
        bar.high < Math.max(bar.open, bar.close) ||
        bar.low > Math.min(bar.open, bar.close) ||
        bar.high < bar.low
      ) {
        return {
          valid: false,
          reason: 'Candle history contains invalid OHLC values.'
        };
      }
    }

    return {
      valid: true,
      reason: 'Candle history passed validation.'
    };
  }

  function assessTrend(bars) {
    const closes = bars.map(bar => bar.close);

    const fastSeries = calculateSmaSeries(
      closes,
      CONFIG.fastSmaPeriod
    );

    const slowSeries = calculateSmaSeries(
      closes,
      CONFIG.slowSmaPeriod
    );

    if (
      fastSeries.length <= CONFIG.slopeLookback ||
      slowSeries.length <= CONFIG.slopeLookback
    ) {
      return {
        trend: 'UNASSESSED',
        condition: 'UNASSESSED',
        notes: ['Insufficient history for trend assessment.']
      };
    }

    const fastNow = fastSeries[fastSeries.length - 1];

    const fastPrevious =
      fastSeries[fastSeries.length - 1 - CONFIG.slopeLookback];

    const slowNow = slowSeries[slowSeries.length - 1];

    const close = closes[closes.length - 1];

    const rising = fastNow > fastPrevious;
    const falling = fastNow < fastPrevious;

    const bullishAlignment =
      close > fastNow &&
      fastNow > slowNow &&
      rising;

    const bearishAlignment =
      close < fastNow &&
      fastNow < slowNow &&
      falling;

    let trend = 'RANGING';
    let condition = 'RANGING';

    if (bullishAlignment) {
      trend = 'UP';
      condition = 'TRENDING';
    } else if (bearishAlignment) {
      trend = 'DOWN';
      condition = 'TRENDING';
    }

    return {
      trend,
      condition,
      notes: [
        `SMA ${CONFIG.fastSmaPeriod}: ${fastNow}`,
        `SMA ${CONFIG.slowSmaPeriod}: ${slowNow}`,
        `Latest close: ${close}`,
        `Short-term SMA movement: ${rising ? 'RISING' : falling ? 'FALLING' : 'FLAT'}`,
        `Trend classification: ${trend}`
      ]
    };
  }

  function assessVolatility(bars) {
    const atrValues = calculateAtrSeries(
      bars,
      CONFIG.atrPeriod
    );

    const requiredHistory = CONFIG.volatilityLookback;

    if (atrValues.length < requiredHistory) {
      return {
        volatility: 'UNASSESSED',
        notes: ['Insufficient ATR history for relative volatility assessment.']
      };
    }

    const historical = atrValues.slice(-requiredHistory);

    const currentAtr = historical[historical.length - 1];

    const baseline = percentile(
      historical.slice(0, -1),
      0.50
    );

    if (
      !isValidNumber(currentAtr) ||
      !isValidNumber(baseline) ||
      baseline <= 0
    ) {
      return {
        volatility: 'UNASSESSED',
        notes: ['ATR calculation could not be validated.']
      };
    }

    const ratio = currentAtr / baseline;

    let volatility = 'NORMAL';

    if (ratio < CONFIG.lowVolatilityRatio) {
      volatility = 'LOW';
    } else if (ratio > CONFIG.highVolatilityRatio) {
      volatility = 'HIGH';
    }

    return {
      volatility,
      notes: [
        `ATR period: ${CONFIG.atrPeriod}`,
        `Current ATR: ${currentAtr}`,
        `Historical median ATR: ${baseline}`,
        `ATR relative ratio: ${ratio.toFixed(3)}`,
        `Relative volatility: ${volatility}`
      ]
    };
  }

  function analyse(context) {
    const bars = context && context.bars;

    const validation = validateBars(bars);

    if (!validation.valid) {
      return {
        market_context: {
          trend: 'UNASSESSED',
          volatility: 'UNASSESSED'
        },
        notes: [
          'Market context was not assessed.',
          validation.reason
        ]
      };
    }

    const trendResult = assessTrend(bars);
    const volatilityResult = assessVolatility(bars);

    const freshness =
      context.data && context.data.freshness
        ? context.data.freshness
        : 'UNKNOWN';

    const marketStatus =
      context.market && context.market.status
        ? context.market.status
        : 'UNKNOWN';

    const historicalContext =
      freshness !== 'FRESH' ||
      marketStatus !== 'OPEN';

    return {
      market_context: {
        trend: trendResult.trend,
        volatility: volatilityResult.volatility
      },

      notes: [
        ...trendResult.notes,
        ...volatilityResult.notes,
        `Market condition: ${trendResult.condition}`,
        `Data freshness: ${freshness}`,
        `Weekly market status: ${marketStatus}`,
        historicalContext
          ? 'Historical context only. Not live trade confirmation.'
          : 'Context calculated from currently validated market data.'
      ]
    };
  }

  function register() {
    if (!window.TensoFxAnalysis) {
      return {
        registered: false,
        reason: 'TensoFX Analysis Engine is not available.'
      };
    }

    const existing =
      window.TensoFxAnalysis.getRegisteredModules();

    if (existing.includes(MODULE_NAME)) {
      return {
        registered: true,
        reason: 'Market context module is already registered.'
      };
    }

    try {
      window.TensoFxAnalysis.registerModule(
        MODULE_NAME,
        analyse
      );

      return {
        registered: true,
        reason: 'Market context module registered successfully.'
      };
    } catch (error) {
      return {
        registered: false,
        reason: error.message || 'Module registration failed.'
      };
    }
  }

  window.TensoFxMarketContext = Object.freeze({
    version: VERSION,
    config: CONFIG,
    analyse,
    assessTrend,
    assessVolatility,
    validateBars,
    register
  });

  const registration = register();

  console.info(
    `TensoFX Market Context Engine v${VERSION} initialised.`,
    registration
  );

})();
