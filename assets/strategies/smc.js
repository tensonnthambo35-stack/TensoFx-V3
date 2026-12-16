```javascript
    swing => swing.index < bars.length - 1
    );

    const priorLows = swings.lows.filter(
      swing => swing.index < bars.length - 1
    );

    const latestHigh = priorHighs.at(-1);
    const latestLow = priorLows.at(-1);

    const highLevel = latestHigh ? latestHigh.price : null;
    const lowLevel = latestLow ? latestLow.price : null;

    const equalHighLevel = equalLevels?.equalHighs?.price ?? null;
    const equalLowLevel = equalLevels?.equalLows?.price ?? null;

    const sweptHigh =
      isNumber(highLevel) &&
      latest.high > highLevel &&
      latest.close < highLevel;

    const sweptLow =
      isNumber(lowLevel) &&
      latest.low < lowLevel &&
      latest.close > lowLevel;

    const sweptEqualHighs =
      isNumber(equalHighLevel) &&
      latest.high > equalHighLevel &&
      latest.close < equalHighLevel;

    const sweptEqualLows =
      isNumber(equalLowLevel) &&
      latest.low < equalLowLevel &&
      latest.close > equalLowLevel;

    return {
      sweptHigh,
      sweptLow,
      sweptEqualHighs,
      sweptEqualLows,
      highLevel,
      lowLevel,
      equalHighLevel,
      equalLowLevel,
      time: latest.time
    };
  }

  function detectRecentLiquidityContext(bars, swings, equalLevels) {
    const latest = bars.at(-1);

    const priorHighs = swings.highs.filter(
      swing => swing.index < bars.length - 1
    );

    const priorLows = swings.lows.filter(
      swing => swing.index < bars.length - 1
    );

    const high = priorHighs.at(-1) || null;
    const low = priorLows.at(-1) || null;

    const equalHigh = equalLevels.equalHighs;
    const equalLow = equalLevels.equalLows;

    const sweptHigh =
      high &&
      latest.high > high.price &&
      latest.close < high.price;

    const sweptLow =
      low &&
      latest.low < low.price &&
      latest.close > low.price;

    const sweptEqualHighs =
      equalHigh &&
      latest.high > equalHigh.price &&
      latest.close < equalHigh.price;

    const sweptEqualLows =
      equalLow &&
      latest.low < equalLow.price &&
      latest.close > equalLow.price;

    return {
      sweptHigh: Boolean(sweptHigh),
      sweptLow: Boolean(sweptLow),
      sweptEqualHighs: Boolean(sweptEqualHighs),
      sweptEqualLows: Boolean(sweptEqualLows),
      highLevel: high ? high.price : null,
      lowLevel: low ? low.price : null,
      equalHighLevel: equalHigh ? equalHigh.price : null,
      equalLowLevel: equalLow ? equalLow.price : null,
      time: latest.time
    };
  }

  function detectFairValueGaps(bars, atr) {
    const gaps = [];
    const start = Math.max(2, bars.length - CONFIG.fvgLookback);

    for (let i = start; i < bars.length; i++) {
      const first = bars[i - 2];
      const middle = bars[i - 1];
      const third = bars[i];

      const bullishGap = first.high < third.low;
      const bearishGap = first.low > third.high;

      if (!bullishGap && !bearishGap) continue;

      const type = bullishGap ? 'BULLISH' : 'BEARISH';
      const lower = bullishGap ? first.high : third.high;
      const upper = bullishGap ? third.low : first.low;
      const size = upper - lower;

      if (
        !isNumber(size) ||
        size <= 0 ||
        (atr && size < atr * 0.05)
      ) {
        continue;
      }

      let status = 'UNMITIGATED';
      let mitigationTime = null;

      for (let j = i + 1; j < bars.length; j++) {
        const candle = bars[j];

        const touched =
          type === 'BULLISH'
            ? candle.low <= upper
            : candle.high >= lower;

        if (!touched) continue;

        status = 'PARTIALLY_MITIGATED';
        mitigationTime = candle.time;

        const midpoint = (lower + upper) / 2;

        const midpointReached =
          type === 'BULLISH'
            ? candle.low <= midpoint
            : candle.high >= midpoint;

        if (midpointReached) {
          status = 'MIDPOINT_REACHED';
        }

        const fullyMitigated =
          type === 'BULLISH'
            ? candle.low <= lower
            : candle.high >= upper;

        if (fullyMitigated) {
          status = 'FULLY_MITIGATED';
          break;
        }
      }

      gaps.push({
        type,
        lower: roundPrice(lower),
        upper: roundPrice(upper),
        midpoint: roundPrice((lower + upper) / 2),
        size: roundPrice(size),
        time: middle.time,
        index: i,
        status,
        mitigationTime
      });
    }

    return gaps.slice(-CONFIG.maximumFvgs);
  }

  function detectDisplacement(bars, atr, direction) {
    if (!atr || bars.length < 2) {
      return {
        valid: false,
        direction: 'NEUTRAL',
        range: null,
        ratio: null
      };
    }

    const candle = bars.at(-1);
    const range = candle.high - candle.low;
    const body = Math.abs(candle.close - candle.open);
    const ratio = range / atr;

    const bullish =
      candle.close > candle.open &&
      candle.close > candle.low + range * 0.65;

    const bearish =
      candle.close < candle.open &&
      candle.close < candle.low + range * 0.35;

    const directionMatches =
      direction === 'BULLISH'
        ? bullish
        : direction === 'BEARISH'
          ? bearish
          : false;

    return {
      valid:
        directionMatches &&
        ratio >= CONFIG.minimumDisplacementAtr &&
        body >= range * 0.5,
      direction: directionMatches ? direction : 'NEUTRAL',
      range: roundPrice(range),
      body: roundPrice(body),
      ratio: Number(ratio.toFixed(2))
    };
  }

  function detectOrderBlock(bars, atr, breakResult, liquidity) {
    if (
      !atr ||
      !breakResult ||
      !['BOS', 'CHOCH'].includes(breakResult.event) ||
      !['BULLISH', 'BEARISH'].includes(breakResult.direction)
    ) {
      return null;
    }

    const displacement = detectDisplacement(
      bars,
      atr,
      breakResult.direction
    );

    if (!displacement.valid) return null;

    const start = Math.max(
      0,
      bars.length - CONFIG.orderBlockLookback - 1
    );

    for (let i = bars.length - 2; i >= start; i--) {
      const candle = bars[i];

      const isOpposingCandle =
        breakResult.direction === 'BULLISH'
          ? candle.close < candle.open
          : candle.close > candle.open;

      if (!isOpposingCandle) continue;

      const liquidityContext =
        breakResult.direction === 'BULLISH'
          ? liquidity.sweptLow || liquidity.sweptEqualLows
          : liquidity.sweptHigh || liquidity.sweptEqualHighs;

      if (!liquidityContext) return null;

      return {
        type: breakResult.direction,
        time: candle.time,
        index: i,
        high: roundPrice(candle.high),
        low: roundPrice(candle.low),
        midpoint: roundPrice((candle.high + candle.low) / 2),
        displacement,
        evidence: [
          'A close-confirmed BOS/CHoCH event exists.',
          'A directional displacement candle is present.',
          'A directionally relevant liquidity sweep is present.'
        ]
      };
    }

    return null;
  }

  function annotationBase(
    context,
    id,
    code,
    label,
    type,
    direction,
    status,
    geometry,
    evidenceIds,
    summary,
    evidence,
    invalidation = null
  ) {
    return {
      id,
      code,
      label,
      type,
      direction,
      status,
      symbol: context.symbol,
      timeframe: context.timeframe,
      geometry,
      evidence_ids: evidenceIds,
      summary,
      evidence,
      invalidation,
      visible_by_default: false,
      setup_relevance: 'NONE',
      setup_ids: [],
      display: {
        visible_by_default: false,
        setup_relevance: 'NONE'
      }
    };
  }

  function buildAnnotations(
    context,
    swings,
    equalLevels,
    liquidity,
    breakResult,
    fvgs,
    orderBlock,
    setups = []
  ) {
    const annotations = [];

    const add = item => {
      if (item && annotations.length < CONFIG.maximumAnnotations) {
        const relatedSetups = setups.filter(setup =>
          Array.isArray(setup.evidence_ids) &&
          Array.isArray(item.evidence_ids) &&
          item.evidence_ids.some(id => setup.evidence_ids.includes(id))
        );
        item.setup_ids = relatedSetups.map(setup => setup.setup_id);
        item.setup_relevance = relatedSetups.length ? 'SUPPORTING' : 'NONE';
        if (item.display) {
          item.display.setup_relevance = item.setup_relevance;
        }
        annotations.push(item);
      }
    };

    for (const swing of swings.highs.slice(-8)) {
      add(annotationBase(
        context,
        stableId('SMC_SWING_HIGH', context.symbol, context.timeframe, swing.time),
        'SMC_SWING_HIGH',
        'Swing High',
        'LINE',
        'BEARISH',
        'DETECTED',
        {
          start_time: swing.time,
          price: roundPrice(swing.price)
        },
        ['SMC_MARKET_STRUCTURE'],
        'Confirmed local swing high.',
        [
          'The high exceeded the configured neighbouring candle highs.',
          'Right-side candles confirmed the pivot.'
        ]
      ));
    }

    for (const swing of swings.lows.slice(-8)) {
      add(annotationBase(
        context,
        stableId('SMC_SWING_LOW', context.symbol, context.timeframe, swing.time),
        'SMC_SWING_LOW',
        'Swing Low',
        'LINE',
        'BULLISH',
        'DETECTED',
        {
          start_time: swing.time,
          price: roundPrice(swing.price)
        },
        ['SMC_MARKET_STRUCTURE'],
        'Confirmed local swing low.',
        [
          'The low exceeded the configured neighbouring candle lows.',
          'Right-side candles confirmed the pivot.'
        ]
      ));

    }

    for (const pool of equalLevels.allEqualHighs) {
      add(annotationBase(
           context,
        stableId('SMC_EQH', context.symbol, context.timeframe, pool.lastTime),
        'SMC_EQUAL_HIGHS',
        'Equal Highs',
        'LINE',
        'NEUTRAL',
        'CANDIDATE',
        {
          start_time: pool.firstTime,
          end_time: pool.lastTime,
          price: pool.price
        },
        ['SMC_EQUAL_HIGHS'],
        `Potential buy-side liquidity cluster near ${pool.price}.`,
        [
          `${pool.touches} confirmed swing highs fall within ${pool.tolerance} price tolerance.`
        ],
        'A sustained close above the cluster removes its current equal-high interpretation.'
      ));
    }

    for (const pool of equalLevels.allEqualLows) {
      add(annotationBase(
        context,
        stableId('SMC_EQL', context.symbol, context.timeframe, pool.lastTime),
        'SMC_EQUAL_LOWS',
        'Equal Lows',
        'LINE',
        'NEUTRAL',
        'CANDIDATE',
        {
          start_time: pool.firstTime,
          end_time: pool.lastTime,
          price: pool.price
        },
        ['SMC_EQUAL_LOWS'],
        `Potential sell-side liquidity cluster near ${pool.price}.`,
        [
          `${pool.touches} confirmed swing lows fall within ${pool.tolerance} price tolerance.`
        ],
        'A sustained close below the cluster removes its current equal-low interpretation.'
      ));
    }

    if (liquidity.sweptHigh || liquidity.sweptEqualHighs) {
      const price = liquidity.equalHighLevel || liquidity.highLevel;

      add(annotationBase(
        context,
        stableId('SMC_BSL_SWEEP', context.symbol, context.timeframe, liquidity.time),
        'SMC_BUY_SIDE_SWEEP',
        'Buy-side Sweep',
        'MARKER',
        'BEARISH',
        'QUALIFIED',
        {
          time: liquidity.time,
          price: roundPrice(price)
        },
        ['SMC_BUY_SIDE_LIQUIDITY_SWEEP'],
        'Price traded above a prior high and closed back below it.',
        [
          'The completed candle high exceeded the reference high.',
          'The completed candle close returned below the reference high.'
        ]
      ));
    }

    if (liquidity.sweptLow || liquidity.sweptEqualLows) {
      const price = liquidity.equalLowLevel || liquidity.lowLevel;

      add(annotationBase(
        context,
        stableId('SMC_SSL_SWEEP', context.symbol, context.timeframe, liquidity.time),
        'SMC_SELL_SIDE_SWEEP',
        'Sell-side Sweep',
        'MARKER',
        'BULLISH',
        'QUALIFIED',
        {
          time: liquidity.time,
          price: roundPrice(price)
        },
        ['SMC_SELL_SIDE_LIQUIDITY_SWEEP'],
        'Price traded below a prior low and closed back above it.',
        [
          'The completed candle low exceeded the reference low.',
          'The completed candle close returned above the reference low.'
        ]
      ));
    }

    if (['BOS', 'CHOCH'].includes(breakResult.event)) {
      add(annotationBase(
        context,
        stableId(
          `SMC_${breakResult.event}`,
          context.symbol,
          context.timeframe,
          breakResult.time
        ),
        `SMC_${breakResult.event}`,
        breakResult.event,
        'MARKER',
        breakResult.direction,
        'QUALIFIED',
        {
          time: breakResult.time,
          price: roundPrice(breakResult.level)
        },
        [`SMC_${breakResult.event}`],
        `${breakResult.event} confirmed on the analysed timeframe only.`,
        [
          breakResult.reason,
          'A candle body close crossed the confirmed swing level.'
        ],
        'A later close back through the broken level may invalidate the immediate break interpretation.'
      ));
    }

    for (const fvg of fvgs) {
      const status =
        fvg.status === 'FULLY_MITIGATED'
          ? 'FULLY_MITIGATED'
          : fvg.status === 'MIDPOINT_REACHED'
            ? 'MIDPOINT_REACHED'
            : fvg.status === 'PARTIALLY_MITIGATED'
              ? 'PARTIALLY_MITIGATED'
              : 'DETECTED';

      add(annotationBase(
        context,
        stableId(
          `SMC_${fvg.type}_FVG`,
          context.symbol,
          context.timeframe,
          fvg.time
        ),
        'SMC_FVG',
        `${fvg.type} FVG`,
        'ZONE',
        fvg.type,
        status,
        {
          start_time: fvg.time,
          upper: fvg.upper,
          lower: fvg.lower,
          midpoint: fvg.midpoint
        },
        [`SMC_${fvg.type}_FVG_${fvg.status}`],
        `${fvg.type} fair value gap. Current lifecycle: ${fvg.status}.`,
        [
          `Three-candle imbalance detected with a gap size of ${fvg.size}.`,
          `Current mitigation state: ${fvg.status}.`
        ],
        fvg.status === 'FULLY_MITIGATED'
          ? 'The gap has been fully mitigated.'
          : null
      ));
    }

    if (orderBlock) {
      add(annotationBase(
        context,
        stableId(
          `SMC_${orderBlock.type}_OB`,
          context.symbol,
          context.timeframe,
          orderBlock.time
        ),
        'SMC_ORDER_BLOCK_CANDIDATE',
        `${orderBlock.type} Order Block Candidate`,
        'ZONE',
        orderBlock.type,
        'CANDIDATE',
        {
          start_time: orderBlock.time,
          upper: orderBlock.high,
          lower: orderBlock.low,
          midpoint: orderBlock.midpoint
        },
        [`SMC_${orderBlock.type}_ORDER_BLOCK_CANDIDATE`],
        'Potential order-block candle identified after displacement and a structure event.',
        orderBlock.evidence,
        'This is a candidate zone, not proof of institutional orders or an executable entry.'
      ));
    }

    return annotations;
  }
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

    const equalHigh = equalLevels && equalLevels.equalHighs;
    const equalLow = equalLevels && equalLevels.equalLows;

    const sweptEqualHighs = Boolean(
      equalHigh &&
      latest.high > equalHigh.price &&
      latest.close < equalHigh.price
    );

    const sweptEqualLows = Boolean(
      equalLow &&
      latest.low < equalLow.price &&
      latest.close > equalLow.price
    );

    return {
      sweptHigh,
      sweptLow,
      sweptEqualHighs,
      sweptEqualLows,
      highLevel: sweptHigh ? high.price : null,
      lowLevel: sweptLow ? low.price : null,
      equalHighLevel: sweptEqualHighs ? equalHigh.price : null,
      equalLowLevel: sweptEqualLows ? equalLow.price : null,
      time: latest.time
    };
  }

  function detectFairValueGaps(bars) {
    const start = Math.max(2, bars.length - CONFIG.fvgLookback);
    const gaps = [];

    for (let i = start; i < bars.length; i++) {
      const first = bars[i - 2];
      const middle = bars[i - 1];
      const third = bars[i];

      let type = null;
      let lower = null;
      let upper = null;

      if (third.low > first.high) {
        type = 'BULLISH';
        lower = first.high;
        upper = third.low;
      } else if (third.high < first.low) {
        type = 'BEARISH';
        lower = third.high;
        upper = first.low;
      }

      if (!type) continue;

      const midpoint = (lower + upper) / 2;

      let status = 'UNTOUCHED';
      let firstTouchTime = null;
      let midpointTime = null;
      let filledTime = null;

      for (let j = i + 1; j < bars.length; j++) {
        const later = bars[j];

        if (type === 'BULLISH') {
          if (later.low <= upper && firstTouchTime === null) {
            firstTouchTime = later.time;
            status = 'PARTIALLY_MITIGATED';
          }

          if (later.low <= midpoint && midpointTime === null) {
            midpointTime = later.time;
            status = 'MIDPOINT_REACHED';
          }

          if (later.low <= lower) {
            filledTime = later.time;
            status = 'FULLY_MITIGATED';
            break;
          }
        } else {
          if (later.high >= lower && firstTouchTime === null) {
            firstTouchTime = later.time;
            status = 'PARTIALLY_MITIGATED';
          }

          if (later.high >= midpoint && midpointTime === null) {
            midpointTime = later.time;
            status = 'MIDPOINT_REACHED';
          }

          if (later.high >= upper) {
            filledTime = later.time;
            status = 'FULLY_MITIGATED';
            break;
          }
        }
      }

      gaps.push({
        type,
        lower: roundPrice(lower),
        upper: roundPrice(upper),
        midpoint: roundPrice(midpoint),

        time: third.time,
        status,
        firstTouchTime,
        midpointTime,
        filledTime,
        displacementRange: roundPrice(middle.high - middle.low)
      });
         }

    return gaps.slice(-CONFIG.maximumFvgs);
  }

  function detectDisplacement(bars, atr) {
    const latest = bars.at(-1);

    if (!latest || !atr) return null;

    const range = latest.high - latest.low;
    const body = Math.abs(latest.close - latest.open);

    const bullish = latest.close > latest.open;
    const bearish = latest.close < latest.open;

    if (
      (!bullish && !bearish) ||
      range < atr * CONFIG.minimumDisplacementAtr
    ) {
      return null;
    }

    return {
      direction: bullish ? 'BULLISH' : 'BEARISH',
      time: latest.time,
      range: roundPrice(range),
      body: roundPrice(body),
      atr: roundPrice(atr),
      ratio: Number((range / atr).toFixed(2))
    };
  }

  function detectRecentLiquidityContext(
    bars,
    swings,
    equalLevels,
    lookback = 8
  ) {
    const start = Math.max(0, bars.length - lookback);

    let bullishSweep = false;
    let bearishSweep = false;

    for (let i = start; i < bars.length; i++) {
      const bar = bars[i];

      const priorHigh = swings.highs
        .filter(point => point.index < i)
        .at(-1);

      const priorLow = swings.lows
        .filter(point => point.index < i)
        .at(-1);

      if (
        priorLow &&
        bar.low < priorLow.price &&
        bar.close > priorLow.price
      ) {
        bullishSweep = true;
      }

      if (
        priorHigh &&
        bar.high > priorHigh.price &&
        bar.close < priorHigh.price
      ) {
        bearishSweep = true;
      }

      const eqh = equalLevels.equalHighs;
      const eql = equalLevels.equalLows;

      if (eql && bar.low < eql.price && bar.close > eql.price) {
        bullishSweep = true;
      }

      if (eqh && bar.high > eqh.price && bar.close < eqh.price) {
        bearishSweep = true;
      }
    }

    return { bullishSweep, bearishSweep };
  }

  function detectOrderBlock(
    bars,
    breakResult,
    liquidity,
    displacement
  ) {
    if (
      !breakResult ||
      !['BOS', 'CHOCH'].includes(breakResult.event) ||
      !displacement ||
      displacement.direction !== breakResult.direction
    ) {
      return null;
    }

    const hasRelevantSweep =
      breakResult.direction === 'BULLISH'
        ? liquidity.bullishSweep ||
          liquidity.sweptLow ||
          liquidity.sweptEqualLows
        : liquidity.bearishSweep ||
          liquidity.sweptHigh ||
          liquidity.sweptEqualHighs;

    if (!hasRelevantSweep) return null;

    const latestIndex = bars.length - 1;
    const start = Math.max(
      0,
      latestIndex - CONFIG.orderBlockLookback
    );

    for (let i = latestIndex - 1; i >= start; i--) {
      const bar = bars[i];

      const opposite =
        breakResult.direction === 'BULLISH'
          ? bar.close < bar.open
          : bar.close > bar.open;

      if (!opposite) continue;

      return {
        type: breakResult.direction,
        lower: roundPrice(bar.low),
        upper: roundPrice(bar.high),
        midpoint: roundPrice((bar.low + bar.high) / 2),
        time: bar.time,
        reason:
          'Opposite-colour candle preceding a close-confirmed structure break, following a relevant liquidity sweep and directional displacement.',
        status: 'CANDIDATE'
      };
    }

    return null;
  }

  function buildEvidence(
    structure,
    breakResult,
    liquidity,
    equalLevels,
    fvgs,
    orderBlock,
    displacement
  ) {
    const evidence = [];

    if (structure.direction !== 'NEUTRAL') {
      evidence.push({
        code: 'SMC_MARKET_STRUCTURE',
        description:
          `${structure.structure} structure: the latest two confirmed highs and lows form a coherent chronological sequence.`,
        direction: structure.direction,
        strength: 'MEDIUM',
        confirmed: true
      });
    } else {
      evidence.push({
        code: 'SMC_STRUCTURE_UNRESOLVED',
        description:
          'The latest confirmed swing sequence does not establish a directional HH/HL or LH/LL structure.',
        direction: 'NEUTRAL',
        strength: 'LOW',
        confirmed: true
      });
    }

    if (['BOS', 'CHOCH'].includes(breakResult.event)) {
      evidence.push({
        code: `SMC_${breakResult.event}`,
        description:
          `${breakResult.event}: ${breakResult.reason} This is a same-timeframe event, not proof of a higher-timeframe reversal.`,
        direction: breakResult.direction,
        strength: 'HIGH',
        confirmed: true,
        price: breakResult.level
      });
    }

    if (liquidity.sweptHigh || liquidity.sweptEqualHighs) {
      evidence.push({
        code: 'SMC_BUY_SIDE_LIQUIDITY_SWEEP',
        description:
          `Price traded above ${liquidity.sweptEqualHighs ? 'an equal-high pool' : 'a confirmed swing high'} and closed back below the level.`,
        direction: 'BEARISH',
        strength: 'MEDIUM',
        confirmed: true,
        price: liquidity.equalHighLevel || liquidity.highLevel
      });
    }

    if (liquidity.sweptLow || liquidity.sweptEqualLows) {
      evidence.push({
        code: 'SMC_SELL_SIDE_LIQUIDITY_SWEEP',
        description:
          `Price traded below ${liquidity.sweptEqualLows ? 'an equal-low pool' : 'a confirmed swing low'} and closed back above the level.`,
        direction: 'BULLISH',
        strength: 'MEDIUM',
        confirmed: true,
        price: liquidity.equalLowLevel || liquidity.lowLevel
      });
    }

    for (const pool of equalLevels.allEqualHighs) {
      evidence.push({
        code: 'SMC_EQUAL_HIGHS',
        description:
          `${pool.touches} confirmed swing highs cluster near ${pool.price}; potential buy-side liquidity, not a guaranteed resting order pool.`,
        direction: 'NEUTRAL',
        strength: 'LOW',
        confirmed: true,
        price: pool.price
      });
    }

    for (const pool of equalLevels.allEqualLows) {
      evidence.push({
        code: 'SMC_EQUAL_LOWS',
        description:
          `${pool.touches} confirmed swing lows cluster near ${pool.price}; potential sell-side liquidity, not a guaranteed resting order pool.`,
        direction: 'NEUTRAL',
        strength: 'LOW',
        confirmed: true,
        price: pool.price
      });
    }

    for (const fvg of fvgs) {
      evidence.push({
        code: `SMC_${fvg.type}_FVG_${fvg.status}`,
        description:
          `${fvg.type} FVG from ${fvg.lower} to ${fvg.upper}; lifecycle: ${fvg.status.toLowerCase().replaceAll('_', ' ')}.`,
        direction: fvg.type,
        strength: fvg.status === 'UNTOUCHED' ? 'MEDIUM' : 'LOW',
        confirmed: true
      });
    }

    if (displacement) {
      evidence.push({
        code: 'SMC_DISPLACEMENT',
        description:
          `${displacement.direction} completed candle range is ${displacement.ratio} ATR; range ${displacement.range}, ATR ${displacement.atr}.`,
        direction: displacement.direction,
        strength: 'MEDIUM',
        confirmed: true
      });
    }

    if (orderBlock) {
      evidence.push({
        code: `SMC_${orderBlock.type}_ORDER_BLOCK_CANDIDATE`,
        description:
          `${orderBlock.type} order-block candidate between ${orderBlock.lower} and ${orderBlock.upper}. HTF supply/demand alignment is not available, so this is not a qualified OB.`,
        direction: orderBlock.type,
        strength: 'LOW',
        confirmed: true
      });
    }

    return evidence;
  }

  function buildLevels(
    swings,
    equalLevels,
    fvgs,
    orderBlock,
    breakResult
  ) {
    const levels = [];

    for (const swing of swings.highs.slice(-4)) {
          levels.push({
        type: 'SWING_HIGH',
        price: roundPrice(swing.price),
        label: 'Confirmed swing high'
      });
    }

    for (const swing of swings.lows.slice(-4)) {
      levels.push({
        type: 'SWING_LOW',
        price: roundPrice(swing.price),
        label: 'Confirmed swing low'
      });
    }

    for (const pool of equalLevels.allEqualHighs) {
      levels.push({
        type: 'RESISTANCE',
        price: pool.price,
        label: 'Potential equal-high liquidity'
      });
    }

    for (const pool of equalLevels.allEqualLows) {
      levels.push({
        type: 'SUPPORT',
        price: pool.price,
        label: 'Potential equal-low liquidity'
      });
    }

    for (const fvg of fvgs.filter(
      item => item.status !== 'FULLY_MITIGATED'
    )) {
      levels.push({
        type: 'OTHER',
        price: fvg.midpoint,
        label: `${fvg.type} FVG midpoint (${fvg.status})`
      });
    }

    if (orderBlock) {
      levels.push({
        type: orderBlock.type === 'BULLISH' ? 'SUPPORT' : 'RESISTANCE',
        price: orderBlock.midpoint,
        label: `${orderBlock.type} order-block candidate midpoint`
      });
    }

    if (
      ['BOS', 'CHOCH'].includes(breakResult.event) &&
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
    swings,
    orderBlock
  ) {
    const invalidation = [];

    if (breakResult.direction === 'BULLISH') {
      const latestLow = swings.lows.at(-1);

      if (latestLow) {
        invalidation.push({
          description:
            'A completed candle close below the latest confirmed structural swing low weakens the bullish interpretation.',
          price: roundPrice(latestLow.price)
        });
      }
    } else if (breakResult.direction === 'BEARISH') {
      const latestHigh = swings.highs.at(-1);

      if (latestHigh) {
        invalidation.push({
          description:
            'A completed candle close above the latest confirmed structural swing high weakens the bearish interpretation.',
          price: roundPrice(latestHigh.price)
        });
      }
    } else if (structure.direction !== 'NEUTRAL') {
      invalidation.push({
        description:
          'A confirmed close through the opposing structural swing requires reassessment of the current structure.'
      });
    }

    if (orderBlock) {
      invalidation.push({
        description:
          `A completed candle close through the far boundary of the ${orderBlock.type.toLowerCase()} order-block candidate invalidates that candidate.`,
        price: orderBlock.type === 'BULLISH'
          ? orderBlock.lower
          : orderBlock.upper
      });
    }

    return invalidation;
  }

  function getAnnotationMetadata(conceptId, status) {
    const isStructureBreak =
      conceptId === 'SMC_BOS' ||
      conceptId === 'SMC_CHOCH';

    const isLiquiditySweep =
      conceptId === 'SMC_BUY_SIDE_SWEEP' ||
      conceptId === 'SMC_SELL_SIDE_SWEEP';

    const isFvg = conceptId === 'SMC_FVG';

    let importance = 'LOW';

    if (isStructureBreak || isLiquiditySweep) {
      importance = 'HIGH';
    } else if (
      isFvg &&
      ['DETECTED', 'PARTIALLY_MITIGATED'].includes(status)
    ) {
      importance = 'MEDIUM';
    } else if (
      conceptId === 'SMC_EQUAL_HIGHS' ||
      conceptId === 'SMC_EQUAL_LOWS'
    ) {
      importance = 'MEDIUM';
    }

    return {
      importance,
      lifecycle: status,
      setup_ids: [],
      setup_relevance: 'NONE',
      display: {
        visible_by_default: false,
        setup_relevance: 'NONE'
      }
    };
  }

  function annotationBase(
    context,
    id,
    conceptId,
    label,
    geometry,
    direction,
    status,
    coordinates,
    evidenceIds,
    summary,
    detectionReason,
    invalidationReason = null
  ) {
    return {
      ...getAnnotationMetadata(conceptId, status),
      annotation_id: id,
      concept_id: conceptId,
      label,
      symbol: context.symbol,
      timeframe: context.timeframe,
      geometry,
      direction,
      status,
      coordinates,
      strategy_ids: [MODULE_NAME],
      evidence_ids: evidenceIds,
      explanation: {
        summary,
        detection_reason: detectionReason,
        invalidation_reason: invalidationReason
      },
      created_at: null,
      updated_at: null
    };
  }

  function buildAnnotations(
    context,
    swings,
    equalLevels,
    liquidity,
    breakResult,
    fvgs,
    orderBlock,
    setups = []
  ) {
    const annotations = [];

    const add = item => {
      if (item && annotations.length < CONFIG.maximumAnnotations) {
        const relatedSetups = setups.filter(setup =>
          Array.isArray(setup.evidence_ids) &&
          Array.isArray(item.evidence_ids) &&
          item.evidence_ids.some(id => setup.evidence_ids.includes(id))
        );
        item.setup_ids = relatedSetups.map(setup => setup.setup_id);
        const isPrimaryEvidence = relatedSetups.some(setup =>
          Array.isArray(setup.primary_evidence_ids) &&
          item.evidence_ids.some(id => setup.primary_evidence_ids.includes(id))
        );
        item.setup_relevance = !relatedSetups.length
          ? 'NONE'
          : isPrimaryEvidence
            ? 'PRIMARY'
            : 'SUPPORTING';
        if (item.display) {
          item.display.setup_relevance = item.setup_relevance;
        }
        annotations.push(item);
      }
    };

    for (const swing of swings.highs.slice(-8)) {
      add(annotationBase(
        context,
        stableId('SMC_SWING_HIGH', context.symbol, context.timeframe, swing.time),
        'SMC_SWING_HIGH',
        'Swing High',
        'LINE',
        'BEARISH',
        'DETECTED',
        {
          start_time: swing.time,
          price: roundPrice(swing.price)
        },
        ['SMC_MARKET_STRUCTURE'],
        'Confirmed local swing high.',
        [
          'The high exceeded the configured neighbouring candle highs.',
          'Right-side candles confirmed the pivot.'
        ]
      ));
    }

    for (const swing of swings.lows.slice(-8)) {
      add(annotationBase(
        context,
        stableId('SMC_SWING_LOW', context.symbol, context.timeframe, swing.time),
        'SMC_SWING_LOW',
        'Swing Low',
        'LINE',
        'BULLISH',
        'DETECTED',
        {
          start_time: swing.time,
          price: roundPrice(swing.price)
        },
        ['SMC_MARKET_STRUCTURE'],
        'Confirmed local swing low.',
        [
          'The low exceeded the configured neighbouring candle lows.',
          'Right-side candles confirmed the pivot.'
        ]
      ));

    }

    for (const pool of equalLevels.allEqualHighs) {
      add(annotationBase(
           context,
        stableId('SMC_EQH', context.symbol, context.timeframe, pool.lastTime),
        'SMC_EQUAL_HIGHS',
        'Equal Highs',
        'LINE',
        'NEUTRAL',
        'CANDIDATE',
        {
          start_time: pool.firstTime,
          end_time: pool.lastTime,
          price: pool.price
        },
        ['SMC_EQUAL_HIGHS'],
        `Potential buy-side liquidity cluster near ${pool.price}.`,
        [
          `${pool.touches} confirmed swing highs fall within ${pool.tolerance} price tolerance.`
        ],
        'A sustained close above the cluster removes its current equal-high interpretation.'
      ));
    }

    for (const pool of equalLevels.allEqualLows) {
      add(annotationBase(
        context,
        stableId('SMC_EQL', context.symbol, context.timeframe, pool.lastTime),
        'SMC_EQUAL_LOWS',
        'Equal Lows',
        'LINE',
        'NEUTRAL',
        'CANDIDATE',
        {
          start_time: pool.firstTime,
          end_time: pool.lastTime,
          price: pool.price
        },
        ['SMC_EQUAL_LOWS'],
        `Potential sell-side liquidity cluster near ${pool.price}.`,
        [
          `${pool.touches} confirmed swing lows fall within ${pool.tolerance} price tolerance.`
        ],
        'A sustained close below the cluster removes its current equal-low interpretation.'
      ));
    }

    if (liquidity.sweptHigh || liquidity.sweptEqualHighs) {
      const price = liquidity.equalHighLevel || liquidity.highLevel;

      add(annotationBase(
        context,
        stableId('SMC_BSL_SWEEP', context.symbol, context.timeframe, liquidity.time),
        'SMC_BUY_SIDE_SWEEP',
        'Buy-side Sweep',
        'MARKER',
        'BEARISH',
        'QUALIFIED',
        {
          time: liquidity.time,
          price: roundPrice(price)
        },
        ['SMC_BUY_SIDE_LIQUIDITY_SWEEP'],
        'Price traded above a prior high and closed back below it.',
        [
          'The completed candle high exceeded the reference high.',
          'The completed candle close returned below the reference high.'
        ]
      ));
    }

    if (liquidity.sweptLow || liquidity.sweptEqualLows) {
      const price = liquidity.equalLowLevel || liquidity.lowLevel;

      add(annotationBase(
        context,
        stableId('SMC_SSL_SWEEP', context.symbol, context.timeframe, liquidity.time),
        'SMC_SELL_SIDE_SWEEP',
        'Sell-side Sweep',
        'MARKER',
        'BULLISH',
        'QUALIFIED',
        {
          time: liquidity.time,
          price: roundPrice(price)
        },
        ['SMC_SELL_SIDE_LIQUIDITY_SWEEP'],
        'Price traded below a prior low and closed back above it.',
        [
          'The completed candle low exceeded the reference low.',
          'The completed candle close returned above the reference low.'
        ]
      ));
    }

    if (['BOS', 'CHOCH'].includes(breakResult.event)) {
      add(annotationBase(
        context,
        stableId(
          `SMC_${breakResult.event}`,
          context.symbol,
          context.timeframe,
          breakResult.time
        ),
        `SMC_${breakResult.event}`,
        breakResult.event,
        'MARKER',
        breakResult.direction,
        'QUALIFIED',
        {
          time: breakResult.time,
          price: roundPrice(breakResult.level)
        },
        [`SMC_${breakResult.event}`],
        `${breakResult.event} confirmed on the analysed timeframe only.`,
        [
          breakResult.reason,
          'A candle body close crossed the confirmed swing level.'
        ],
        'A later close back through the broken level may invalidate the immediate break interpretation.'
      ));
    }

    for (const fvg of fvgs) {
      const status =
        fvg.status === 'FULLY_MITIGATED'
          ? 'FULLY_MITIGATED'
          : fvg.status === 'MIDPOINT_REACHED'
            ? 'MIDPOINT_REACHED'
            : fvg.status === 'PARTIALLY_MITIGATED'
              ? 'PARTIALLY_MITIGATED'
              : 'DETECTED';

      add(annotationBase(
        context,
        stableId(
          `SMC_${fvg.type}_FVG`,
          context.symbol,
          context.timeframe,
          fvg.time
        ),
        'SMC_FVG',
        `${fvg.type} FVG`,
                'ZONE',
        fvg.type,
        status,
        {
          start_time: fvg.time,
          upper_price: fvg.upper,
          lower_price: fvg.lower
        },
        [`SMC_${fvg.type}_FVG_${fvg.status}`],
        `${fvg.type} three-candle imbalance; lifecycle is ${fvg.status.toLowerCase().replaceAll('_', ' ')}.`,
        [
          'The third candle left a gap between the first candle extreme and the third candle opposite extreme.',
          'Mitigation is measured by penetration through the zone, including its midpoint and far boundary.'
        ],
        fvg.status === 'FULLY_MITIGATED'
          ? 'The gap has been fully filled by a later candle.'
          : null
      ));
    }

    if (orderBlock) {
      add(annotationBase(
        context,
        stableId(
          `SMC_${orderBlock.type}_OB`,
          context.symbol,
          context.timeframe,
          orderBlock.time
        ),
        'SMC_ORDER_BLOCK_CANDIDATE',
        `${orderBlock.type} OB Candidate`,
        'ZONE',
        orderBlock.type,
        'CANDIDATE',
        {
          start_time: orderBlock.time,
          upper_price: orderBlock.upper,
          lower_price: orderBlock.lower
        },
        [`SMC_${orderBlock.type}_ORDER_BLOCK_CANDIDATE`],
        'Candidate only: local liquidity, displacement and structure conditions are present; HTF supply/demand alignment is unknown.',
        [
          orderBlock.reason,
          'The reference material distinguishes a genuine order block from an arbitrary last opposite-colour candle.'
        ],
        'A completed candle close through the far boundary invalidates this candidate.'
      ));
    }

    return annotations;
  }

  function buildSetups(
    context,
    breakResult,
    liquidity,
    fvgs,
    orderBlock,
    swings,
    structure
  ) {
    const direction =
      ['BOS', 'CHOCH'].includes(breakResult.event)
        ? breakResult.direction
        : (liquidity.sweptLow || liquidity.sweptEqualLows)
          ? 'BULLISH'
          : (liquidity.sweptHigh || liquidity.sweptEqualHighs)
            ? 'BEARISH'
            : 'NEUTRAL';

    if (direction === 'NEUTRAL') return [];

    const evidenceIds = [];
    const primaryEvidenceIds = [];

    if (
      structure &&
      structure.direction === direction &&
      ['BULLISH', 'BEARISH'].includes(direction)
    ) {
      evidenceIds.push('SMC_MARKET_STRUCTURE');
    }

    if (['BOS', 'CHOCH'].includes(breakResult.event)) {
      const evidenceId = `SMC_${breakResult.event}`;
      evidenceIds.push(evidenceId);
      primaryEvidenceIds.push(evidenceId);
    }

    if (
      direction === 'BULLISH' &&
      (liquidity.sweptLow || liquidity.sweptEqualLows)
    ) {
      evidenceIds.push('SMC_SELL_SIDE_LIQUIDITY_SWEEP');
      primaryEvidenceIds.push('SMC_SELL_SIDE_LIQUIDITY_SWEEP');
    }

    if (
      direction === 'BEARISH' &&
      (liquidity.sweptHigh || liquidity.sweptEqualHighs)
    ) {
      evidenceIds.push('SMC_BUY_SIDE_LIQUIDITY_SWEEP');
      primaryEvidenceIds.push('SMC_BUY_SIDE_LIQUIDITY_SWEEP');
    }

    if (orderBlock && orderBlock.type === direction) {
      evidenceIds.push(`SMC_${direction}_ORDER_BLOCK_CANDIDATE`);
    }

    const alignedFvg = fvgs.find(
      item =>
        item.type === direction &&
        item.status !== 'FULLY_MITIGATED'
    );

    if (alignedFvg) {
      evidenceIds.push(`SMC_${direction}_FVG_${alignedFvg.status}`);
    }

    if (evidenceIds.length === 0) return [];

    const invalidation = [];

    if (direction === 'BULLISH' && swings.lows.length) {
      invalidation.push(
        `A completed candle close below ${roundPrice(swings.lows.at(-1).price)} weakens this bullish structure.`
      );
    } else if (direction === 'BEARISH' && swings.highs.length) {
      invalidation.push(
        `A completed candle close above ${roundPrice(swings.highs.at(-1).price)} weakens this bearish structure.`
      );
    }

    invalidation.push(
      'The setup expires if its originating liquidity/structure event is no longer relevant.'
    );

    return [{
      setup_id: stableId(
        'SMC_FORMING',
        context.symbol,
        context.timeframe,
        breakResult.time || liquidity.time
      ),
      direction,
      status: 'FORMING',
      timeframe: context.timeframe,

      conditions: {
        required: [
          'Confirm higher-timeframe structure and a relevant higher-timeframe supply/demand point of interest.',
          'Check whether the local liquidity event occurs at or within the higher-timeframe point of interest.',
          'Wait for a valid lower-timeframe reaction and entry confirmation.'
        ],

        passed: evidenceIds,

        failed: [],

        unknown: [
          'Higher-timeframe candles and point-of-interest data are not supplied to this module.',
          'Premium/discount position relative to the higher-timeframe dealing range is unknown.',
          'No confirmed entry trigger or execution-risk validation is available.'
        ]
      },

      entry: {
        status: 'NOT_READY'
      },

      invalidation,

      evidence_ids: evidenceIds,
      primary_evidence_ids: primaryEvidenceIds,

      supporting_concepts: [
        'SMC liquidity',
        'SMC market structure',
        ...(alignedFvg ? ['SMC fair value gap'] : []),
        ...(orderBlock ? ['SMC order-block candidate'] : [])
      ]
    }];
  }

  function analyse(context) {
    if (
      !context ||
      context.symbol !== 'EURUSD' ||
      !Array.isArray(context.bars)
    ) {
      return {
        notes: ['SMC analysis requires validated EURUSD candle data.']
      };
    }

    const validation = validateBars(context.bars);

    if (!validation.valid) {
      return { notes: [validation.reason] };
    }

    // The last item is the currently forming candle; it is not analysed.
    const completedBars = context.bars.slice(0, -1);

    if (completedBars.length < CONFIG.minimumCandles - 1) {
      return {
        notes: ['Insufficient completed candles for SMC analysis.']
      };
    }

    const analysisBars = completedBars.slice(
      -Math.max(
        CONFIG.structureLookback,
        CONFIG.minimumCandles - 1
      )
    );

    const atr = calculateATR(analysisBars);

    const swings = findSwingPoints(analysisBars);

    const structure = classifyStructure(swings);

    const breakResult = detectStructureBreak(
      analysisBars,
      swings,
      structure
    );

    const equalLevels = detectEqualLevels(swings, atr);

    const liquidity = detectLiquiditySweep(
      analysisBars,
      swings,
      equalLevels
    );

    const recentLiquidity = detectRecentLiquidityContext(
      analysisBars,
      swings,
      equalLevels
    );

    const orderBlockLiquidity = {
      ...liquidity,
      ...recentLiquidity
    };

    const fvgs = detectFairValueGaps(analysisBars);

    const displacement = detectDisplacement(
      analysisBars,
      atr
    );

    const orderBlock = detectOrderBlock(
      analysisBars,
      breakResult,
      orderBlockLiquidity,
      displacement
    );

    const evidence = buildEvidence(
      structure,
      breakResult,
      liquidity,
      equalLevels,
      fvgs,
      orderBlock,
      displacement
    );

    const levels = buildLevels(
      swings,
      equalLevels,
      fvgs,
      orderBlock,
      breakResult
    );

    const invalidation = buildInvalidation(
      structure,
      breakResult,
      swings,
      orderBlock
    );

    const setups = buildSetups(
      context,
      breakResult,
      liquidity,
      fvgs,
      orderBlock,
      swings,
      structure
    );

    const annotations = buildAnnotations(
      context,
      swings,
      equalLevels,
      liquidity,
      breakResult,
      fvgs,
      orderBlock,
      setups
    );

    const notes = [
      `SMC v${VERSION} analysed ${analysisBars.length} completed candles on ${context.timeframe}.`,

      `Confirmed swing highs: ${swings.highs.length}; confirmed swing lows: ${swings.lows.length}.`,

      `Same-timeframe structure: ${structure.structure}.`,

      `Latest structure event: ${breakResult.event}.`,

      `Liquidity sweep: ${liquidity.sweptHigh || liquidity.sweptEqualHighs ? 'buy-side' : liquidity.sweptLow || liquidity.sweptEqualLows ? 'sell-side' : 'none detected'}.`,

      `Equal-high clusters: ${equalLevels.allEqualHighs.length}; equal-low clusters: ${equalLevels.allEqualLows.length}.`,

      `FVGs tracked: ${fvgs.length}; fully mitigated: ${fvgs.filter(item => item.status === 'FULLY_MITIGATED').length}.`,

      `Order-block candidate: ${orderBlock ? orderBlock.type : 'none'}.`,

      'Higher-timeframe structure, supply/demand POIs and premium/discount are UNKNOWN because separate higher-timeframe data is not supplied.',

      'A local CHoCH is not confirmation of a higher-timeframe trend reversal.',

      'SMC order blocks are price-action candidates; actual institutional orders are not observable from retail OHLC candles.',

      'Trendline liquidity, inducement, breaker blocks and strong/weak swing grading are not asserted without additional validated context.',

      'A concept annotation is not a qualified trade. Any returned setup remains FORMING with entry NOT_READY.',

      'Back-test and forward-test all methodology rules before considering live execution.'
    ];

    return {
      evidence,
      levels,
      invalidation,
      setups,
      annotations,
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
        reason: error.message || 'SMC registration failed.'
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
    detectRecentLiquidityContext,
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
