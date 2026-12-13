
/*
 * TensoFx V4 — Analysis Controller
 * Phase 2.2: Chart-to-Analysis Integration
 * Version: 1.0.0
 *
 * Responsibilities:
 * - Receive verified candle updates from chart-engine.js.
 * - Send candle data to TensoFxAnalysis.
 * - Store the latest structured analysis result.
 * - Publish analysis updates for future UI integration.
 *
 * Safety:
 * - Never invent market data or evidence.
 * - Never create trading signals.
 * - Preserve WAIT when evidence is insufficient.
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

  const VERSION = '1.0.0';

  let processedUpdates = 0;
  let failedUpdates = 0;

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

      if (
        !detail ||
        typeof detail !== 'object'
      ) {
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

      if (
        !result ||
        typeof result !== 'object'
      ) {
        throw new Error(
          'Analysis engine returned an invalid result.'
        );
      }

      window.TensoFxLatestAnalysis = result;

      processedUpdates += 1;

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
        latest_analysis:
          window.TensoFxLatestAnalysis || null
      };
    },

    getLatestAnalysis() {
      return window.TensoFxLatestAnalysis || null;
    }
  });

  console.info(
    `TensoFx Analysis Controller v${VERSION} initialised.`
  );

})();
