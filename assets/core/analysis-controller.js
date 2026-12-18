
/*
 * TensoFX V4 — Analysis Controller
 * Phase 3: Historical Evidence Persistence
 * Version: 1.5.0
 *
 * Responsibilities:
 * - Retrieve independent historical datasets for all five supported timeframes.
 * - Publish one shared snapshot without merging timeframe candle series.
 * - Select the matching timeframe result for chart and annotation consumers.
 * - Render the complete multi-timeframe report in the Analyst interface.
 * - Preserve connection interruptions and evidence-archive safeguards.
 * - Keep chart candle updates separate from technical analysis execution.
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

  const VERSION = '1.5.0';

  let processedUpdates = 0;
  let failedUpdates = 0;
  let archivedUpdates = 0;
  let archiveFailures = 0;
  let latestAnalysis = null;
  let latestSnapshot = null;
  let latestInterruption = null;
  let archiveInProgress = false;

  let analysisRunInProgress = false;
  let analysisRunPending = false;
  let activeAnalysisConnectionSignature = null;
  let requestedRuns = 0;

  let archiveSnapshotInProgress = false;
  let pendingArchiveSnapshot = null;

  const snapshotArchiveSignatures = new Map();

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

    if (latestSnapshot) {
      renderMultiTimeframeSnapshot(latestSnapshot);
    } else if (latestAnalysis) {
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


  /*
   * MULTI-TIMEFRAME SNAPSHOT PRESENTATION
   *
   * The coordinator owns analysis execution. This controller
   * only selects and publishes the result for the active chart.
   */

  function getSelectedChartTimeframe(fallback = 'M5') {
    const chartState = window.TensoFxChart &&
      typeof window.TensoFxChart.getState === 'function'
      ? window.TensoFxChart.getState()
      : null;

    const timeframe = chartState?.timeframe;

    return ['M5', 'M15', 'H1', 'H4', 'D1'].includes(timeframe)
      ? timeframe
      : fallback;
  }

  function buildMultiTimeframeMessage(snapshot, selectedEntry) {
    const lines = [
      'TENSOFX MULTI-TIMEFRAME MARKET ANALYSIS',
      '--------------------------------',
      `Instrument: ${snapshot.symbol || 'Unknown'}`,
      `Snapshot status: ${snapshot.analysis_status || 'UNKNOWN'}`,
      `Data availability: ${snapshot.data_availability || 'UNKNOWN'}`,
      `Timeframes analysed: ${snapshot.analysed_timeframes ?? 0}/${snapshot.timeframe_count ?? 5}`,
      `Live-eligible timeframes: ${snapshot.live_eligible_timeframes ?? 0}`,
      `Snapshot generated: ${formatDate(snapshot.generated_at)}`,
      '',
      'INDEPENDENT TIMEFRAME RESULTS',
      '--------------------------------'
    ];

    for (const timeframe of ['D1', 'H4', 'H1', 'M15', 'M5']) {
      const entry = snapshot.timeframes?.[timeframe];
      const analysis = entry?.analysis;

      if (!entry || entry.status !== 'ANALYSED' || !analysis) {
        lines.push(
          `${timeframe} — ${entry?.role || 'ROLE NOT PROVIDED'}`,
          `Status: ${entry?.status || 'UNAVAILABLE'}`,
          `Reason: ${entry?.reason || 'No validated historical analysis is available.'}`,
          ''
        );
        continue;
      }

      lines.push(
        `${timeframe} — ${entry.role || 'ROLE NOT PROVIDED'}`,
        `Data status: ${entry.data_status || 'UNKNOWN'}`,
        `Analysis mode: ${entry.analysis_mode || 'UNKNOWN'}`,
        `Candles: ${entry.candle_count ?? 0}`,
        `Latest candle: ${formatDate(entry.last_candle_at)}`,
        `Freshness: ${analysis.data?.freshness || 'UNKNOWN'}`,
        `Market context: ${analysis.market_context?.trend || 'UNASSESSED'} / ${analysis.market_context?.structure || 'UNASSESSED'}`,
        `Evidence: ${Array.isArray(analysis.evidence) ? analysis.evidence.length : 0}`,
        `Decision: ${analysis.decision || 'WAIT'}`,
        ''
      );
    }

    lines.push(
      'CENTRAL DECISION',
      '--------------------------------',
      `Bias: ${snapshot.bias || 'NEUTRAL'}`,
      `Decision: ${snapshot.decision || 'WAIT'}`,
      `Central evaluation: ${snapshot.central_evaluation || 'NOT IMPLEMENTED'}`,
      'Timeframes remain independent. No majority vote or directional signal is manufactured.',
      '',
      'SELECTED CHART TIMEFRAME',
      '--------------------------------',
      selectedEntry?.timeframe || 'Unavailable',
      '',
      selectedEntry?.analysis
        ? buildAnalysisMessage(selectedEntry.analysis)
        : 'No completed analysis is available for the selected chart timeframe. The system remains on WAIT.'
    );

    if (latestInterruption) {
      lines.push(
        '',
        'DATA INTERRUPTION NOTICE',
        '--------------------------------',
        getInterruptionMessage(),
        'Previously analysed data is retained for reference and is not live confirmation.'
      );
    }

    return lines.join('\n');
  }

  function renderMultiTimeframeSnapshot(snapshot) {
    const response = getElement('#analystResponse');
    const statusTag = getElement('.analyst-card .tag');
    if (!response || !snapshot) return;

    const timeframe = getSelectedChartTimeframe();
    const selectedEntry = snapshot.timeframes?.[timeframe] || null;

    response.textContent = buildMultiTimeframeMessage(snapshot, selectedEntry);
    response.style.whiteSpace = 'pre-wrap';
    response.style.overflowWrap = 'anywhere';
    response.style.lineHeight = '1.65';
    response.dataset.userResponse = 'true';
    response.scrollTop = 0;

    if (statusTag) {
      statusTag.textContent =
        getInterruptionStatus() ||
        (selectedEntry?.analysis
          ? getDataStatus(selectedEntry.analysis)
          : 'ANALYSIS UNAVAILABLE');
    }
  }

  function publishSelectedChartAnalysis(timeframe) {
    const selectedTimeframe = getSelectedChartTimeframe(timeframe || 'M5');
    const entry = latestSnapshot?.timeframes?.[selectedTimeframe];

    if (!entry || entry.status !== 'ANALYSED' || !entry.analysis) {
      latestAnalysis = null;
      window.TensoFxLatestAnalysis = null;
      if (latestSnapshot) renderMultiTimeframeSnapshot(latestSnapshot);
      return false;
    }

    latestAnalysis = entry.analysis;
    window.TensoFxLatestAnalysis = latestAnalysis;

    if (
      latestAnalysis.data?.freshness === 'FRESH' &&
      latestAnalysis.live_eligibility?.allowed === true &&
      latestConnectionState.state === 'live' &&
      latestConnectionState.marketStatus === 'OPEN' &&
      latestConnectionState.liveEligible === true
    ) {
      clearInterruption();
    }

    renderMultiTimeframeSnapshot(latestSnapshot);
    window.dispatchEvent(new CustomEvent('tensofx:analysis-updated', {
      detail: latestAnalysis
    }));
    return true;
  }

  /*
   * EVIDENCE ARCHIVE QUEUE
   *
   * The existing archive endpoint remains unchanged.
   * One timeframe is archived at a time because the legacy
   * archive function intentionally permits only one request.
   */

  function createArchiveSignature(result) {
    return JSON.stringify({
      timeframe: result.timeframe,
      last_candle_at: result.data?.last_candle_at || null,
      annotations: Array.isArray(result.annotations) ? result.annotations : []
    });
  }

  async function archiveSnapshotEvidence(snapshot) {
    if (!snapshot?.timeframes) return;

    pendingArchiveSnapshot = snapshot;
    if (archiveSnapshotInProgress) return;

    archiveSnapshotInProgress = true;
    try {
      while (pendingArchiveSnapshot) {
        const currentSnapshot = pendingArchiveSnapshot;
        pendingArchiveSnapshot = null;

        for (const timeframe of ['D1', 'H4', 'H1', 'M15', 'M5']) {
          const result = currentSnapshot.timeframes[timeframe]?.analysis;
          if (
            !result ||
            !canArchiveAnalysis(result) ||
            !Array.isArray(result.annotations) ||
            result.annotations.length === 0
          ) continue;

          const signature = createArchiveSignature(result);
          if (snapshotArchiveSignatures.get(timeframe) === signature) continue;

          const outcome = await archiveFreshAnalysis(result);
          if (outcome.archived) snapshotArchiveSignatures.set(timeframe, signature);
        }
      }
    } finally {
      archiveSnapshotInProgress = false;
    }
  }

  function handleMultiTimeframeAnalysisUpdate(event) {
    const snapshot = event?.detail;
    if (!snapshot || typeof snapshot !== 'object' || !snapshot.timeframes) {
      failedUpdates++;
      publishError(
        'INVALID_MULTI_TIMEFRAME_SNAPSHOT',
        'The multi-timeframe coordinator published an invalid snapshot.'
      );
      return;
    }

    latestSnapshot = snapshot;
    processedUpdates++;
    publishSelectedChartAnalysis();

    archiveSnapshotEvidence(snapshot).catch(error => {
      console.error('[TensoFx Evidence Archive]', 'Unexpected multi-timeframe archive failure.', error);
    });

    console.info('[TensoFx Analysis Controller]', 'Multi-timeframe snapshot received.', {
      symbol: snapshot.symbol,
      status: snapshot.analysis_status,
      analysed: snapshot.analysed_timeframes,
      unavailable: snapshot.unavailable_timeframes,
      decision: snapshot.decision
    });
  }

  /*
   * COORDINATOR SCHEDULER
   *
   * Identical requests are coalesced. If the connection state
   * changes during a run, one follow-up run uses the newest state.
   */

  function getCoordinatorConnectionState(coordinator) {
    const state = typeof coordinator.getStatus === 'function'
      ? coordinator.getStatus()?.connection_state
      : null;
    return latestConnectionState.state !== 'unknown'
      ? latestConnectionState
      : (state || latestConnectionState);
  }

  function connectionStateSignature(state) {
    return JSON.stringify({
      state: state?.state || 'unknown',
      marketStatus: state?.marketStatus || 'UNKNOWN',
      liveEligible: state?.liveEligible === true,
      lastTickTime: state?.lastTickTime ?? null,
      receivedAt: state?.receivedAt || null,
      observedAt: state?.observedAt || null
    });
  }

  async function requestMultiTimeframeAnalysis() {
    const coordinator = window.TensoFxMultiTimeframeAnalysis;
    if (!coordinator || typeof coordinator.run !== 'function') return null;

    requestedRuns++;

    const initialState = getCoordinatorConnectionState(coordinator);
    const initialSignature = connectionStateSignature(initialState);

    if (analysisRunInProgress) {
      analysisRunPending = initialSignature !== activeAnalysisConnectionSignature;
      return null;
    }

    analysisRunInProgress = true;
    let latestResult = null;

    try {
      let nextState = initialState;
      let nextSignature = initialSignature;

      do {
        analysisRunPending = false;
        activeAnalysisConnectionSignature = nextSignature;

        try {
          latestResult = await coordinator.run({
            symbol: 'EURUSD',
            connectionState: nextState
          });
        } catch (error) {
          failedUpdates++;
          publishError(
            'MULTI_TIMEFRAME_ANALYSIS_FAILED',
            error?.message || 'Multi-timeframe analysis failed.',
            { requested_runs: requestedRuns }
          );
          applyInterruption(
            'ANALYSIS UNAVAILABLE',
            'The independent historical multi-timeframe analysis could not be completed. Previous verified results, if any, are retained for reference only.'
          );
        }

        nextState = getCoordinatorConnectionState(coordinator);
        nextSignature = connectionStateSignature(nextState);
        if (nextSignature !== activeAnalysisConnectionSignature) {
          analysisRunPending = true;
        }
      } while (analysisRunPending);

    } finally {
      analysisRunInProgress = false;
      activeAnalysisConnectionSignature = null;
    }

    return latestResult;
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
    const detail = event && event.detail ? event.detail : {};

    // Chart retrieval and independent analytical history are separate.
    if (window.TensoFxMarketDataRepository) {
      console.warn(
        '[TensoFx Analysis Controller]',
        'Chart candle retrieval failed; independent analytical history remains separate.',
        detail
      );
      return;
    }

    const code = typeof detail.code === 'string'
      ? detail.code
      : 'CANDLE_RETRIEVAL_FAILED';
    const message = typeof detail.message === 'string'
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
    const detail = event && event.detail;
    if (
      !detail ||
      typeof detail !== 'object' ||
      typeof detail.symbol !== 'string' ||
      typeof detail.timeframe !== 'string'
    ) {
      failedUpdates++;
      publishError('INVALID_CHART_CANDLE_EVENT','The chart published an invalid candle-selection event.');
      return;
    }

    // Chart candles select the display timeframe only.
    if (
      detail.symbol !== 'EURUSD' ||
      !['M5', 'M15', 'H1', 'H4', 'D1'].includes(detail.timeframe)
    ) return;

    if (!latestSnapshot) {
      requestMultiTimeframeAnalysis();
      return;
    }

    publishSelectedChartAnalysis(detail.timeframe);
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

  window.addEventListener(
    'tensofx:multi-timeframe-analysis-updated',
    handleMultiTimeframeAnalysisUpdate
  );

  window.addEventListener(
    'tensofx:connection-state-updated',
    requestMultiTimeframeAnalysis
  );

  window.addEventListener(
    'online',
    requestMultiTimeframeAnalysis
  );

  window.addEventListener(
    'load',
    requestMultiTimeframeAnalysis,
    { once: true }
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
        latest_snapshot: latestSnapshot,
        latest_interruption: latestInterruption,
        analysis_run_in_progress: analysisRunInProgress,
        analysis_run_pending: analysisRunPending,
        requested_runs: requestedRuns,
        archive_snapshot_in_progress: archiveSnapshotInProgress,
        connection_state: latestConnectionState
      };
    },

    getLatestAnalysis() {
      return latestAnalysis;
    },

    getLatestSnapshot() {
      return latestSnapshot;
    },

    requestMultiTimeframeAnalysis,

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
      if (latestSnapshot) {
        renderMultiTimeframeSnapshot(latestSnapshot);
        return true;
      }

      if (!latestAnalysis) return false;
      renderAnalysis(latestAnalysis);
      return true;
    }
  });

  console.info(
    `TensoFx Analysis Controller v${VERSION} initialised.`
  );

})();
