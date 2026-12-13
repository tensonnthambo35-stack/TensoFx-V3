/*
 * TensoFX V4 — Live Candlestick Chart Engine
 * Reads verified MT5 candle history from the TensoFX Worker.
 * This module is read-only: it never places broker orders.
 */

(() => {
  'use strict';

  const CANDLES_API =
    'https://tensofx-v4.tensonnthambo35.workers.dev/api/candles';

  const REFRESH_INTERVAL = 15000;
  const DEFAULT_LIMIT = 250;
  const FRESHNESS_LIMIT_SECONDS = 180;

  const TIMEFRAME_MAP = {
    '15m': 'M15',
    '1H': 'H1',
    '4H': 'H4',
    '1D': 'D1'
  };

  const chartTitle = document.getElementById('chartPair');
  const chartPanel = chartTitle?.closest('.panel');
  const chartHost = chartPanel?.querySelector('.chart-placeholder');
  const timeframeBar = chartPanel?.querySelector('.timeframes');
  const statusTag = chartPanel?.querySelector('.panel-heading .tag');

  if (!chartTitle || !chartHost || !timeframeBar) {
    console.warn('TensoFX chart workspace was not found.');
    return;
  }

  let selectedTimeframe = '15m';
  let currentSymbol = readSelectedSymbol();
  let candles = [];
  let hoverIndex = -1;
  let requestNumber = 0;
  let resizeObserver = null;

  const style = document.createElement('style');
  style.textContent = `
    .chart-placeholder {
      position: relative;
      overflow: hidden;
      min-height: 210px;
      touch-action: pan-y;
    }

    #tensofxCandleCanvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    .tensofx-chart-message {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 7px;
      padding: 18px;
      text-align: center;
      background: rgba(7, 13, 24, 0.88);
      color: #dce4ef;
      z-index: 2;
    }

    .tensofx-chart-message strong {
      font-size: 12px;
    }

    .tensofx-chart-message small {
      max-width: 270px;
      color: #91a0b6;
      font-size: 9px;
      line-height: 1.5;
    }

    .tensofx-chart-message[hidden] {
      display: none;
    }

    .tensofx-chart-info {
      position: absolute;
      z-index: 1;
      top: 7px;
      left: 9px;
      right: 60px;
      overflow: hidden;
      color: #b9c7d8;
      font-size: 9px;
      white-space: nowrap;
      pointer-events: none;
      text-shadow: 0 1px 3px #070d18;
    }

    .tensofx-chart-info .up {
      color: #54c99a;
    }

    .tensofx-chart-info .down {
      color: #e77979;
    }
  `;
  document.head.appendChild(style);

  chartHost.innerHTML = `
    <canvas
      id="tensofxCandleCanvas"
      aria-label="MT5 candlestick chart"
      role="img">
    </canvas>

    <div class="tensofx-chart-info" id="tensofxChartInfo">
      Waiting for verified candle data…
    </div>

    <div class="tensofx-chart-message" id="tensofxChartMessage">
      <strong>Loading MT5 candles</strong>
      <small>Retrieving broker candle history. No sample prices are used.</small>
    </div>
  `;

  const canvas = document.getElementById('tensofxCandleCanvas');
  const context = canvas.getContext('2d');
  const message = document.getElementById('tensofxChartMessage');
  const info = document.getElementById('tensofxChartInfo');

  function readSelectedSymbol() {
    const text = chartTitle.textContent.trim();
    const match = text.match(/^([A-Z0-9._-]+)/);
    return match ? match[1] : 'EURUSD';
  }

  function setStatus(label) {
    if (statusTag) {
      statusTag.textContent = label;
    }
  }

  function showMessage(title, description) {
    message.hidden = false;
    message.innerHTML = `
      <strong>${escapeHTML(title)}</strong>
      <small>${escapeHTML(description)}</small>
    `;
  }

  function hideMessage() {
    message.hidden = true;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function validCandle(bar) {
    if (!bar || typeof bar !== 'object') return false;

    const fields = [
      'time',
      'open',
      'high',
      'low',
      'close'
    ];

    if (!fields.every(field => Number.isFinite(Number(bar[field])))) {
      return false;
    }

    return (
      Number(bar.time) > 0 &&
      Number(bar.open) > 0 &&
      Number(bar.high) > 0 &&
      Number(bar.low) > 0 &&
      Number(bar.close) > 0 &&
      Number(bar.high) >= Number(bar.low) &&
      Number(bar.high) >= Number(bar.open) &&
      Number(bar.high) >= Number(bar.close) &&
      Number(bar.low) <= Number(bar.open) &&
      Number(bar.low) <= Number(bar.close)
    );
  }

  async function loadCandles() {
    const thisRequest = ++requestNumber;
    currentSymbol = readSelectedSymbol();

    const apiTimeframe = TIMEFRAME_MAP[selectedTimeframe];

    if (!apiTimeframe) {
      setStatus('UNSUPPORTED');
      showMessage(
        'Timeframe unavailable',
        'This timeframe is not currently supplied by the MT5 bridge.'
      );
      return;
    }

    setStatus('LOADING');

    if (!candles.length) {
      showMessage(
        'Loading MT5 candles',
        'Retrieving verified broker history. No sample prices are used.'
      );
    }

    const query = new URLSearchParams({
      symbol: currentSymbol,
      timeframe: apiTimeframe,
      limit: String(DEFAULT_LIMIT)
    });

    try {
      const response = await fetch(
        `${CANDLES_API}?${query.toString()}`,
        {
          method: 'GET',
          cache: 'no-store'
        }
      );

      if (!response.ok) {
        throw new Error(`Candle API returned HTTP ${response.status}`);
      }

      const result = await response.json();

      if (thisRequest !== requestNumber) return;

      if (result.status === 'waiting' || !Array.isArray(result.bars)) {
        candles = [];
        drawChart();

        setStatus('WAITING');
        showMessage(
          'No candle history yet',
          `${currentSymbol} ${apiTimeframe}: the Worker has not received candle rows for this pair and timeframe.`
        );

        info.textContent = 'No verified candles available.';
        return;
      }

      const validBars = result.bars
        .filter(validCandle)
        .map(bar => ({
          time: Number(bar.time),
          open: Number(bar.open),
          high: Number(bar.high),
          low: Number(bar.low),
          close: Number(bar.close),
          tick_volume: Number(bar.tick_volume || 0)
        }))
        .sort((a, b) => a.time - b.time);

      if (!validBars.length) {
        candles = [];
        drawChart();

        setStatus('INVALID DATA');
        showMessage(
          'Candle data could not be validated',
          'The API response contained no usable OHLC candles.'
        );

        info.textContent = 'Invalid candle response.';
        return;
      }

      candles = validBars;
      drawChart();
      hideMessage();

      const receivedTime = Date.parse(result.received_at);
      const ageSeconds = Number.isFinite(receivedTime)
        ? Math.max(0, (Date.now() - receivedTime) / 1000)
        : Infinity;

      if (ageSeconds <= FRESHNESS_LIMIT_SECONDS) {
        setStatus('FRESH HISTORY');
      } else {
        setStatus('STALE HISTORY');
      }

      const ageLabel = Number.isFinite(ageSeconds)
        ? `${Math.floor(ageSeconds)} sec ago`
        : 'unknown time';

      info.textContent =
        `${currentSymbol} · ${apiTimeframe} · ` +
        `${candles.length} candles · Updated ${ageLabel}`;

    } catch (error) {
      if (thisRequest !== requestNumber) return;

      console.error('TensoFX candle retrieval failed:', error);

      setStatus('API ERROR');

      if (!candles.length) {
        showMessage(
          'Could not retrieve candle history',
          'Check the internet connection and TensoFX Worker availability.'
        );
      }

      info.textContent = 'Candle service unavailable.';
    }
  }

  function formatPrice(value, digits) {
    return Number(value).toFixed(digits);
  }

  function formatTime(timestamp) {
    return new Date(timestamp * 1000).toLocaleDateString(
      undefined,
      { month: 'short', day: 'numeric' }
    );
  }

  function drawChart() {
    const width = chartHost.clientWidth;
    const height = chartHost.clientHeight;

    if (!width || !height || !context) return;

    const ratio = Math.max(1, window.devicePixelRatio || 1);

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    context.fillStyle = '#0a1422';
    context.fillRect(0, 0, width, height);

    if (!candles.length) return;

    const visible = candles.slice(-100);
    const digits = currentSymbol.includes('JPY') ? 3 : 5;

    const left = 9;
    const right = 59;
    const top = 23;
    const bottom = height - 30;
    const volumeHeight = Math.min(28, height * 0.13);
    const candleBottom = bottom - volumeHeight;
    const plotWidth = Math.max(20, width - left - right);
    const plotHeight = Math.max(40, candleBottom - top);

    let minPrice = Math.min(...visible.map(bar => bar.low));
    let maxPrice = Math.max(...visible.map(bar => bar.high));

    if (maxPrice === minPrice) {
      const adjustment = Math.max(maxPrice * 0.0005, 0.00001);
      maxPrice += adjustment;
      minPrice -= adjustment;
    }

    const padding = (maxPrice - minPrice) * 0.08;
    minPrice -= padding;
    maxPrice += padding;

    const priceRange = maxPrice - minPrice;
    const priceY = price =>
      top + ((maxPrice - price) / priceRange) * plotHeight;

    // Horizontal price grid and labels.
    context.font = '9px system-ui';
    context.textAlign = 'left';
    context.textBaseline = 'middle';

    for (let i = 0; i <= 4; i++) {
      const y = top + (plotHeight / 4) * i;
      const price = maxPrice - (priceRange / 4) * i;

      context.beginPath();
      context.strokeStyle = '#26354a';
      context.lineWidth = 1;
      context.moveTo(left, y);
      context.lineTo(width - right + 3, y);
      context.stroke();

      context.fillStyle = '#91a0b6';
      context.fillText(
        formatPrice(price, digits),
        width - right + 8,
        y
      );
    }

    // Candlesticks and volume bars.
    const slotWidth = plotWidth / visible.length;
    const bodyWidth = Math.max(2, Math.min(10, slotWidth * 0.62));
    const maxVolume = Math.max(
      1,
      ...visible.map(bar => bar.tick_volume)
    );

    visible.forEach((bar, index) => {
      const x = left + slotWidth * index + slotWidth / 2;
      const bullish = bar.close >= bar.open;
      const colour = bullish ? '#54c99a' : '#e77979';

      const highY = priceY(bar.high);
      const lowY = priceY(bar.low);
      const openY = priceY(bar.open);
      const closeY = priceY(bar.close);

      // Wick.
      context.beginPath();
      context.strokeStyle = colour;
      context.lineWidth = 1;
      context.moveTo(x, highY);
      context.lineTo(x, lowY);
      context.stroke();

      // Candle body.
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(1, Math.abs(closeY - openY));

      context.fillStyle = colour;
      context.fillRect(
        x - bodyWidth / 2,
        bodyTop,
        bodyWidth,
        bodyHeight
      );

      // Volume.
      const volumeBarHeight =
        (bar.tick_volume / maxVolume) * volumeHeight;

      context.globalAlpha = 0.45;
      context.fillStyle = colour;
      context.fillRect(
        x - bodyWidth / 2,
        bottom - volumeBarHeight,
        bodyWidth,
        volumeBarHeight
      );
      context.globalAlpha = 1;
    });

    // Latest close price.
    const latest = visible[visible.length - 1];
    const latestY = priceY(latest.close);

    context.save();
    context.setLineDash([4, 4]);
    context.strokeStyle = '#e5b84f';
    context.beginPath();
    context.moveTo(left, latestY);
    context.lineTo(width - right + 3, latestY);
    context.stroke();
    context.restore();

    context.fillStyle = '#e5b84f';
    context.fillRect(
      width - right + 5,
      latestY - 8,
      right - 7,
      16
    );

    context.fillStyle = '#17150f';
    context.font = 'bold 9px system-ui';
    context.textAlign = 'center';
    context.fillText(
      formatPrice(latest.close, digits),
      width - right / 2 + 1,
      latestY
    );

    // Time labels.
    context.fillStyle = '#91a0b6';
    context.font = '9px system-ui';
    context.textAlign = 'center';

    const labelIndexes = [
      0,
      Math.floor((visible.length - 1) / 2),
      visible.length - 1
    ];

    labelIndexes.forEach(index => {
      const x = left + slotWidth * index + slotWidth / 2;
      context.fillText(
        formatTime(visible[index].time),
        x,
        height - 10
      );
    });

    // Selected candle crosshair.
    if (hoverIndex >= 0 && hoverIndex < visible.length) {
      const bar = visible[hoverIndex];
      const x = left + slotWidth * hoverIndex + slotWidth / 2;

      context.save();
      context.setLineDash([3, 3]);
      context.strokeStyle = '#dce4ef88';
      context.beginPath();
      context.moveTo(x, top);
      context.lineTo(x, bottom);
      context.stroke();
      context.restore();

      info.textContent =
        `O ${formatPrice(bar.open, digits)}  ` +
        `H ${formatPrice(bar.high, digits)}  ` +
        `L ${formatPrice(bar.low, digits)}  ` +
        `C ${formatPrice(bar.close, digits)}`;
    } else {
      info.textContent =
        `${currentSymbol} · ${TIMEFRAME_MAP[selectedTimeframe]} · ` +
        `${candles.length} candles`;
    }
  }

  timeframeBar.querySelectorAll('button').forEach(button => {
    const label = button.textContent.trim();

    button.addEventListener('click', () => {
      if (!TIMEFRAME_MAP[label]) return;

      selectedTimeframe = label;

      timeframeBar.querySelectorAll('button').forEach(item => {
        item.classList.toggle('selected', item === button);
      });

      candles = [];
      hoverIndex = -1;
      drawChart();
      loadCandles();
    });
  });

  // Detect instrument changes made by the Markets list.
  const titleObserver = new MutationObserver(() => {
    const newSymbol = readSelectedSymbol();

    if (newSymbol !== currentSymbol) {
      currentSymbol = newSymbol;
      candles = [];
      hoverIndex = -1;
      drawChart();
      loadCandles();
    }
  });

  titleObserver.observe(chartTitle, {
    childList: true,
    characterData: true,
    subtree: true
  });

  // Display OHLC details when a candle is selected.
  canvas.addEventListener('pointermove', event => {
    if (!candles.length) return;

    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;

    const visibleCount = Math.min(100, candles.length);
    const visible = candles.slice(-visibleCount);

    const left = 9;
    const right = 59;
    const slotWidth = (bounds.width - left - right) / visible.length;

    const index = Math.floor((x - left) / slotWidth);

    hoverIndex = index >= 0 && index < visible.length
      ? index
      : -1;

    drawChart();
  });

  canvas.addEventListener('pointerleave', () => {
    hoverIndex = -1;
    drawChart();
  });

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(drawChart);
    resizeObserver.observe(chartHost);
  } else {
    window.addEventListener('resize', drawChart);
  }

  // Initial selection and first history request.
  timeframeBar.querySelectorAll('button').forEach(button => {
    button.classList.toggle(
      'selected',
      button.textContent.trim() === selectedTimeframe
    );
  });

  loadCandles();
  window.setInterval(loadCandles, REFRESH_INTERVAL);

  console.info('TensoFX live chart engine initialised.');
})();
