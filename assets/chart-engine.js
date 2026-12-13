(() => {
  'use strict';
  const CANDLES_API =
    'https://tensofx-v4.tensonnthambo35.workers.dev/api/candles';
  const REFRESH_INTERVAL = 15000;
  const MARKET_DATA_API = 'https://tensofx-v4.tensonnthambo35.workers.dev/api/market-data';
  const LIVE_REFRESH_INTERVAL = 2000;
  const LIVE_TICK_MAX_AGE_SECONDS = 300;
  const LIVE_TICK_FUTURE_TOLERANCE_SECONDS = 60;
  const TIMEFRAME_SECONDS = { M5: 300, M15: 900, H1: 3600, H4: 14400, D1: 86400 };
  const DEFAULT_LIMIT = 250;
  const FRESHNESS_LIMIT_SECONDS = 180;
  const MIN_VISIBLE = 15;
  const MAX_VISIBLE = 250;
  const TIMEFRAME_MAP = {
    '5M': 'M5', '15M': 'M15', '1H': 'H1', '4H': 'H4', '1D': 'D1',
    M5: 'M5', M15: 'M15', H1: 'H1', H4: 'H4', D1: 'D1'
  };
  const TIMEFRAME_LABELS = {
    M5: '5m',
    M15: '15m',
    H1: '1h',
    H4: '4h',
    D1: '1D'
  };
  const AVAILABLE_PAIRS = [
    'EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD',
    'USDCAD', 'NZDUSD', 'EURJPY', 'GBPJPY', 'XAUUSD'
  ];
  const chartTitle = document.getElementById('chartPair');
  const chartPanel = chartTitle?.closest('.panel');
  const chartHost = chartPanel?.querySelector('.chart-placeholder');
  const timeframeBar = chartPanel?.querySelector('.timeframes');
  const statusTag = chartPanel?.querySelector('.panel-heading .tag');
  if (!chartTitle || !chartHost || !timeframeBar) {
    console.warn('TensoFX chart workspace was not found.');
    return;
  }
  let selectedTimeframe = 'M5';
  let currentSymbol = readSelectedSymbol();
  let candles = [];
  let requestNumber = 0;
  let visibleCount = 100;
  let endIndex = 0;
  let verticalOffset = 0;
  let annotations = [];
  let expanded = false;
  let refreshTimer = null;
  let liveRequestInFlight = false;
  let liveTick = null;
  let liveCandle = null;
  const style = document.createElement('style');
  style.textContent = `
    .chart-placeholder {
      position: relative;
      overflow: hidden;
      min-height: 250px;
      touch-action: none;
    }
    #tensofxCandleCanvas,
    #tensofxExpandedCanvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      touch-action: none;
      cursor: crosshair;
    }
    .tensofx-chart-info {
      position: absolute;
      z-index: 3;
      top: 7px;
      left: 9px;
      right: 9px;
      overflow: hidden;
      color: #b9c7d8;
      font-size: 10px;
      white-space: nowrap;
      pointer-events: none;
      text-shadow: 0 1px 3px #070d18;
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
      background: rgba(7, 13, 24, .9);
      color: #dce4ef;
      z-index: 4;
    }
    .tensofx-chart-message strong {
      font-size: 13px;
    }
    .tensofx-chart-message small {
      max-width: 280px;
      color: #91a0b6;
      font-size: 10px;
      line-height: 1.5;
    }
    .tensofx-chart-message[hidden] {
      display: none;
    }
    .tensofx-chart-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 8px 0;
    }
    .tensofx-chart-toolbar button,
    .tensofx-expanded-controls button,
    .tensofx-chart-toolbar select,
    .tensofx-expanded-controls select {
      border: 1px solid #304157;
      background: #142237;
      color: #dce4ef;
      padding: 7px 10px;
      border-radius: 6px;
      font-size: 11px;
      cursor: pointer;
    }
    .tensofx-chart-toolbar select,
    .tensofx-expanded-controls select {
      min-width: 112px;
      max-width: 145px;
      padding: 7px 9px;
      border: 1px solid #304157;
      border-radius: 6px;
      background: #142237;
      color: #e4edf7;
      font-size: 11px;
    }
    .tensofx-chart-toolbar button.selected,
    .tensofx-expanded-controls button.selected {
      background: #244a63;
      border-color: #54c99a;
      color: #fff;
    }
    .tensofx-chart-toolbar button:active,
    .tensofx-expanded-controls button:active {
      transform: scale(.97);
    }
    #tensofxExpandedView {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #07111e;
      color: #e4edf7;
      padding: 12px;
      box-sizing: border-box;
      flex-direction: column;
      gap: 10px;
    }
    #tensofxExpandedView.open {
      display: flex;
    }
    .tensofx-expanded-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .tensofx-expanded-heading strong {
      font-size: 15px;
    }
    .tensofx-expanded-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    #tensofxExpandedChart {
      position: relative;
      flex: 1;
      min-height: 0;
      border: 1px solid #26354a;
      border-radius: 9px;
      overflow: hidden;
      background: #0a1422;
    }
    #tensofxAnnotationDetails {
      display: none;
      max-height: 28%;
      overflow: auto;
      padding: 10px;
      border: 1px solid #304157;
      border-radius: 8px;
      background: #101d2e;
      font-size: 12px;
      line-height: 1.6;
    }
    #tensofxAnnotationDetails.open {
      display: block;
    }
    #tensofxAnnotationDetails strong {
      color: #54c99a;
    }
    .tensofx-chart-legend {
      color: #91a0b6;
      font-size: 10px;
      line-height: 1.5;
    }
    @media (max-width: 600px) {
      #tensofxExpandedView {
        padding: 7px;
      }
      .tensofx-expanded-heading strong {
        font-size: 13px;
      }
      .tensofx-chart-toolbar button,
      .tensofx-expanded-controls button {
        padding: 7px 8px;
      }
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
  const message = document.getElementById('tensofxChartMessage');
  const info = document.getElementById('tensofxChartInfo');
  const expandedView = document.createElement('div');
  expandedView.id = 'tensofxExpandedView';
  expandedView.innerHTML = `
    <div class="tensofx-expanded-heading">
      <strong id="tensofxExpandedTitle">EURUSD · 5m</strong>
      <button id="tensofxCloseExpanded" type="button">Close chart ✕</button>
    </div>
    <div class="tensofx-expanded-controls" id="tensofxExpandedControls">
      <select id="tensofxExpandedPairSelect" aria-label="Select chart pair">
        ${AVAILABLE_PAIRS.map(pair => `<option value="${pair}">${pair}</option>`).join('')}
      </select>
      <button type="button" data-action="timeframe" data-value="M5">5m</button>
      <button type="button" data-action="timeframe" data-value="M15">15m</button>
      <button type="button" data-action="timeframe" data-value="H1">1h</button>
      <button type="button" data-action="timeframe" data-value="H4">4h</button>
      <button type="button" data-action="timeframe" data-value="D1">1D</button>
      <button type="button" data-action="zoom-in">＋ Zoom</button>
      <button type="button" data-action="zoom-out">－ Zoom</button>
      <button type="button" data-action="reset">Reset</button>
    </div>
    <div id="tensofxExpandedChart">
      <canvas
        id="tensofxExpandedCanvas"
        aria-label="Expanded MT5 candlestick chart"
        role="img">
      </canvas>
    </div>
    <div class="tensofx-chart-legend">
      Pinch to zoom. Drag left/right to pan candle history and up/down to move the price scale.
      Select a marked annotation to inspect its details.
    </div>
    <div id="tensofxAnnotationDetails"></div>
  `;
  document.body.appendChild(expandedView);
  const expandedCanvas =
    document.getElementById('tensofxExpandedCanvas');
  const detailsPanel =
    document.getElementById('tensofxAnnotationDetails');
  function readSelectedSymbol() {
    const text = chartTitle.textContent.trim();
    const match = text.match(/^([A-Z0-9._-]+)/);
    return match ? match[1] : 'EURUSD';
  }
  function setStatus(label) {
    if (statusTag) statusTag.textContent = label;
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
    const fields = ['time', 'open', 'high', 'low', 'close'];
    if (!fields.every(field =>
      Number.isFinite(Number(bar[field]))
    )) return false;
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
  function getLiveTickForChart() {
    if (!liveTick || liveTick.symbol !== currentSymbol) return null;
    const ageSeconds = Date.now() / 1000 - liveTick.time;
    if (!Number.isFinite(ageSeconds) || ageSeconds < -LIVE_TICK_FUTURE_TOLERANCE_SECONDS || ageSeconds > LIVE_TICK_MAX_AGE_SECONDS) {
      liveTick = null;
      liveCandle = null;
      return null;
    }
    return liveTick;
  }
  async function loadLivePrice() {
    if (liveRequestInFlight) return;
    const requestedSymbol = readSelectedSymbol();
    if (requestedSymbol !== currentSymbol) return;
    liveRequestInFlight = true;
    try {
      const response = await fetch(MARKET_DATA_API, { method: 'GET', cache: 'no-store' });
      if (!response.ok) throw new Error('Market-data API returned HTTP ' + response.status);
      const result = await response.json();
      const snapshot = result && result.status === 'received' ? result.data : null;
      if (requestedSymbol !== currentSymbol || requestedSymbol !== readSelectedSymbol()) return;
      if (!snapshot || !Array.isArray(snapshot.prices)) {
        liveTick = null;
        liveCandle = null;
        drawAll();
        return;
      }
      const receivedTime = Date.parse(snapshot.received_at);
      const receivedAge = (Date.now() - receivedTime) / 1000;
      const price = snapshot.prices.find(item => item && String(item.symbol || '').toUpperCase() === requestedSymbol);
      const bid = Number(price && price.bid);
      const ask = Number(price && price.ask);
      const tickTime = Number(price && price.tick_time);
      const tickAge = Date.now() / 1000 - tickTime;
      const valid = Number.isFinite(receivedAge) &&
        receivedAge >= -LIVE_TICK_FUTURE_TOLERANCE_SECONDS && receivedAge <= 180 &&
        Number.isFinite(bid) && Number.isFinite(ask) && bid > 0 && ask >= bid &&
        Number.isFinite(tickTime) && tickTime > 0 &&
        tickAge >= -LIVE_TICK_FUTURE_TOLERANCE_SECONDS && tickAge <= LIVE_TICK_MAX_AGE_SECONDS;
      if (!valid) {
        liveTick = null;
        liveCandle = null;
        drawAll();
        return;
      }
      liveTick = { symbol: requestedSymbol, bid, ask, time: tickTime, receivedAt: snapshot.received_at };
      const latest = candles[candles.length - 1];
      const timeframeSeconds = TIMEFRAME_SECONDS[selectedTimeframe];
      if (latest && timeframeSeconds &&
          tickTime >= latest.time && tickTime < latest.time + timeframeSeconds) {
        if (
          liveCandle &&
          liveCandle.symbol === requestedSymbol &&
          liveCandle.timeframe === selectedTimeframe &&
          liveCandle.candleTime === latest.time
        ) {
          liveCandle.high = Math.max(liveCandle.high, bid, latest.high);
          liveCandle.low = Math.min(liveCandle.low, bid, latest.low);
          liveCandle.close = bid;
        } else {
          liveCandle = {
            symbol: requestedSymbol,
            timeframe: selectedTimeframe,
            candleTime: latest.time,
            high: Math.max(latest.high, bid),
            low: Math.min(latest.low, bid),
            close: bid
          };
        }
      } else {
        liveCandle = null;
      }
      drawAll();
      const digits = requestedSymbol.includes('JPY') ? 3 : 5;
      info.textContent = requestedSymbol + ' · ' + selectedTimeframe +
        ' · LIVE BID ' + formatPrice(bid, digits) + ' · ' + Math.floor(Math.max(0, tickAge)) + 's old';
    } catch (error) {
      console.warn('TensoFX live chart price retrieval failed:', error);
      if (!getLiveTickForChart()) {
        liveTick = null;
        liveCandle = null;
        drawAll();
      }
    } finally {
      liveRequestInFlight = false;
    }
  }
  async function loadCandles() {
    const thisRequest = ++requestNumber;
    const nextSymbol = readSelectedSymbol();
    if (nextSymbol !== currentSymbol) {
      liveTick = null;
      liveCandle = null;
    }
    currentSymbol = nextSymbol;
    const apiTimeframe = TIMEFRAME_MAP[selectedTimeframe];
    if (!apiTimeframe) {
      setStatus('UNSUPPORTED');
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
        { method: 'GET', cache: 'no-store' }
      );
      if (!response.ok) {
        throw new Error(`Candle API returned HTTP ${response.status}`);
      }
      const result = await response.json();
      if (thisRequest !== requestNumber) return;
      if (result.status === 'waiting' || !Array.isArray(result.bars)) {
        candles = [];
        endIndex = 0;
        drawAll();
        setStatus('WAITING');
        showMessage(
          'No candle history yet',
          `${currentSymbol} ${apiTimeframe}: no candle rows received for this pair and timeframe.`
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
        drawAll();
        setStatus('INVALID DATA');
        showMessage(
          'Candle data could not be validated',
          'The API response contained no usable OHLC candles.'
        );
        info.textContent = 'Invalid candle response.';
        return;
      }
      const wasAtLatest =
        endIndex === 0 || endIndex >= candles.length;
      candles = validBars;
      window.dispatchEvent(new CustomEvent('tensofx:candles-updated', {
        detail: {
          symbol: currentSymbol,
          timeframe: apiTimeframe,
          received_at: result.received_at,
          bars: result.bars
        }
      }));
      if (wasAtLatest) {
        endIndex = candles.length;
      } else {
        endIndex = Math.min(endIndex, candles.length);
      }
      visibleCount = Math.min(visibleCount, candles.length);
      drawAll();
      hideMessage();
      const receivedTime = Date.parse(result.received_at);
      const ageSeconds = Number.isFinite(receivedTime)
        ? Math.max(0, (Date.now() - receivedTime) / 1000)
        : Infinity;
      setStatus(
        ageSeconds <= FRESHNESS_LIMIT_SECONDS
          ? 'FRESH HISTORY'
          : 'STALE HISTORY'
      );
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
  function getVisibleCandles() {
    if (!candles.length) return [];
    const end = Math.max(
      1,
      Math.min(endIndex || candles.length, candles.length)
    );
    const start = Math.max(0, end - visibleCount);
    const visible = candles.slice(start, end);
    const tick = getLiveTickForChart();
    const activeLiveCandle = liveCandle;
    const latestStoredCandle = candles[candles.length - 1];
    if (
      tick &&
      activeLiveCandle &&
      activeLiveCandle.symbol === currentSymbol &&
      activeLiveCandle.timeframe === selectedTimeframe &&
      visible.length &&
      visible[visible.length - 1].time === latestStoredCandle.time &&
      activeLiveCandle.candleTime === latestStoredCandle.time
    ) {
      const lastIndex = visible.length - 1;
      visible[lastIndex] = {
        ...latestStoredCandle,
        close: activeLiveCandle.close,
        high: Math.max(latestStoredCandle.high, activeLiveCandle.high),
        low: Math.min(latestStoredCandle.low, activeLiveCandle.low)
      };
    }
    return visible;
  }
  function drawChart(targetCanvas) {
    const host = targetCanvas === expandedCanvas
      ? document.getElementById('tensofxExpandedChart')
      : chartHost;
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    const ratio = Math.max(1, window.devicePixelRatio || 1);
    targetCanvas.width = Math.round(width * ratio);
    targetCanvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0a1422';
    ctx.fillRect(0, 0, width, height);
    const visible = getVisibleCandles();
    if (!visible.length) return;
    const digits = currentSymbol.includes('JPY') ? 3 : 5;
    const left = 10;
    const right = 65;
    const top = 28;
    const bottom = height - 30;
    const volumeHeight = Math.min(35, height * 0.13);
    const candleBottom = bottom - volumeHeight;
    const plotWidth = Math.max(20, width - left - right);
    const plotHeight = Math.max(40, candleBottom - top);
    let minPrice = Math.min(...visible.map(bar => bar.low));
    let maxPrice = Math.max(...visible.map(bar => bar.high));
    const latestVisible = visible[visible.length - 1].time === candles[candles.length - 1].time;
    const liveTickForScale = latestVisible ? getLiveTickForChart() : null;
    if (liveTickForScale) {
      minPrice = Math.min(minPrice, liveTickForScale.bid);
      maxPrice = Math.max(maxPrice, liveTickForScale.bid);
    }
    annotations.forEach(item => {
      if (
        item.symbol &&
        item.symbol !== currentSymbol
      ) return;
      if (Number.isFinite(Number(item.price))) {
        minPrice = Math.min(minPrice, Number(item.price));
        maxPrice = Math.max(maxPrice, Number(item.price));
      }
      ['entry', 'stopLoss', 'takeProfit'].forEach(key => {
        if (Number.isFinite(Number(item[key]))) {
          minPrice = Math.min(minPrice, Number(item[key]));
          maxPrice = Math.max(maxPrice, Number(item[key]));
        }
      });
    });
    if (maxPrice === minPrice) {
      const adjustment = Math.max(maxPrice * 0.0005, 0.00001);
      maxPrice += adjustment;
      minPrice -= adjustment;
    }
    const padding = (maxPrice - minPrice) * 0.08;
    minPrice -= padding;
    maxPrice += padding;
    minPrice += verticalOffset;
    maxPrice += verticalOffset;
    const priceRange = maxPrice - minPrice;
    const priceY = price =>
      top + ((maxPrice - price) / priceRange) * plotHeight;
    ctx.font = '9px system-ui';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = top + (plotHeight / 4) * i;
      const price = maxPrice - (priceRange / 4) * i;
      ctx.beginPath();
      ctx.strokeStyle = '#26354a';
      ctx.lineWidth = 1;
      ctx.moveTo(left, y);
      ctx.lineTo(width - right + 3, y);
      ctx.stroke();
      ctx.fillStyle = '#91a0b6';
      ctx.fillText(
        formatPrice(price, digits),
        width - right + 7,
        y
      );
    }
    const slotWidth = plotWidth / visible.length;
    const bodyWidth = Math.max(2, Math.min(12, slotWidth * 0.62));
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
      ctx.beginPath();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1;
      ctx.moveTo(x, highY);
      ctx.lineTo(x, lowY);
      ctx.stroke();
      ctx.fillStyle = colour;
      ctx.fillRect(
        x - bodyWidth / 2,
        Math.min(openY, closeY),
        bodyWidth,
        Math.max(1, Math.abs(closeY - openY))
      );
      const volumeBarHeight =
        (bar.tick_volume / maxVolume) * volumeHeight;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(
        x - bodyWidth / 2,
        bottom - volumeBarHeight,
        bodyWidth,
        volumeBarHeight
      );
      ctx.globalAlpha = 1;
    });
    annotations.forEach(item => {
      if (item.symbol && item.symbol !== currentSymbol) return;
      if (
        item.timeframe &&
        item.timeframe !== selectedTimeframe
      ) return;
      if (!Number.isFinite(Number(item.price))) return;
      const price = Number(item.price);
      if (price < minPrice || price > maxPrice) return;
      const y = priceY(price);
      const type = String(item.type || 'MARKER').toUpperCase();
      const confirmed = item.status === 'CONFIRMED';
      const colour = confirmed ? '#54c99a' : '#e5b84f';
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.fillStyle = colour;
      ctx.lineWidth = confirmed ? 1.8 : 1.2;
      ctx.setLineDash(confirmed ? [] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(width - right, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${type} · ${item.label || ''}`.slice(0, 34),
        left + 3,
        Math.max(top + 7, y - 7)
      );
      ctx.beginPath();
      ctx.arc(width - right - 3, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawRiskLevel(ctx, item, 'entry', 'ENTRY', '#54c99a', priceY, left, width, right);
      drawRiskLevel(ctx, item, 'stopLoss', 'SL', '#e77979', priceY, left, width, right);
      drawRiskLevel(ctx, item, 'takeProfit', 'TP', '#62a8ed', priceY, left, width, right);
    });
    const latest = visible[visible.length - 1];
    const latestVisible = latest.time === candles[candles.length - 1].time;
    const currentLiveTick = latestVisible ? getLiveTickForChart() : null;
    const hasLivePrice = Boolean(currentLiveTick);
    const markerPrice = hasLivePrice ? currentLiveTick.bid : latest.close;
    const markerY = priceY(markerPrice);
    const markerColour = hasLivePrice ? '#62a8ed' : '#e5b84f';
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = markerColour;
    ctx.beginPath();
    ctx.moveTo(left, markerY);
    ctx.lineTo(width - right + 3, markerY);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = markerColour;
    ctx.fillRect(width - right + 5, markerY - 8, right - 7, 16);
    ctx.fillStyle = hasLivePrice ? '#07111e' : '#17150f';
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(formatPrice(markerPrice, digits), width - right / 2 + 1, markerY);
    ctx.fillStyle = '#91a0b6';
    ctx.font = '9px system-ui';
    ctx.textAlign = 'center';
    [0, Math.floor((visible.length - 1) / 2), visible.length - 1]
      .forEach(index => {
        const x = left + slotWidth * index + slotWidth / 2;
        ctx.fillText(formatTime(visible[index].time), x, height - 10);
      });
  }
  function drawRiskLevel(ctx, item, key, label, colour, priceY, left, width, right) {
    if (!Number.isFinite(Number(item[key]))) return;
    const y = priceY(Number(item[key]));
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(width - right, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(label, left + 4, y - 5);
    ctx.restore();
  }
  function drawAll() {
    drawChart(canvas);
    if (expanded) drawChart(expandedCanvas);
  }
  function changeTimeframe(value) {
    if (!TIMEFRAME_MAP[value]) return;
    selectedTimeframe = TIMEFRAME_MAP[String(value).toUpperCase()] || value;
    if (!TIMEFRAME_MAP[selectedTimeframe]) return;
    visibleCount = 100;
    endIndex = candles.length;
    verticalOffset = 0;
    candles = [];
    updateTimeframeButtons();
    drawAll();
    loadCandles();
  }
  function updateTimeframeButtons() {
    timeframeBar.querySelectorAll('button').forEach(button => {
      const label = button.textContent.trim().toUpperCase();
      button.classList.toggle(
        'selected',
        TIMEFRAME_MAP[label] === selectedTimeframe
      );
    });
    expandedView
      .querySelectorAll('[data-action="timeframe"]')
      .forEach(button => {
        button.classList.toggle(
          'selected',
          button.dataset.value === selectedTimeframe
        );
      });
    document.getElementById('tensofxExpandedTitle').textContent =
      `${currentSymbol} · ${TIMEFRAME_LABELS[selectedTimeframe] || selectedTimeframe}`;
  }
  function zoomChart(direction) {
    const change = Math.max(5, Math.round(visibleCount * 0.18));
    if (direction > 0) {
      visibleCount = Math.max(MIN_VISIBLE, visibleCount - change);
    } else {
      visibleCount = Math.min(
        MAX_VISIBLE,
        candles.length || MAX_VISIBLE,
        visibleCount + change
      );
    }
    drawAll();
  }
  function panChart(delta) {
    if (!candles.length || !delta) return;
    endIndex = Math.max(
      Math.min(visibleCount, candles.length),
      Math.min(candles.length, endIndex + delta)
    );
    drawAll();
  }
  function resetChartView() {
    visibleCount = Math.min(100, candles.length || 100);
    endIndex = candles.length;
    verticalOffset = 0;
    drawAll();
  }
  function syncPairSelectors() {
    ['tensofxChartPairSelect', 'tensofxExpandedPairSelect'].forEach(id => {
      const selector = document.getElementById(id);
      if (selector) selector.value = currentSymbol;
    });
  }
  function selectChartPair(symbol) {
    if (!AVAILABLE_PAIRS.includes(symbol)) return;
    const filter =
      document.querySelector('[data-market-filter].selected')?.dataset.marketFilter || 'all';
    const search = document.getElementById('pairSearch');
    const oldQuery = search?.value || '';
    if (filter !== 'all') {
      document.querySelector('[data-market-filter="all"]')?.click();
    }
    if (search && oldQuery) {
      search.value = '';
      search.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const row = document.querySelector(`[data-pair="${symbol}"]`);
    if (row) {
      row.click();
    } else {
      currentSymbol = symbol;
      liveTick = null;
      liveCandle = null;
      chartTitle.textContent = `${symbol} · Chart`;
      candles = [];
      endIndex = 0;
      verticalOffset = 0;
      loadCandles();
      loadLivePrice();
    }
    if (search && search.value !== oldQuery) {
      search.value = oldQuery;
      search.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (filter !== 'all') {
      document.querySelector(`[data-market-filter="${filter}"]`)?.click();
    }
    syncPairSelectors();
  }
  function openExpanded() {
    expanded = true;
    expandedView.classList.add('open');
    updateTimeframeButtons();
    drawChart(expandedCanvas);
  }
  function closeExpanded() {
    expanded = false;
    expandedView.classList.remove('open');
  }
  function showAnnotationDetails(item) {
    const fields = [
      ['Type', item.type],
      ['Status', item.status],
      ['Direction', item.direction],
      ['Timeframe', item.timeframe],
      ['Price', item.price],
      ['Entry', item.entry],
      ['Stop loss', item.stopLoss],
      ['Take profit', item.takeProfit],
      ['Risk/reward', item.riskReward],
      ['Evidence', item.evidence],
      ['Invalidation', item.invalidation]
    ];
    detailsPanel.innerHTML = `
      <strong>${escapeHTML(item.label || item.type || 'Chart annotation')}</strong>
      <div>
        ${fields
          .filter(([, value]) => value !== undefined && value !== null && value !== '')
          .map(([label, value]) =>
            `<div><b>${escapeHTML(label)}:</b> ${escapeHTML(value)}</div>`
          ).join('')}
      </div>
    `;
    detailsPanel.classList.add('open');
  }
  function attachPointerControls(targetCanvas) {
    const pointers = new Map();
    let drag = null;
    let pinchDistance = 0;
    let tapStart = null;
    targetCanvas.addEventListener('wheel', event => {
      event.preventDefault();
      zoomChart(event.deltaY < 0 ? 1 : -1);
    }, { passive: false });
    targetCanvas.addEventListener('pointerdown', event => {
      event.preventDefault();
      try {
        targetCanvas.setPointerCapture(event.pointerId);
      } catch (_) {}
      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY
      });
      if (pointers.size === 1) {
        drag = {
          x: event.clientX,
          y: event.clientY,
          startX: event.clientX,
          startY: event.clientY,
          moved: false,
          started: Date.now()
        };
        tapStart = {
          x: event.clientX,
          y: event.clientY
        };
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        pinchDistance = Math.hypot(
          pts[1].x - pts[0].x,
          pts[1].y - pts[0].y
        );
        drag = null;
        tapStart = null;
      }
    });
    targetCanvas.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY
      });
      if (pointers.size >= 2) {
        const pts = [...pointers.values()];
        const distance = Math.hypot(
          pts[1].x - pts[0].x,
          pts[1].y - pts[0].y
        );
        if (pinchDistance && Math.abs(distance - pinchDistance) > 10) {
          zoomChart(distance > pinchDistance ? 1 : -1);
          pinchDistance = distance;
        }
        return;
      }
      if (!drag || !candles.length) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (
        Math.abs(event.clientX - drag.startX) > 5 ||
        Math.abs(event.clientY - drag.startY) > 5
      ) {
        drag.moved = true;
        tapStart = null;
      }
      if (!drag.moved) return;
      const pixelsPerCandle = Math.max(
        2,
        (targetCanvas.clientWidth - 75) / Math.max(1, visibleCount)
      );
      const candleShift = Math.round(-dx / pixelsPerCandle);
      if (candleShift) {
        panChart(candleShift);
        drag.x = event.clientX;
      }
      if (dy) {
        const visible = getVisibleCandles();
        if (visible.length) {
          const low = Math.min(...visible.map(bar => bar.low));
          const high = Math.max(...visible.map(bar => bar.high));
          const range = Math.max(
            high - low,
            Math.abs(high) * 0.0001
          );
          verticalOffset +=
            dy * range / Math.max(40, targetCanvas.clientHeight - 95);
          drawAll();
        }
        drag.y = event.clientY;
      }
    });
    function finishPointer(event) {
      const isTap =
        tapStart &&
        pointers.size === 1 &&
        Math.hypot(
          event.clientX - tapStart.x,
          event.clientY - tapStart.y
        ) < 8 &&
        Date.now() - (drag?.started || Date.now()) < 500;
      pointers.delete(event.pointerId);
      if (pointers.size < 2) {
        pinchDistance = 0;
      }
      if (isTap) {
        const bounds = targetCanvas.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const visible = getVisibleCandles();
        if (visible.length) {
          const slot = (bounds.width - 75) / visible.length;
          const index = Math.floor((x - 10) / slot);
          if (index >= 0 && index < visible.length) {
            const bar = visible[index];
            const match = annotations.find(item =>
              (!item.symbol || item.symbol === currentSymbol) &&
              (!item.timeframe || item.timeframe === selectedTimeframe) &&
              Number.isFinite(Number(item.price)) &&
              Math.abs(Number(item.price) - bar.close) /
                Math.max(1, Math.abs(bar.close)) < 0.002
            );
            if (match) {
              showAnnotationDetails(match);
            }
          }
        }
      }
      if (!pointers.size) {
        drag = null;
        tapStart = null;
      } else if (pointers.size === 1) {
        const point = [...pointers.values()][0];
        drag = {
          x: point.x,
          y: point.y,
          startX: point.x,
          startY: point.y,
          moved: true,
          started: Date.now()
        };
        tapStart = null;
      }
    }
    targetCanvas.addEventListener('pointerup', finishPointer);
    targetCanvas.addEventListener('pointercancel', finishPointer);
  }
  const toolbar = document.createElement('div');
  toolbar.className = 'tensofx-chart-toolbar';
  toolbar.innerHTML = `
    <select id="tensofxChartPairSelect" aria-label="Select chart pair">
      ${AVAILABLE_PAIRS.map(pair => `<option value="${pair}">${pair}</option>`).join('')}
    </select>
    <button type="button" data-chart-action="zoom-in">＋</button>
    <button type="button" data-chart-action="zoom-out">－</button>
    <button type="button" data-chart-action="reset">Reset</button>
    <button type="button" data-chart-action="expand">Expand chart ⛶</button>
  `;
  chartHost.parentNode.insertBefore(toolbar, chartHost);
  toolbar.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const action = button.dataset.chartAction;
    if (action === 'zoom-in') zoomChart(1);
    if (action === 'zoom-out') zoomChart(-1);
    if (action === 'reset') resetChartView();
    if (action === 'expand') openExpanded();
  });
  expandedView
    .querySelector('#tensofxCloseExpanded')
    .addEventListener('click', closeExpanded);
  expandedView
    .querySelector('#tensofxExpandedControls')
    .addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const action = button.dataset.action;
      if (action === 'timeframe') {
        changeTimeframe(button.dataset.value);
      }
      if (action === 'zoom-in') zoomChart(1);
      if (action === 'zoom-out') zoomChart(-1);
      if (action === 'reset') resetChartView();
    });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) {
      closeExpanded();
    }
  });
  const hasFiveMinuteButton = [...timeframeBar.querySelectorAll('button')]
    .some(button => TIMEFRAME_MAP[button.textContent.trim().toUpperCase()] === 'M5');
  if (!hasFiveMinuteButton) {
    const fiveMinuteButton = document.createElement('button');
    fiveMinuteButton.type = 'button';
    fiveMinuteButton.className = timeframeBar.querySelector('button')?.className || 'chip';
    fiveMinuteButton.textContent = '5m';
    timeframeBar.insertBefore(fiveMinuteButton, timeframeBar.firstChild);
  }
  timeframeBar.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      const label = button.textContent.trim().toUpperCase();
      if (TIMEFRAME_MAP[label]) {
        changeTimeframe(TIMEFRAME_MAP[label]);
      }
    });
  });
  [
    'tensofxChartPairSelect',
    'tensofxExpandedPairSelect'
  ].forEach(id => {
    document.getElementById(id)?.addEventListener('change', event => {
      selectChartPair(event.target.value);
    });
  });
  syncPairSelectors();
  const titleObserver = new MutationObserver(() => {
    const newSymbol = readSelectedSymbol();
    if (newSymbol !== currentSymbol) {
      currentSymbol = newSymbol;
      liveTick = null;
      liveCandle = null;
      candles = [];
      endIndex = 0;
      visibleCount = 100;
      verticalOffset = 0;
      syncPairSelectors();
      annotations = annotations.filter(
        item => !item.symbol || item.symbol === currentSymbol
      );
      updateTimeframeButtons();
      drawAll();
      loadCandles();
    }
  });
  titleObserver.observe(chartTitle, {
    childList: true,
    characterData: true,
    subtree: true
  });
  window.TensoFxChart = {
    setAnnotations(items) {
      if (!Array.isArray(items)) {
        console.warn('TensoFX annotations must be an array.');
        return;
      }
      annotations = items.filter(item =>
        item &&
        typeof item === 'object' &&
        Number.isFinite(Number(item.price)) &&
        item.type
      );
      drawAll();
    },
    clearAnnotations() {
      annotations = [];
      drawAll();
    },
    refresh() {
      loadCandles();
      loadLivePrice();
    },
    openExpanded,
    closeExpanded,
    getState() {
      return {
        symbol: currentSymbol,
        timeframe: selectedTimeframe,
        candleCount: candles.length,
        visibleCount,
        livePrice: getLiveTickForChart() ? getLiveTickForChart().bid : null,
        expanded
      };
    }
  };
  attachPointerControls(canvas);
  attachPointerControls(expandedCanvas);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(drawAll);
    observer.observe(chartHost);
    observer.observe(
      document.getElementById('tensofxExpandedChart')
    );
  } else {
    window.addEventListener('resize', drawAll);
  }
  updateTimeframeButtons();
  syncPairSelectors();
  endIndex = candles.length;
  loadCandles();
  loadLivePrice();
  refreshTimer = window.setInterval(
    loadCandles,
    REFRESH_INTERVAL
  );
  window.setInterval(loadLivePrice, LIVE_REFRESH_INTERVAL);
  console.info('TensoFX advanced chart engine initialised.');
})();
