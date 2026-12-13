
/*
 * TensoFX V4 — Analysis Controller
 * Phase 2.2: Chart-to-Analysis and Analyst UI Integration
 * Version: 1.1.0
 *
 * Responsibilities:
 * - Receive verified candle updates from chart-engine.js.
 * - Send candle data to TensoFxAnalysis.
 * - Store the latest structured analysis result.
 * - Display analysis results in the Analyst interface.
 * - Publish analysis updates for other application components.
 *
 * Safety:
 * - Never invent market data or evidence.
 * - Never create trading signals.
 * - Preserve WAIT when evidence is insufficient.
 * - Clearly distinguish stale data from fresh data.
 * - Isolate analysis errors from the chart engine.
 */

(() => {
  'use strict';

  if (window.TensoFxAnalysisController) {
    console.warn(
      'TensoFx Analysis Controller is already loaded.'
    );
    return;
  }

  const VERSION = '1.1.0';

  let processedUpdates = 0;
  let failedUpdates = 0;
  let latestAnalysis = null;

  function getElement(selector) {
    return document.querySelector(selector);
  }

  function formatAge(seconds) {
    if (
      typeof seconds !== 'number' ||
      !Number.isFinite(seconds) ||
      seconds < 0
    ) {
      return 'Unknown';
    }

    if (seconds < 60) {
      return `${Math.floor(seconds)} seconds`;
    }

    if (seconds < 3600) {
      return `${Math.floor(seconds / 60)} minutes`;
    }

    if (seconds < 86400) {
      return `${Math.floor(seconds / 3600)} hours`;
    }

    return `${Math.floor(seconds / 86400)} days`;
  }

  function formatDate(value) {
    if (!value || typeof value !== 'string') {
      return 'Unknown';
    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      return 'Unknown';
    }

    return date.toLocaleString();
  }

  function getDataStatus(result) {
    const freshness = result.data?.freshness || 'UNKNOWN';
    const marketStatus = result.market?.status || 'UNKNOWN';

    if (marketStatus === 'CLOSED' || freshness === 'MARKET_CLOSED') {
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

  function buildAnalysisMessage(result) {
    const data = result.data || {};
    const market = result.market || {};
    const context = result.market_context || {};
    const modules = result.modules || {};

    const status = getDataStatus(result);
    const sessions = Array.isArray(market.active_sessions)
      ? market.active_sessions.join(', ')
      : '';

    const evidenceCount = Array.isArray(result.evidence)
      ? result.evidence.length
      : 0;

    const registeredCount = Array.isArray(modules.registered)
      ? modules.registered.length
      : 0;

    const executedCount = Array.isArray(modules.executed)
      ? modules.executed.length
      : 0;

    const lines = [
      `TENSOFX ANALYSIS — ${result.symbol} ${result.timeframe}`,
      '',
      `DATA STATUS: ${status}`,
      `Market: ${market.status || 'UNKNOWN'}`,
      `Session: ${market.session_label || 'UNKNOWN'}`,
      `Active sessions: ${sessions || 'None verified'}`,
      '',
      `Directional bias: ${result.bias || 'NEUTRAL'}`,
      `Decision: ${result.decision || 'WAIT'}`,
      `Evidence quality: ${result.evidence_quality || 'INSUFFICIENT'}`,
      '',
      'MARKET CONTEXT',
      `Trend: ${context.trend || 'UNASSESSED'}`,
      `Structure: ${context.structure || 'UNASSESSED'}`,
      `Volatility: ${context.volatility || 'UNASSESSED'}`,
      `Session context: ${context.session || 'UNASSESSED'}`,
      '',
      'DATA DETAILS',
      `Candles analysed: ${data.candle_count ?? 0}`,
      `Latest candle: ${formatDate(data.last_candle_at)}`,
      `Latest candle age: ${formatAge(data.candle_age_seconds)}`,
      `Worker receipt age: ${formatAge(data.receipt_age_seconds)}`,
      '',
      'ANALYSIS MODULES',
      `Registered: ${registeredCount}`,
      `Executed: ${executedCount}`,
      `Verified evidence items: ${evidenceCount}`
    ];

    if (market.status === 'CLOSED') {
      lines.push(
        '',
        'The Forex market is closed. Historical candle analysis may be displayed, but this is not a live trading confirmation.'
      );
    } else if (status === 'STALE DATA') {
      lines.push(
        '',
        'The latest candle data is too old for current market decisions. WAIT.'
      );
    } else if (status !== 'FRESH DATA') {
      lines.push(
        '',
        'Data freshness has not been verified. WAIT.'
      );
    }

    if (registeredCount === 0) {
      lines.push(
        '',
        'Technical strategy modules have not yet been registered. Directional bias remains NEUTRAL and the decision remains WAIT.'
      );
    }

    if (Array.isArray(result.warnings) && result.warnings.length) {
      lines.push('', 'WARNINGS');

      result.warnings.forEach(warning => {
        if (typeof warning === 'string') {
          lines.push(`- ${warning}`);
        } else if (warning && warning.message) {
          lines.push(`- ${warning.message}`);
        }
      });
    }

    lines.push(
      '',
      `Analysis generated: ${formatDate(result.generated_at)}`,
      'TensoFx provides analytical assistance only. No live trades are executed.'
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

    // Protect the analysis display from the legacy
    // connection-status placeholder in app.js.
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
        bars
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
          freshness: result.data
            ? result.data.freshness
            : 'UNKNOWN'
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
        latest_analysis: latestAnalysis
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
