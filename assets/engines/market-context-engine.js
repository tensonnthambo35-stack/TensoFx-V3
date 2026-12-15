
/*
 * TensoFX V4 — Market Context Engine
 * Phase 2.3: Price Action, Structure and SMC/ICT Context
 * Version: 1.1.0
 *
 * Responsibilities:
 * - Assess SMA trend and ATR-based volatility.
 * - Identify confirmed swing highs and swing lows.
 * - Classify HH/HL and LH/LL market structure.
 * - Detect close-confirmed BOS and CHoCH events.
 * - Detect basic liquidity sweeps and equal highs/lows.
 * - Calculate a recent dealing range and premium/discount context.
 * - Publish auditable notes and relevant price levels.
 *
 * Scope:
 * - Context and evidence collection only; no trade signals.
 * - FVGs, order blocks, trendlines, CRT, candlestick entries
 *   and cumulative volume are reserved for later modules.
 *
 * Safety:
 * - Never invent market data or issue BUY/SELL decisions.
 * - Swing points are confirmed only after right-side candles form.
 * - Historical context is never live trade confirmation.
 */

(() => {
  'use strict';

  if (window.TensoFxMarketContext) {
    console.warn('TensoFX Market Context Engine is already loaded.');
    return;
  }

  const VERSION = '1.1.0';
  const MODULE_NAME = 'market-context';

  const CONFIG = Object.freeze({
    fastSmaPeriod: 20,
    slowSmaPeriod: 50,
    slopeLookback: 5,
    atrPeriod: 14,
    volatilityLookback: 100,
    minimumCandles: 120,

    swingLeftBars: 2,
    swingRightBars: 2,
    dealingRangeLookback: 100,
    equalLevelAtrFraction: 0.10,
    minimumEqualLevelDistance: 0.00005,

    lowVolatilityRatio: 0.75,
    highVolatilityRatio: 1.50
  });

  function isValidNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  function roundPrice(value) {
    return Number(value.toFixed(5));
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
      result.push(sma(values.slice(0, i + 1), period));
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
    if (!Array.isArray(bars) || bars.length <= period) {
      return [];
    }

    const ranges = [];

    for (let i = 1; i < bars.length; i++) {
      ranges.push(
        calculateTrueRange(bars[i], bars[i - 1])
      );
    }

    const result = [];

    let previousAtr = sma(
      ranges.slice(0, period),
      period
    );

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
    if (!Array.isArray(values) || values.length === 0) {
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
        reason:
          `At least ${CONFIG.minimumCandles} candles are required; ${bars.length} received.`
      };
    }

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];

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
          reason: `Candle history contains invalid OHLC values at index ${i}.`
        };
      }

      if (i > 0 && bar.time <= bars[i - 1].time) {
        return {
          valid: false,
          reason: 'Candle timestamps must be strictly increasing.'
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
        notes: ['Insufficient history for SMA trend assessment.']
      };
    }

    const fastNow = fastSeries[fastSeries.length - 1];

    const fastPrevious =
      fastSeries[fastSeries.length - 1 - CONFIG.slopeLookback];

    const slowNow = slowSeries[slowSeries.length - 1];
    const close = closes[closes.length - 1];

    const rising = fastNow > fastPrevious;
    const falling = fastNow < fastPrevious;

    const bullish =
      close > fastNow &&
      fastNow > slowNow &&
      rising;

    const bearish =
      close < fastNow &&
      fastNow < slowNow &&
      falling;

    const trend = bullish
      ? 'UP'
      : bearish
        ? 'DOWN'
        : 'RANGING';

    return {
      trend,
      condition: trend === 'RANGING' ? 'RANGING' : 'TRENDING',
      notes: [
        `SMA ${CONFIG.fastSmaPeriod}: ${roundPrice(fastNow)}`,
        `SMA ${CONFIG.slowSmaPeriod}: ${roundPrice(slowNow)}`,
        `Latest close: ${roundPrice(close)}`,
        `Short-term SMA movement: ${rising ? 'RISING' : falling ? 'FALLING' : 'FLAT'}`,
        `SMA trend classification: ${trend}`
      ]
    };
  }

  function assessVolatility(bars) {
    const atrValues = calculateAtrSeries(
      bars,
      CONFIG.atrPeriod
    );

    if (atrValues.length < CONFIG.volatilityLookback) {
      return {
        volatility: 'UNASSESSED',
        atr: null,
        notes: [
          'Insufficient ATR history for relative volatility assessment.'
        ]
      };
    }

    const historical = atrValues.slice(
      -CONFIG.volatilityLookback
    );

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
        atr: null,
        notes: ['ATR calculation could not be validated.']
      };
    }

    const ratio = currentAtr / baseline;

    let volatility = 'NORMAL';

    if (ratio < CONFIG.lowVolatilityRatio) {
      volatility = 'LOW';
    }

    if (ratio > CONFIG.highVolatilityRatio) {
      volatility = 'HIGH';
    }

    return {
      volatility,
      atr: currentAtr,
      notes: [
        `ATR(${CONFIG.atrPeriod}): ${roundPrice(currentAtr)}`,
        `Historical median ATR: ${roundPrice(baseline)}`,
        `ATR relative ratio: ${ratio.toFixed(3)}`,
        `Relative volatility: ${volatility}`
      ]
    };
  }

  /*
   * A swing is only confirmed after the configured
   * number of candles has formed on its right side.
   */
  function findSwingPoints(bars) {
    const highs = [];
    const lows = [];

    const left = CONFIG.swingLeftBars;
    const right = CONFIG.swingRightBars;

    for (let i = left; i < bars.length - right; i++) {
      const candidate = bars[i];

      let isHigh = true;
      let isLow = true;

      for (let j = i - left; j <= i + right; j++) {
        if (j === i) continue;

        if (bars[j].high >= candidate.high) {
          isHigh = false;
        }

        if (bars[j].low <= candidate.low) {
          isLow = false;
        }
      }

      if (isHigh) {
        highs.push({
          index: i,
          time: candidate.time,
          price: candidate.high
        });
      }

      if (isLow) {
        lows.push({
          index: i,
          time: candidate.time,
          price: candidate.low
        });
      }
    }

    return { highs, lows };
  }

  function classifyStructure(swings) {
    const highs = swings.highs.slice(-2);
    const lows = swings.lows.slice(-2);

    if (highs.length < 2 || lows.length < 2) {
      return {
        structure: 'UNASSESSED',
        priorDirection: 'UNKNOWN',
        notes: [
          'Not enough confirmed swing highs and lows to classify structure.'
        ]
      };
    }

    const higherHigh = highs[1].price > highs[0].price;
    const lowerHigh = highs[1].price < highs[0].price;

    const higherLow = lows[1].price > lows[0].price;
    const lowerLow = lows[1].price < lows[0].price;

    let structure = 'RANGING';

    if (higherHigh && higherLow) {
      structure = 'BULLISH';
    } else if (lowerHigh && lowerLow) {
      structure = 'BEARISH';
    }

    return {
      structure,
      priorDirection: structure,
      notes: [
        `Recent swing highs: ${roundPrice(highs[0].price)} → ${roundPrice(highs[1].price)} (${higherHigh ? 'HH' : lowerHigh ? 'LH' : 'EQUAL'})`,
        `Recent swing lows: ${roundPrice(lows[0].price)} → ${roundPrice(lows[1].price)} (${higherLow ? 'HL' : lowerLow ? 'LL' : 'EQUAL'})`,
        `Swing structure: ${structure}`
      ]
    };
  }

  /*
   * BOS/CHoCH is only recognised when the latest candle
   * closes beyond the latest confirmed swing level.
   * A wick alone does not qualify as a structure break.
   */
  function detectStructureBreak(bars, swings, structure) {
    const latest = bars[bars.length - 1];
    const previous = bars[bars.length - 2];

    const latestHigh =
      swings.highs[swings.highs.length - 1];

    const latestLow =
      swings.lows[swings.lows.length - 1];

    let event = 'NONE';
    let direction = 'NEUTRAL';
    let level = null;

    let description =
      'No close-confirmed break of the latest confirmed swing level.';

    if (
      latestHigh &&
      previous.close <= latestHigh.price &&
      latest.close > latestHigh.price
    ) {
      direction = 'BULLISH';
      level = latestHigh.price;

      event =
        structure.priorDirection === 'BEARISH'
          ? 'BULLISH_CHOCH'
          : 'BULLISH_BOS';

      description =
        `${event} confirmed by candle close above swing high ${roundPrice(level)}.`;

    } else if (
      latestLow &&
      previous.close >= latestLow.price &&
      latest.close < latestLow.price
    ) {
      direction = 'BEARISH';
      level = latestLow.price;

      event =
        structure.priorDirection === 'BULLISH'
          ? 'BEARISH_CHOCH'
          : 'BEARISH_BOS';

      description =
        `${event} confirmed by candle close below swing low ${roundPrice(level)}.`;
    }

    return {
      event,
      direction,
      level,
      description
    };
  }

  function detectLiquidity(swings, bars, atr) {
    const highs = swings.highs;
    const lows = swings.lows;

    const tolerance = Math.max(
      isValidNumber(atr)
        ? atr * CONFIG.equalLevelAtrFraction
        : 0,
      CONFIG.minimumEqualLevelDistance
    );

    let equalHighs = null;
    let equalLows = null;

    if (highs.length >= 2) {
      const a = highs[highs.length - 2];
      const b = highs[highs.length - 1];

      if (Math.abs(a.price - b.price) <= tolerance) {
        equalHighs = (a.price + b.price) / 2;
      }
    }

    if (lows.length >= 2) {
      const a = lows[lows.length - 2];
      const b = lows[lows.length - 1];

      if (Math.abs(a.price - b.price) <= tolerance) {
        equalLows = (a.price + b.price) / 2;
      }
    }

    const current = bars[bars.length - 1];
    const previous = bars[bars.length - 2];

    const referenceHigh = highs[highs.length - 1];
    const referenceLow = lows[lows.length - 1];

    let sweep = 'NONE';
    let sweepPrice = null;

    if (
      referenceHigh &&
      current.high > referenceHigh.price &&
      current.close < referenceHigh.price &&
      previous.close <= referenceHigh.price
    ) {
      sweep = 'BUY_SIDE_LIQUIDITY_SWEPT';
      sweepPrice = referenceHigh.price;

    } else if (
      referenceLow &&
      current.low < referenceLow.price &&
      current.close > referenceLow.price &&
      previous.close >= referenceLow.price
    ) {
      sweep = 'SELL_SIDE_LIQUIDITY_SWEPT';
      sweepPrice = referenceLow.price;
    }

    return {
      equalHighs,
      equalLows,
      sweep,
      sweepPrice,
      tolerance
    };
  }

  function calculateDealingRange(bars, swings) {
    const cutoff = Math.max(
      0,
      bars.length - CONFIG.dealingRangeLookback
    );

    const recentHighs = swings.highs.filter(
      point => point.index >= cutoff
    );

    const recentLows = swings.lows.filter(
      point => point.index >= cutoff
    );

    if (!recentHighs.length || !recentLows.length) {
      return {
        status: 'UNASSESSED',
        high: null,
        low: null,
        equilibrium: null,
        position: 'UNASSESSED'
      };
    }

    const highPoint = recentHighs.reduce(
      (best, point) =>
        point.price > best.price ? point : best
    );

    const lowPoint = recentLows.reduce(
      (best, point) =>
        point.price < best.price ? point : best
    );

    if (highPoint.price <= lowPoint.price) {
      return {
        status: 'UNASSESSED',
        high: null,
        low: null,
        equilibrium: null,
        position: 'UNASSESSED'
      };
    }

    const equilibrium =
      (highPoint.price + lowPoint.price) / 2;

    const close = bars[bars.length - 1].close;

    let position = 'EQUILIBRIUM';

    if (close > equilibrium) {
      position = 'PREMIUM';
    }

    if (close < equilibrium) {
      position = 'DISCOUNT';
    }

    return {
      status: 'ASSESSED',
      high: highPoint.price,
      low: lowPoint.price,
      equilibrium,
      position
    };
  }

  function makeLevel(type, price, label) {
    if (!isValidNumber(price) || price <= 0) {
      return null;
    }

    return {
      type,
      price: roundPrice(price),
      label
    };
  }

  function analyse(context) {
    const bars = context && context.bars;
    const validation = validateBars(bars);

    if (!validation.valid) {
      return {
        market_context: {
          trend: 'UNASSESSED',
          structure: 'UNASSESSED',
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

    const swings = findSwingPoints(bars);

    const structureResult = classifyStructure(swings);

    const breakResult = detectStructureBreak(
      bars,
      swings,
      structureResult
    );

    const liquidity = detectLiquidity(
      swings,
      bars,
      volatilityResult.atr
    );

    const dealingRange = calculateDealingRange(
      bars,
      swings
    );

    const freshness =
      context.data?.freshness || 'UNKNOWN';

    const marketStatus =
      context.market?.status || 'UNKNOWN';

    const historicalContext =
      freshness !== 'FRESH' ||
      marketStatus !== 'OPEN';

    const notes = [
      ...trendResult.notes,
      ...volatilityResult.notes,
      ...structureResult.notes,

      `Confirmed swing points in analysis window: ${swings.highs.length} highs, ${swings.lows.length} lows.`,

      breakResult.description,

      liquidity.equalHighs !== null
        ? `Equal highs detected near ${roundPrice(liquidity.equalHighs)}; potential buy-side liquidity reference.`
        : 'No recent equal-high pair detected within the configured tolerance.',

      liquidity.equalLows !== null
        ? `Equal lows detected near ${roundPrice(liquidity.equalLows)}; potential sell-side liquidity reference.`
        : 'No recent equal-low pair detected within the configured tolerance.',

      liquidity.sweep !== 'NONE'
        ? `${liquidity.sweep} at ${roundPrice(liquidity.sweepPrice)}; wick breached the level and candle closed back through it.`
        : 'No latest-candle liquidity sweep confirmed.',

      dealingRange.status === 'ASSESSED'
        ? `Recent dealing range: low ${roundPrice(dealingRange.low)}, high ${roundPrice(dealingRange.high)}, equilibrium ${roundPrice(dealingRange.equilibrium)}; price is in ${dealingRange.position}.`
        : 'Premium/discount context is unassessed because a valid recent swing range was not available.',

      `Data freshness: ${freshness}`,
      `Weekly market status: ${marketStatus}`,

      historicalContext
        ? 'Historical context only. Not live trade confirmation.'
        : 'Context calculated from currently validated market data.',

      'This module does not generate a BUY/SELL signal. Final decision remains WAIT until setup validation is implemented.'
    ];

    const levels = [];

    const lastHigh =
      swings.highs[swings.highs.length - 1];

    const lastLow =
      swings.lows[swings.lows.length - 1];

    if (lastHigh) {
      levels.push(
        makeLevel(
          'SWING_HIGH',
          lastHigh.price,
          'Latest confirmed swing high'
        )
      );
    }

    if (lastLow) {
      levels.push(
        makeLevel(
          'SWING_LOW',
          lastLow.price,
          'Latest confirmed swing low'
        )
      );
    }

    if (liquidity.equalHighs !== null) {
      levels.push(
        makeLevel(
          'RESISTANCE',
          liquidity.equalHighs,
          'Potential equal-high liquidity'
        )
      );
    }

    if (liquidity.equalLows !== null) {
      levels.push(
        makeLevel(
          'SUPPORT',
          liquidity.equalLows,
          'Potential equal-low liquidity'
        )
      );
    }

    if (dealingRange.status === 'ASSESSED') {
      levels.push(
        makeLevel(
          'EQUILIBRIUM',
          dealingRange.equilibrium,
          'Recent dealing-range equilibrium'
        )
      );
    }

    const validLevels = levels.filter(Boolean);

    if (breakResult.event !== 'NONE') {
      notes.push(
        `Latest structure event: ${breakResult.event}.`
      );
    }

    return {
      market_context: {
        trend: trendResult.trend,
        structure: structureResult.structure,
        volatility: volatilityResult.volatility
      },

      levels: validLevels,
      notes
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

    findSwingPoints,
    classifyStructure,
    detectStructureBreak,
    detectLiquidity,
    calculateDealingRange,

    validateBars,
    register
  });

  const registration = register();

  console.info(
    `TensoFX Market Context Engine v${VERSION} initialised.`,
    registration
  );

})();
