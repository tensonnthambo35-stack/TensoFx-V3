
/*
 * TensoFX V4 — Smart Money Concepts Engine
 * Phase 3.1: SMC Evidence Collection
 * Version: 1.0.0
 *
 * Responsibilities:
 * - Identify confirmed swing highs and lows.
 * - Classify HH, HL, LH and LL structure.
 * - Detect close-confirmed BOS and CHoCH.
 * - Identify potential equal highs and equal lows.
 * - Detect liquidity sweeps.
 * - Identify three-candle Fair Value Gaps.
 * - Identify cautious order-block candidates.
 * - Map structural levels and invalidation conditions.
 *
 * Safety:
 * - Evidence collection only. No BUY/SELL decisions.
 * - The latest candle is excluded from pattern confirmation.
 * - Swing points require right-side confirmation candles.
 * - No future candles are used to confirm historical events.
 * - All levels are derived from supplied broker candles.
 * - Institutional orders are not directly observable.
 */

(() => {
  'use strict';

  if (window.TensoFxSMC) {
    console.warn('TensoFX SMC Engine is already loaded.');
    return;
  }

  const VERSION = '1.0.0';
  const MODULE_NAME = 'smc';

  const CONFIG = Object.freeze({
    minimumCandles: 120,

    swingLeftBars: 2,
    swingRightBars: 2,

    structureLookback: 100,
    liquidityLookback: 100,
    fvgLookback: 60,
    orderBlockLookback: 12,

    atrPeriod: 14,

    equalLevelAtrFraction: 0.10,
    minimumEqualLevelDistance: 0.00005,

    minimumDisplacementAtr: 1.20,

    maximumNotes: 20
  });

  function isNumber(value) {
    return (
      typeof value === 'number' &&
      Number.isFinite(value)
    );
  }

  function roundPrice(value) {
    return Number(value.toFixed(5));
  }

  function validateBars(bars) {
    if (!Array.isArray(bars)) {
      return {
        valid: false,
        reason: 'Candle history must be an array.'
      };
    }

    if (bars.length < CONFIG.minimumCandles) {
      return {
        valid: false,
        reason:
          `At least ${CONFIG.minimumCandles} candles are required.`
      };
    }

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];

      if (
        !bar ||
        !isNumber(bar.time) ||
        !isNumber(bar.open) ||
        !isNumber(bar.high) ||
        !isNumber(bar.low) ||
        !isNumber(bar.close) ||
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
          reason: `Invalid OHLC data at candle ${i}.`
        };
      }

      if (
        i > 0 &&
        bar.time <= bars[i - 1].time
      ) {
        return {
          valid: false,
          reason: 'Candle timestamps are not chronological.'
        };
      }
    }

    return {
      valid: true,
      reason: 'Candle history passed validation.'
    };
  }

  function calculateATR(bars, period = CONFIG.atrPeriod) {
    if (
      !Array.isArray(bars) ||
      bars.length <= period
    ) {
      return null;
    }

    const ranges = [];

    for (let i = 1; i < bars.length; i++) {
      const current = bars[i];
      const previous = bars[i - 1];

      const range = Math.max(
        current.high - current.low,
        Math.abs(current.high - previous.close),
        Math.abs(current.low - previous.close)
      );

      ranges.push(range);
    }

    const selected = ranges.slice(-period);

    if (selected.length !== period) {
      return null;
    }

    const atr = selected.reduce(
      (sum, value) => sum + value,
      0
    ) / period;

    return isNumber(atr) && atr > 0
      ? atr
      : null;
  }

  /*
   * A swing is confirmed only when the configured
   * number of candles exists on both sides.
   */
  function findSwingPoints(bars) {
    const highs = [];
    const lows = [];

    const left = CONFIG.swingLeftBars;
    const right = CONFIG.swingRightBars;

    for (
      let i = left;
      i < bars.length - right;
      i++
    ) {
      const candidate = bars[i];

      let isHigh = true;
      let isLow = true;

      for (let j = i - left; j <= i + right; j++) {
        if (j === i) {
          continue;
        }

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

    return {
      highs,
      lows
    };
  }

  function classifyStructure(swings) {
    const highs = swings.highs.slice(-2);
    const lows = swings.lows.slice(-2);

    if (
      highs.length < 2 ||
      lows.length < 2
    ) {
      return {
        structure: 'UNASSESSED',
        direction: 'NEUTRAL',
        higherHigh: null,
        higherLow: null,
        lowerHigh: null,
        lowerLow: null
      };
    }

    const previousHigh = highs[0].price;
    const latestHigh = highs[1].price;

    const previousLow = lows[0].price;
    const latestLow = lows[1].price;

    const higherHigh = latestHigh > previousHigh;
    const higherLow = latestLow > previousLow;

    const lowerHigh = latestHigh < previousHigh;
    const lowerLow = latestLow < previousLow;

    let structure = 'RANGING';
    let direction = 'NEUTRAL';

    if (higherHigh && higherLow) {
      structure = 'BULLISH';
      direction = 'BULLISH';
    } else if (lowerHigh && lowerLow) {
      structure = 'BEARISH';
      direction = 'BEARISH';
    }

    return {
      structure,
      direction,
      higherHigh,
      higherLow,
      lowerHigh,
      lowerLow,

      previousHigh,
      latestHigh,
      previousLow,
      latestLow
    };
  }

  function detectStructureBreak(bars, swings, structure) {
    if (bars.length < 3) {
      return {
        event: 'NONE',
        direction: 'NEUTRAL',
        level: null,
        reason: 'Insufficient completed candles.'
      };
    }

    const latest = bars[bars.length - 1];
    const previous = bars[bars.length - 2];

    const priorHighs = swings.highs.filter(
      swing => swing.index < bars.length - 1
    );

    const priorLows = swings.lows.filter(
      swing => swing.index < bars.length - 1
    );

    const latestHigh = priorHighs.at(-1);
    const latestLow = priorLows.at(-1);

    if (!latestHigh || !latestLow) {
      return {
        event: 'NONE',
        direction: 'NEUTRAL',
        level: null,
        reason: 'Confirmed swing levels are unavailable.'
      };
    }

    const bullishBreak =
      latest.close > latestHigh.price &&
      previous.close <= latestHigh.price;

    const bearishBreak =
      latest.close < latestLow.price &&
      previous.close >= latestLow.price;

    if (bullishBreak) {
      const event =
        structure.direction === 'BEARISH'
          ? 'CHOCH'
          : 'BOS';

      return {
        event,
        direction: 'BULLISH',
        level: latestHigh.price,
        time: latest.time,
        reason:
          `Completed candle closed above confirmed swing high ${roundPrice(latestHigh.price)}.`
      };
    }

    if (bearishBreak) {
      const event =
        structure.direction === 'BULLISH'
          ? 'CHOCH'
          : 'BOS';

      return {
        event,
        direction: 'BEARISH',
        level: latestLow.price,
        time: latest.time,
        reason:
          `Completed candle closed below confirmed swing low ${roundPrice(latestLow.price)}.`
      };
    }

    return {
      event: 'NONE',
      direction: 'NEUTRAL',
      level: null,
      reason: 'No new close-confirmed structure break.'
    };
  }

  function detectEqualLevels(swings, atr) {
    const tolerance = Math.max(
      atr
        ? atr * CONFIG.equalLevelAtrFraction
        : 0,
      CONFIG.minimumEqualLevelDistance
    );

    const highs = swings.highs.slice(
      -CONFIG.liquidityLookback
    );

    const lows = swings.lows.slice(
      -CONFIG.liquidityLookback
    );

    let equalHighs = null;
    let equalLows = null;

    if (highs.length >= 2) {
      const first = highs[highs.length - 2];
      const second = highs[highs.length - 1];

      if (
        Math.abs(first.price - second.price) <= tolerance
      ) {
        equalHighs = {
          price: roundPrice(
            (first.price + second.price) / 2
          ),
          firstTime: first.time,
          secondTime: second.time,
          tolerance: roundPrice(tolerance)
        };
      }
    }

    if (lows.length >= 2) {
      const first = lows[lows.length - 2];
      const second = lows[lows.length - 1];

      if (
        Math.abs(first.price - second.price) <= tolerance
      ) {
        equalLows = {
          price: roundPrice(
            (first.price + second.price) / 2
          ),
          firstTime: first.time,
          secondTime: second.time,
          tolerance: roundPrice(tolerance)
        };
      }
    }

    return {
      equalHighs,
      equalLows,
      tolerance: roundPrice(tolerance)
    };
  }

  function detectLiquiditySweep(bars, swings) {
    const latest = bars[bars.length - 1];

    const priorHighs = swings.highs.filter(
      swing => swing.index < bars.length - 1
    );

    const priorLows = swings.lows.filter(
      swing => swing.index < bars.length - 1
    );

    const high = priorHighs.at(-1);
    const low = priorLows.at(-1);

    const sweptHigh = Boolean(
      high &&
      latest.high > high.price &&
      latest.close < high.price
    );

    const sweptLow = Boolean(
      low &&
      latest.low < low.price &&
      latest.close > low.price
    );

    return {
      sweptHigh,
      sweptLow,

      highLevel: sweptHigh
        ? high.price
        : null,

      lowLevel: sweptLow
        ? low.price
        : null
    };
  }

  /*
   * Three-candle imbalance:
   * Bullish FVG: candle 3 low > candle 1 high.
   * Bearish FVG: candle 3 high < candle 1 low.
   *
   * Only the most recent unmitigated candidate
   * is returned.
   */
  function detectFairValueGaps(bars) {
    const start = Math.max(
      2,
      bars.length - CONFIG.fvgLookback
    );

    const gaps = [];

    for (let i = start; i < bars.length; i++) {
      const first = bars[i - 2];
      const middle = bars[i - 1];
      const third = bars[i];

      if (third.low > first.high) {
        const lower = first.high;
        const upper = third.low;

        let mitigated = false;

        for (let j = i + 1; j < bars.length; j++) {
          if (bars[j].low <= upper) {
            mitigated = true;
            break;
          }
        }

        if (!mitigated) {
          gaps.push({
            type: 'BULLISH',
            lower: roundPrice(lower),
            upper: roundPrice(upper),
            midpoint: roundPrice((lower + upper) / 2),
            time: third.time,
            displacementRange:
              roundPrice(middle.high - middle.low)
          });
        }
      }

      if (third.high < first.low) {
        const lower = third.high;
        const upper = first.low;

        let mitigated = false;

        for (let j = i + 1; j < bars.length; j++) {
          if (bars[j].high >= lower) {
            mitigated = true;
            break;
          }
        }

        if (!mitigated) {
          gaps.push({
            type: 'BEARISH',
            lower: roundPrice(lower),
            upper: roundPrice(upper),
            midpoint: roundPrice((lower + upper) / 2),
            time: third.time,
            displacementRange:
              roundPrice(middle.high - middle.low)
          });
        }
      }
    }

    return gaps.at(-1) || null;
  }

  /*
   * An order block is treated as a candidate only.
   * It is the nearest opposite-colour candle before
   * a detected structure break.
   *
   * This is not proof of institutional order flow.
   */
  function detectOrderBlock(bars, breakResult) {
    if (
      breakResult.event === 'NONE' ||
      bars.length < 3
    ) {
      return null;
    }

    const latestIndex = bars.length - 1;

    const start = Math.max(
      0,
      latestIndex - CONFIG.orderBlockLookback
    );

    for (
      let i = latestIndex - 1;
      i >= start;
      i--
    ) {
      const bar = bars[i];

      const bearishCandle = bar.close < bar.open;
      const bullishCandle = bar.close > bar.open;

      if (
        breakResult.direction === 'BULLISH' &&
        bearishCandle
      ) {
        return {
          type: 'BULLISH',
          lower: roundPrice(bar.low),
          upper: roundPrice(bar.high),
          midpoint: roundPrice(
            (bar.low + bar.high) / 2
          ),
          time: bar.time,
          reason:
            'Nearest bearish candle before the bullish structure break.'
        };
      }

      if (
        breakResult.direction === 'BEARISH' &&
        bullishCandle
      ) {
        return {
          type: 'BEARISH',
          lower: roundPrice(bar.low),
          upper: roundPrice(bar.high),
          midpoint: roundPrice(
            (bar.low + bar.high) / 2
          ),
          time: bar.time,
          reason:
            'Nearest bullish candle before the bearish structure break.'
        };
      }
    }

    return null;
  }

  function buildEvidence(
    structure,
    breakResult,
    liquidity,
    equalLevels,
    fvg,
    orderBlock,
    atr,
    bars
  ) {
    const evidence = [];

    if (structure.direction !== 'NEUTRAL') {
      evidence.push({
        code: 'SMC_MARKET_STRUCTURE',
        description:
          `${structure.structure} swing structure identified from confirmed highs and lows.`,
        direction: structure.direction,
        strength: 'MEDIUM',
        confirmed: true
      });
    }

    if (breakResult.event !== 'NONE') {
      evidence.push({
        code: `SMC_${breakResult.event}`,
        description:
          `${breakResult.event}: ${breakResult.reason}`,
        direction: breakResult.direction,
        strength: 'HIGH',
        confirmed: true,
        price: breakResult.level
      });
    }

    if (liquidity.sweptHigh) {
      evidence.push({
        code: 'SMC_BUY_SIDE_LIQUIDITY_SWEEP',
        description:
          `Price traded above confirmed swing high ${roundPrice(liquidity.highLevel)} and closed back below it.`,
        direction: 'BEARISH',
        strength: 'MEDIUM',
        confirmed: true,
        price: liquidity.highLevel
      });
    }

    if (liquidity.sweptLow) {
      evidence.push({
        code: 'SMC_SELL_SIDE_LIQUIDITY_SWEEP',
        description:
          `Price traded below confirmed swing low ${roundPrice(liquidity.lowLevel)} and closed back above it.`,
        direction: 'BULLISH',
        strength: 'MEDIUM',
        confirmed: true,
        price: liquidity.lowLevel
      });
    }

    if (equalLevels.equalHighs) {
      evidence.push({
        code: 'SMC_EQUAL_HIGHS',
        description:
          `Two recent confirmed swing highs are within the configured tolerance near ${equalLevels.equalHighs.price}. Potential buy-side liquidity.`,
        direction: 'NEUTRAL',
        strength: 'LOW',
        confirmed: true,
        price: equalLevels.equalHighs.price
      });
    }

    if (equalLevels.equalLows) {
      evidence.push({
        code: 'SMC_EQUAL_LOWS',
        description:
          `Two recent confirmed swing lows are within the configured tolerance near ${equalLevels.equalLows.price}. Potential sell-side liquidity.`,
        direction: 'NEUTRAL',
        strength: 'LOW',
        confirmed: true,
        price: equalLevels.equalLows.price
      });
    }

    if (fvg) {
      evidence.push({
        code: `SMC_${fvg.type}_FVG`,
        description:
          `${fvg.type} fair value gap identified between ${fvg.lower} and ${fvg.upper}.`,
        direction: fvg.type,
        strength: 'MEDIUM',
        confirmed: true
      });
    }

    if (orderBlock) {
      evidence.push({
        code: `SMC_${orderBlock.type}_ORDER_BLOCK_CANDIDATE`,
        description:
          `${orderBlock.type} order-block candidate between ${orderBlock.lower} and ${orderBlock.upper}. This is a price-action interpretation, not verified institutional order flow.`,
        direction: orderBlock.type,
        strength: 'LOW',
        confirmed: true
      });
    }

    const latest = bars.at(-1);

    if (atr && latest) {
      const candleRange = latest.high - latest.low;

      if (
        candleRange >=
        atr * CONFIG.minimumDisplacementAtr
      ) {
        const bullish = latest.close > latest.open;
        const bearish = latest.close < latest.open;

        if (bullish || bearish) {
          evidence.push({
            code: 'SMC_DISPLACEMENT_CANDIDATE',
            description:
              `Completed candle range (${roundPrice(candleRange)}) is at least ${CONFIG.minimumDisplacementAtr} times ATR (${roundPrice(atr)}).`,
            direction: bullish ? 'BULLISH' : 'BEARISH',
            strength: 'MEDIUM',
            confirmed: true
          });
        }
      }
    }

    return evidence;
  }

  function buildLevels(
    swings,
    equalLevels,
    fvg,
    orderBlock,
    breakResult
  ) {
    const levels = [];

    const recentHighs = swings.highs.slice(-3);
    const recentLows = swings.lows.slice(-3);

    for (const swing of recentHighs) {
      levels.push({
        type: 'SWING_HIGH',
        price: roundPrice(swing.price),
        label: 'Confirmed swing high'
      });
    }

    for (const swing of recentLows) {
      levels.push({
        type: 'SWING_LOW',
        price: roundPrice(swing.price),
        label: 'Confirmed swing low'
      });
    }

    if (equalLevels.equalHighs) {
      levels.push({
        type: 'RESISTANCE',
        price: equalLevels.equalHighs.price,
        label: 'Potential equal-high liquidity'
      });
    }

    if (equalLevels.equalLows) {
      levels.push({
        type: 'SUPPORT',
        price: equalLevels.equalLows.price,
        label: 'Potential equal-low liquidity'
      });
    }

    if (fvg) {
      levels.push({
        type: 'OTHER',
        price: fvg.midpoint,
        label: `${fvg.type} FVG midpoint`
      });
    }

    if (orderBlock) {
      levels.push({
        type: orderBlock.type === 'BULLISH'
          ? 'SUPPORT'
          : 'RESISTANCE',
        price: orderBlock.midpoint,
        label: `${orderBlock.type} order-block candidate midpoint`
      });
    }

    if (
      breakResult.event !== 'NONE' &&
      breakResult.level
    ) {
      levels.push({
        type: breakResult.direction === 'BULLISH'
          ? 'RESISTANCE'
          : 'SUPPORT',
        price: roundPrice(breakResult.level),
        label: `${breakResult.event} broken structure level`
      });
    }

    return levels;
  }

  function buildInvalidation(
    structure,
    breakResult,
    swings
  ) {
    const invalidation = [];

    if (breakResult.direction === 'BULLISH') {
      const latestLow = swings.lows.at(-1);

      if (latestLow) {
        invalidation.push({
          description:
            'A close below the latest confirmed structural swing low would weaken or invalidate the current bullish structure interpretation.',
          price: roundPrice(latestLow.price)
        });
      }
    }

    if (breakResult.direction === 'BEARISH') {
      const latestHigh = swings.highs.at(-1);

      if (latestHigh) {
        invalidation.push({
          description:
            'A close above the latest confirmed structural swing high would weaken or invalidate the current bearish structure interpretation.',
          price: roundPrice(latestHigh.price)
        });
      }
    }

    if (
      breakResult.event === 'NONE' &&
      structure.direction !== 'NEUTRAL'
    ) {
      invalidation.push({
        description:
          'A confirmed close through the opposing structural swing would require reassessment of the current market structure.'
      });
    }

    return invalidation;
  }

  function analyse(context) {
    if (
      !context ||
      context.symbol !== 'EURUSD' ||
      !Array.isArray(context.bars)
    ) {
      return {
        notes: [
          'SMC analysis requires validated EURUSD candle data.'
        ]
      };
    }

    const validation = validateBars(context.bars);

    if (!validation.valid) {
      return {
        notes: [validation.reason]
      };
    }

    /*
     * Exclude the newest candle because its open-time
     * timestamp does not prove that it has closed.
     */
    const completedBars = context.bars.slice(0, -1);

    if (completedBars.length < CONFIG.minimumCandles - 1) {
      return {
        notes: [
          'Insufficient completed candles for SMC analysis.'
        ]
      };
    }

    const analysisBars = completedBars.slice(
      -CONFIG.structureLookback > -completedBars.length
        ? -Math.max(
            CONFIG.structureLookback,
            CONFIG.minimumCandles - 1
          )
        : 0
    );

    const atr = calculateATR(analysisBars);

    const swings = findSwingPoints(analysisBars);

    const structure = classifyStructure(swings);

    const breakResult = detectStructureBreak(
      analysisBars,
      swings,
      structure
    );

    const equalLevels = detectEqualLevels(
      swings,
      atr
    );

    const liquidity = detectLiquiditySweep(
      analysisBars,
      swings
    );

    const fvg = detectFairValueGaps(analysisBars);

    const orderBlock = detectOrderBlock(
      analysisBars,
      breakResult
    );

    const evidence = buildEvidence(
      structure,
      breakResult,
      liquidity,
      equalLevels,
      fvg,
      orderBlock,
      atr,
      analysisBars
    );

    const levels = buildLevels(
      swings,
      equalLevels,
      fvg,
      orderBlock,
      breakResult
    );

    const invalidation = buildInvalidation(
      structure,
      breakResult,
      swings
    );

    const notes = [
      `SMC analysis used ${analysisBars.length} completed candles.`,
      `Confirmed swing highs: ${swings.highs.length}.`,
      `Confirmed swing lows: ${swings.lows.length}.`,
      `Market structure: ${structure.structure}.`,
      `Latest structure event: ${breakResult.event}.`,
      `Liquidity sweep: ${
        liquidity.sweptHigh
          ? 'buy-side'
          : liquidity.sweptLow
            ? 'sell-side'
            : 'none detected'
      }.`,
      `Fair Value Gap: ${fvg ? fvg.type : 'none identified'}.`,
      `Order-block candidate: ${orderBlock ? orderBlock.type : 'none identified'}.`,
      'Order blocks and liquidity are inferred from price behaviour, not directly observed institutional orders.',
      'SMC findings are evidence only and do not constitute a trade signal.'
    ];

    return {
      evidence,
      levels,
      invalidation,
      notes: notes.slice(0, CONFIG.maximumNotes)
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
        reason: 'SMC module is already registered.'
      };
    }

    try {
      window.TensoFxAnalysis.registerModule(
        MODULE_NAME,
        analyse
      );

      return {
        registered: true,
        reason: 'SMC module registered successfully.'
      };

    } catch (error) {
      return {
        registered: false,
        reason:
          error.message || 'SMC registration failed.'
      };
    }
  }

  window.TensoFxSMC = Object.freeze({
    version: VERSION,
    config: CONFIG,

    validateBars,
    calculateATR,
    findSwingPoints,
    classifyStructure,
    detectStructureBreak,
    detectEqualLevels,
    detectLiquiditySweep,
    detectFairValueGaps,
    detectOrderBlock,

    analyse,
    register
  });

  const registration = register();

  console.info(
    `TensoFX SMC Engine v${VERSION} initialised.`,
    registration
  );

})();
