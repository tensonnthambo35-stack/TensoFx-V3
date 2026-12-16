
/*
 * TensoFX V4 — Analysis Controller
 * Phase 2.2: Chart-to-Analysis and Analyst UI Integration
 * Version: 1.2.1
 *
 * Responsibilities:
 * - Receive candle updates from chart-engine.js.
 * - Send validated data to TensoFxAnalysis.
 * - Store and publish structured analysis.
 * - Render readable results in the Analyst interface.
 * - Display real candle and Worker receipt ages.
 *
 * Safety:
 * - Never invent market data or evidence.
 * - Never manufacture BUY or SELL signals.
 * - WAIT remains the default when evidence is insufficient.
 * - Never describe historical data as live data.
 */

(() => {
  'use strict';

  if (window.TensoFxAnalysisController) {
    console.warn(
      'TensoFx Analysis Controller is already loaded.'
    );
    return;
  }

  const VERSION = '1.2.1';

  let processedUpdates = 0;
  let failedUpdates = 0;
  let latestAnalysis = null;

  const CONNECTION_STATES = Object.freeze([
    'checking',
    'live',
    'stale',
    'market_closed',
    'disconnected'
  ]);

  let latestConnectionState = Object.freeze({
    state: 'unknown',
    lastTickTime: null,
    tickAgeSeconds: null,
    receivedAt: null,
    receivedAgeSeconds: null,
    marketStatus: 'UNKNOWN',
    observedAt: null,
    liveEligible: false
  });

  function getElement(selector) {
    return document.querySelector(selector);
  }

  function formatAgeFromTimestamp(timestamp) {
    if (
      typeof timestamp !== 'string' ||
      !timestamp.trim()
    ) {
      return 'Unavailable';
    }

    const parsed = Date.parse(timestamp);

    if (!Number.isFinite(parsed)) {
      return 'Unavailable';
    }

    const ageSeconds = Math.floor(
      (Date.now() - parsed) / 1000
    );

    if (ageSeconds < -60) {
      return 'Timestamp is in the future';
    }

    const age = Math.max(0, ageSeconds);

    if (age < 60) {
      return `${age} seconds ago`;
    }

    if (age < 3600) {
      return `${Math.floor(age / 60)} minutes ago`;
    }

    if (age < 86400) {
      const hours = Math.floor(age / 3600);
      const minutes = Math.floor((age % 3600) / 60);

      return minutes
        ? `${hours} hours ${minutes} minutes ago`
        : `${hours} hours ago`;
    }

    const days = Math.floor(age / 86400);
    const hours = Math.floor((age % 86400) / 3600);

    return hours
      ? `${days} days ${hours} hours ago`
      : `${days} days ago`;
  }

  function formatDate(value) {
    if (
      typeof value !== 'string' ||
      !value.trim()
    ) {
      return 'Unavailable';
    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      return 'Unavailable';
    }

    return date.toLocaleString();
  }

  function getBridgeStatus() {
    const pill = getElement('#connectionPill');

    if (!pill) {
      return 'Not reported';
    }

    const label = pill.querySelector('span');

    return label
      ? label.textContent.trim()
      : pill.textContent.trim();
  }

  function getDataStatus(result) {
    const freshness = result.data?.freshness || 'UNKNOWN';
    const marketStatus = result.market?.status || 'UNKNOWN';

    if (
      marketStatus === 'CLOSED' ||
      freshness === 'MARKET_CLOSED'
    ) {
      return 'MARKET CLOSED';
    }

    if (freshness === 'FRESH') {
      return 'FRESH DATA';
    }

    if (freshness === 'STALE') {
      return 'STALE DATA';
    }

    return 'UNVERIFIED DATA';
  }

  function getWarningMessages(warnings) {
    if (!Array.isArray(warnings)) {
      return [];
    }

    return warnings.map(warning => {
      if (typeof warning === 'string') {
        return warning;
      }

      if (
        warning &&
        typeof warning.message === 'string'
      ) {
        return warning.message;
      }

      return null;
    }).filter(Boolean);
  }
    function buildAnalysisMessage(result) {
    const data = result.data || {};
    const market = result.market || {};
    const context = result.market_context || {};
    const modules = result.modules || {};

    const status = getDataStatus(result);

    const activeSessions = Array.isArray(
      market.active_sessions
    )
      ? market.active_sessions.join(', ')
      : '';

    const evidence = Array.isArray(result.evidence)
      ? result.evidence
      : [];

    const registered = Array.isArray(modules.registered)
      ? modules.registered
      : [];

    const executed = Array.isArray(modules.executed)
      ? modules.executed
      : [];

    const bridgeStatus = getBridgeStatus();

    const lines = [
      'TENSOFX MARKET ANALYSIS',
      '--------------------------------',
      `Instrument: ${result.symbol || 'Unknown'}`,
      `Timeframe: ${result.timeframe || 'Unknown'}`,
      '',
      'MARKET AND DATA STATUS',
      '--------------------------------',
      `MT5 connection: ${bridgeStatus}`,
      `Market status: ${market.status || 'UNKNOWN'}`,
      `Market session: ${market.session_label || 'UNKNOWN'}`,
      `Active sessions: ${activeSessions || 'None'}`,
      `Data status: ${status}`,
      '',
      'LATEST MARKET DATA',
      '--------------------------------',
      `Candles analysed: ${data.candle_count ?? 0}`,
      `Latest candle: ${formatDate(data.last_candle_at)}`,
      `Latest candle age: ${formatAgeFromTimestamp(data.last_candle_at)}`,
      `Last Worker receipt: ${formatDate(data.received_at)}`,
      `Worker receipt age: ${formatAgeFromTimestamp(data.received_at)}`,
      '',
      'ANALYSIS RESULT',
      '--------------------------------',
      `Directional bias: ${result.bias || 'NEUTRAL'}`,
      `Decision: ${result.decision || 'WAIT'}`,
      `Evidence quality: ${result.evidence_quality || 'INSUFFICIENT'}`,
      '',
      'TECHNICAL MARKET CONTEXT',
      '--------------------------------',
      `Trend: ${context.trend || 'UNASSESSED'}`,
      `Market structure: ${context.structure || 'UNASSESSED'}`,
      `Volatility: ${context.volatility || 'UNASSESSED'}`,
      `Session context: ${context.session || 'UNASSESSED'}`,
      '',
      'ANALYSIS MODULES',
      '--------------------------------',
      `Registered modules: ${registered.length}`,
      `Executed modules: ${executed.length}`,
      `Verified evidence items: ${evidence.length}`
    ];

    if (evidence.length > 0) {
      lines.push('', 'IDENTIFIED EVIDENCE', '--------------------------------');

      evidence.forEach((item, index) => {
        lines.push(
          `${index + 1}. ${item.code || 'Evidence'}`,
          `   Direction: ${item.direction || 'UNASSESSED'}`,
          `   Strength: ${item.strength || 'UNASSESSED'}`,
          `   Finding: ${item.description || 'No description supplied.'}`
        );
      });
    }

    if (market.status === 'CLOSED') {
      lines.push(
        '',
        'MARKET NOTICE',
        '--------------------------------',
        'The configured weekly Forex market session is closed. Historical candle analysis is available, but this is not live market confirmation.'
      );
    }

    if (status === 'STALE DATA') {
      lines.push(
        '',
        'DATA WARNING',
        '--------------------------------',
        'The latest candle data is too old for current trading decisions. WAIT.'
      );
    } else if (
      status === 'UNVERIFIED DATA' &&
      market.status !== 'CLOSED'
    ) {
      lines.push(
        '',
        'DATA WARNING',
        '--------------------------------',
        'Data freshness could not be verified. WAIT.'
      );
    }

    if (bridgeStatus.includes('DISCONNECTED')) {
      lines.push(
        '',
        'CONNECTION WARNING',
        '--------------------------------',
        'MT5 is disconnected. Historical chart data must not be treated as a live feed.'
      );
    }

    if (registered.length === 0) {
      lines.push(
        '',
        'SETUP ASSESSMENT',
        '--------------------------------',
        'NO SETUP IDENTIFIED.',
        'Technical strategy modules have not yet been registered. No BUY or SELL opportunity will be manufactured.',
        'Current decision: WAIT.'
      );
    } else if (evidence.length === 0) {
      lines.push(
        '',
        'SETUP ASSESSMENT',
        '--------------------------------',
        'NO CONFIRMED SETUP IDENTIFIED.',
        'The registered modules have not supplied sufficient evidence for a trade.',
        'Current decision: WAIT.'
      );
    }

    const warningMessages = getWarningMessages(
      result.warnings
    );

    if (warningMessages.length > 0) {
      lines.push(
        '',
        'ENGINE WARNINGS',
        '--------------------------------'
      );

      warningMessages.forEach(message => {
        lines.push(`- ${message}`);
      });
    }

    lines.push(
      '',
      '--------------------------------',
      `Analysis generated: ${formatDate(result.generated_at)}`,
      'TensoFx is an analytical assistant. It does not execute live trades.'
    );

    return lines.join('\n');
  }

  function renderAnalysis(result) {
    const response = getElement('#analystResponse');

    const analystCard = getElement('.analyst-card');

    const statusTag = analystCard
      ? analystCard.querySelector('.tag')
      : null;

    if (!response) {
      console.warn(
        'TensoFx Analyst response element was not found.'
      );
      return;
    }

    response.textContent = buildAnalysisMessage(result);

    // Preserve the report's line breaks on mobile and desktop.
    response.style.whiteSpace = 'pre-wrap';
    response.style.overflowWrap = 'anywhere';
    response.style.lineHeight = '1.65';

    // Prevent the legacy connection placeholder from
    // overwriting the structured analysis report.
    response.dataset.userResponse = 'true';

    if (statusTag) {
      statusTag.textContent = getDataStatus(result);
    }

    response.scrollTop = 0;
  }

  function publishError(code, message, detail = {}) {
    const error = {
      code,
      message,
      occurred_at: new Date().toISOString(),
      detail
    };

    window.dispatchEvent(
      new CustomEvent('tensofx:analysis-error', {
        detail: error
      })
    );

    console.error(
      '[TensoFx Analysis Controller]',
      error
    );
  }
    function handleConnectionStateUpdate(event) {
    const detail = event && event.detail;

    if (!detail || typeof detail !== 'object') {
      latestConnectionState = Object.freeze({
        state: 'unknown',
        lastTickTime: null,
        tickAgeSeconds: null,
        receivedAt: null,
        receivedAgeSeconds: null,
        marketStatus: 'UNKNOWN',
        observedAt: null,
        liveEligible: false
      });

      return;
    }

    const state = CONNECTION_STATES.includes(detail.state)
      ? detail.state
      : 'unknown';

    const marketStatus =
      detail.marketStatus === 'OPEN' ||
      detail.marketStatus === 'CLOSED'
        ? detail.marketStatus
        : 'UNKNOWN';

    latestConnectionState = Object.freeze({
      state,
      lastTickTime: Number.isFinite(detail.lastTickTime)
        ? detail.lastTickTime
        : null,
      tickAgeSeconds: Number.isFinite(detail.tickAgeSeconds)
        ? detail.tickAgeSeconds
        : null,
      receivedAt:
        typeof detail.receivedAt === 'string'
          ? detail.receivedAt
          : null,
      receivedAgeSeconds: Number.isFinite(detail.receivedAgeSeconds)
        ? detail.receivedAgeSeconds
        : null,
      marketStatus,
      observedAt:
        typeof detail.observedAt === 'string'
          ? detail.observedAt
          : null,
      liveEligible:
        state === 'live' &&
        marketStatus === 'OPEN' &&
        detail.liveEligible === true
    });
  }

  function handleCandleUpdate(event) {
    try {
      const detail = event && event.detail;

      if (!detail || typeof detail !== 'object') {
        throw new TypeError(
          'Candle update event has no valid detail.'
        );
      }

      const {
        symbol,
        timeframe,
        received_at,
        bars
      } = detail;

      if (
        typeof symbol !== 'string' ||
        typeof timeframe !== 'string' ||
        typeof received_at !== 'string' ||
        !Array.isArray(bars)
      ) {
        throw new TypeError(
          'Candle update is missing required fields.'
        );
      }

      if (
        !window.TensoFxAnalysis ||
        typeof window.TensoFxAnalysis.analyze !== 'function'
      ) {
        throw new Error(
          'TensoFx Analysis Engine is not available.'
        );
      }

      const result = window.TensoFxAnalysis.analyze({
        symbol,
        timeframe,
        received_at,
        bars,
        connection_state: latestConnectionState
      });

      if (!result || typeof result !== 'object') {
        throw new Error(
          'Analysis engine returned an invalid result.'
        );
      }

      latestAnalysis = result;
      window.TensoFxLatestAnalysis = result;

      processedUpdates += 1;

      renderAnalysis(result);

      window.dispatchEvent(
        new CustomEvent('tensofx:analysis-updated', {
          detail: result
        })
      );

      console.info(
        '[TensoFx Analysis Controller]',
        'Analysis completed.',
        {
          symbol: result.symbol,
          timeframe: result.timeframe,
          decision: result.decision,
          bias: result.bias,
          freshness: result.data?.freshness
        }
      );

    } catch (error) {
      failedUpdates += 1;

      publishError(
        'ANALYSIS_UPDATE_FAILED',
        error.message || 'Unknown analysis error.',
        {
          processed_updates: processedUpdates,
          failed_updates: failedUpdates
        }
      );
    }
  }

  window.addEventListener(
    'tensofx:connection-state-updated',
    handleConnectionStateUpdate
  );

  window.addEventListener(
    'tensofx:candles-updated',
    handleCandleUpdate
  );

  window.TensoFxAnalysisController = Object.freeze({
    version: VERSION,

    getStatus() {
      return {
        version: VERSION,
        listening: true,
        processed_updates: processedUpdates,
        failed_updates: failedUpdates,
        latest_analysis: latestAnalysis,
        connection_state: latestConnectionState
      };
    },

    getLatestAnalysis() {
      return latestAnalysis;
    },

    renderLatestAnalysis() {
      if (!latestAnalysis) {
        return false;
      }

      renderAnalysis(latestAnalysis);
      return true;
    }
  });

  console.info(
    `TensoFx Analysis Controller v${VERSION} initialised.`
  );

})();
