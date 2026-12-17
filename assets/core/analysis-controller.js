
/*
 * TensoFX V4 — Analysis Controller
 * Phase 3: Historical Evidence Persistence
 * Version: 1.4.0
 *
 * Responsibilities:
 * - Receive candle updates from chart-engine.js.
 * - Send validated data to TensoFxAnalysis.
 * - Store and publish structured analysis.
 * - Render readable results in the Analyst interface.
 * - Display real candle and Worker receipt ages.
 * - Mark analysis as interrupted when its data becomes unavailable.
 * - Archive verified live SMC annotations through /api/evidence.
 *
 * Safety:
 * - Never invent market data or evidence.
 * - Never manufacture BUY or SELL signals.
 * - WAIT remains the default when evidence is insufficient.
 * - Never describe historical data as live data.
 * - Only archive analysis that passes all live eligibility checks.
 * - Historical evidence is not a live confirmation or trade signal.
 * - An interruption never counts as a new analysis.
 */

(() => {
  'use strict';

  if (window.TensoFxAnalysisController) {
    console.warn('TensoFx Analysis Controller is already loaded.');
    return;
  }

  const VERSION = '1.4.0';

  let processedUpdates = 0;
  let failedUpdates = 0;
  let archivedUpdates = 0;
  let archiveFailures = 0;
  let latestAnalysis = null;
  let latestInterruption = null;
  let archiveInProgress = false;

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
      lines.push(
        '',
        'IDENTIFIED EVIDENCE',
        '--------------------------------'
      );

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

  function getInterruptionStatus() {
    if (!latestInterruption) {
      return null;
    }

    return latestInterruption.status || 'STALE DATA';
  }

  function getInterruptionMessage() {
    if (!latestInterruption) {
      return '';
    }

    return latestInterruption.message ||
      'The previous analysis is retained for reference, but its current data status cannot be verified.';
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

    let message = buildAnalysisMessage(result);

    if (latestInterruption) {
      message +=
        '\n\n' +
        'DATA INTERRUPTION NOTICE\n' +
        '--------------------------------\n' +
        getInterruptionMessage() +
        '\nThe analysis below is the last available report, not a new live analysis.';
    }

    response.textContent = message;

    response.style.whiteSpace = 'pre-wrap';
    response.style.overflowWrap = 'anywhere';
    response.style.lineHeight = '1.65';

    response.dataset.userResponse = 'true';

    if (statusTag) {
      statusTag.textContent =
        getInterruptionStatus() || getDataStatus(result);
    }

    response.scrollTop = 0;
  }

  function applyInterruption(status, message, detail = {}) {
    latestInterruption = Object.freeze({
      status,
      message,
      occurredAt: new Date().toISOString(),
      detail
    });

    if (latestAnalysis) {
      renderAnalysis(latestAnalysis);
    } else {
      const statusTag = getElement('.analyst-card .tag');

      if (statusTag) {
        statusTag.textContent = status;
      }

      const response = getElement('#analystResponse');

      if (response) {
        response.textContent =
          'TENSOFX DATA STATUS\n' +
          '--------------------------------\n' +
          message +
          '\nNo valid analysis is currently available.';
        response.style.whiteSpace = 'pre-wrap';
      }
    }

    window.dispatchEvent(
      new CustomEvent('tensofx:analysis-interrupted', {
        detail: {
          status,
          message,
          occurred_at: latestInterruption.occurredAt,
          ...detail
        }
      })
    );
  }

  function clearInterruption() {
    latestInterruption = null;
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

  /*
   * HISTORICAL EVIDENCE ARCHIVING
   *
   * The Worker validates each annotation again.
   * The controller only sends annotations from a
   * verified live analysis.
   */

  function buildSourceCandleReferences(annotation) {
    const coordinates = annotation.coordinates || {};
    const references = [];

    const addReference = (time, role) => {
      if (
        Number.isSafeInteger(time) &&
        time > 0
      ) {
        references.push({
          time,
          role
        });
      }
    };

    addReference(
      coordinates.start_time,
      'start_anchor'
    );

    addReference(
      coordinates.end_time,
      'end_anchor'
    );

    addReference(
      coordinates.time,
      'event_anchor'
    );

    return references;
  }

  function isArchiveableAnnotation(annotation) {
    if (
      !annotation ||
      typeof annotation !== 'object' ||
      Array.isArray(annotation)
    ) {
      return false;
    }

    if (
      typeof annotation.annotation_id !== 'string' ||
      !annotation.annotation_id.trim() ||
      typeof annotation.concept_id !== 'string' ||
      !annotation.concept_id.trim() ||
      typeof annotation.label !== 'string' ||
      !annotation.label.trim() ||
      typeof annotation.symbol !== 'string' ||
      typeof annotation.timeframe !== 'string' ||
      typeof annotation.geometry !== 'string' ||
      typeof annotation.direction !== 'string' ||
      typeof annotation.status !== 'string' ||
      !annotation.coordinates ||
      typeof annotation.coordinates !== 'object' ||
      Array.isArray(annotation.coordinates)
    ) {
      return false;
    }

    if (
      !Array.isArray(annotation.strategy_ids) ||
      !annotation.strategy_ids.some(
        id =>
          typeof id === 'string' &&
          /^[a-z0-9_-]{1,40}$/i.test(id)
      )
    ) {
      return false;
    }

    return true;
  }

  function canArchiveAnalysis(result) {
    if (!result || typeof result !== 'object') {
      return false;
    }

    return (
      result.data?.freshness === 'FRESH' &&
      result.market?.status === 'OPEN' &&
      result.live_eligibility?.allowed === true &&
      latestConnectionState.state === 'live' &&
      latestConnectionState.marketStatus === 'OPEN' &&
      latestConnectionState.liveEligible === true
    );
  }

  async function archiveFreshAnalysis(result) {
    if (!canArchiveAnalysis(result)) {
      return {
        archived: false,
        reason: 'Analysis did not pass live-data eligibility checks.'
      };
    }

    if (archiveInProgress) {
      return {
        archived: false,
        reason: 'An evidence archive request is already running.'
      };
    }

    if (!Array.isArray(result.annotations)) {
      return {
        archived: false,
        reason: 'No annotation collection was supplied.'
      };
    }

    const annotations = result.annotations
      .filter(isArchiveableAnnotation)
      .map(annotation => ({
        ...annotation,
        source_candle_refs:
          buildSourceCandleReferences(annotation)
      }));

    if (annotations.length === 0) {
      return {
        archived: false,
        reason: 'No valid annotations were available to archive.'
      };
    }

    if (annotations.length > 100) {
      return {
        archived: false,
        reason: 'Annotation count exceeds the Worker limit.'
      };
    }

    const sourceTime =
      result.data?.last_candle_at ||
      result.generated_at;

    if (
      typeof sourceTime !== 'string' ||
      !Number.isFinite(Date.parse(sourceTime))
    ) {
      return {
        archived: false,
        reason: 'A valid source candle timestamp was not available.'
      };
    }

    archiveInProgress = true;

    try {
      const response = await fetch('/api/evidence', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          source_data_status: 'FRESH',
          source_time: sourceTime,
          annotations
        })
      });

      let responseBody;

      try {
        responseBody = await response.json();
      } catch {
        responseBody = null;
      }

      if (!response.ok) {
        throw new Error(
          responseBody?.error ||
          `Evidence archive request failed (${response.status}).`
        );
      }

      archivedUpdates += 1;

      window.dispatchEvent(
        new CustomEvent('tensofx:evidence-archived', {
          detail: responseBody
        })
      );

      console.info(
        '[TensoFx Evidence Archive]',
        'Historical evidence saved.',
        responseBody
      );

      return {
        archived: true,
        result: responseBody
      };

    } catch (error) {
      archiveFailures += 1;

      publishError(
        'EVIDENCE_ARCHIVE_FAILED',
        error.message || 'Historical evidence could not be saved.',
        {
          symbol: result.symbol,
          timeframe: result.timeframe
        }
      );

      return {
        archived: false,
        reason: error.message || 'Archive request failed.'
      };

    } finally {
      archiveInProgress = false;
    }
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

      applyInterruption(
        'UNVERIFIED DATA',
        'The MT5 connection state could not be verified.'
      );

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

    if (marketStatus === 'CLOSED' || state === 'market_closed') {
      applyInterruption(
        'MARKET CLOSED',
        'The Forex market is closed. The previous analysis is retained for historical reference only. It is not live market confirmation.',
        { connection_state: state }
      );

      return;
    }

    if (state === 'disconnected') {
      applyInterruption(
        'MT5 DISCONNECTED',
        'The MT5 bridge is disconnected. The previous analysis is retained for reference only. No fresh market decision can be confirmed.',
        { connection_state: state }
      );

      return;
    }

    if (state === 'stale') {
      applyInterruption(
        'STALE DATA',
        'The MT5 bridge is not providing sufficiently fresh market ticks. The previous analysis is retained for reference only.',
        { connection_state: state }
      );

      return;
    }

    if (
      state !== 'live' ||
      latestConnectionState.liveEligible !== true
    ) {
      applyInterruption(
        'UNVERIFIED DATA',
        'The MT5 connection is not currently eligible for live analysis. The previous report is retained for reference only.',
        { connection_state: state }
      );
    }
  }

  function handleCandleError(event) {
    const detail = event && event.detail
      ? event.detail
      : {};

    const code =
      typeof detail.code === 'string'
        ? detail.code
        : 'CANDLE_RETRIEVAL_FAILED';

    const message =
      typeof detail.message === 'string'
        ? detail.message
        : 'Candle retrieval failed.';

    applyInterruption(
      'STALE DATA',
      `Candle retrieval was interrupted (${code}). ${message} The previous analysis is retained for reference only and must not be treated as fresh.`,
      {
        error_code: code,
        error_detail: detail.detail || null
      }
    );
  }

  function handleBrowserOffline() {
    applyInterruption(
      'BROWSER OFFLINE',
      'The browser has lost its network connection. The previous analysis is retained for reference only. Reconnection alone does not make this report fresh; new verified candles must be analysed.',
      { source: 'browser_offline_event' }
    );
  }

  function handleBrowserOnline() {
    // A network connection returning is not proof that
    // fresh broker candles have been received and analysed.
    if (latestInterruption) {
      applyInterruption(
        latestInterruption.status,
        'The browser connection has returned, but fresh market data has not yet been analysed. The previous report remains stale until a new valid candle update arrives.',
        { source: 'browser_online_waiting_for_candles' }
      );
    }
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

      // A new analysis replaces the interrupted report.
      // Its own freshness assessment remains authoritative.
      clearInterruption();

      renderAnalysis(result);

      window.dispatchEvent(
        new CustomEvent('tensofx:analysis-updated', {
          detail: result
        })
      );

      // Archiving is deliberately asynchronous.
      // Archive failures must never break chart analysis.
      archiveFreshAnalysis(result).catch(error => {
        console.error(
          '[TensoFx Evidence Archive]',
          'Unexpected archive failure.',
          error
        );
      });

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

      applyInterruption(
        'UNVERIFIED DATA',
        'A new candle update could not be analysed. The previous report is retained for reference only.',
        { error: error.message || 'Unknown analysis error.' }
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

  window.addEventListener(
    'tensofx:candles-error',
    handleCandleError
  );

  window.addEventListener(
    'offline',
    handleBrowserOffline
  );

  window.addEventListener(
    'online',
    handleBrowserOnline
  );

  window.TensoFxAnalysisController = Object.freeze({
    version: VERSION,

    getStatus() {
      return {
        version: VERSION,
        listening: true,
        processed_updates: processedUpdates,
        failed_updates: failedUpdates,
        archived_updates: archivedUpdates,
        archive_failures: archiveFailures,
        archive_in_progress: archiveInProgress,
        latest_analysis: latestAnalysis,
        latest_interruption: latestInterruption,
        connection_state: latestConnectionState
      };
    },

    getLatestAnalysis() {
      return latestAnalysis;
    },

    getLatestInterruption() {
      return latestInterruption;
    },

    archiveLatestAnalysis() {
      if (!latestAnalysis) {
        return Promise.resolve({
          archived: false,
          reason: 'No analysis is available.'
        });
      }

      return archiveFreshAnalysis(latestAnalysis);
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
