
(() => {
  'use strict';

  /*
   * TensoFx — Intelligent Chart Annotation Display
   * Version: 1.2.0
   *
   * Responsibilities:
   * - Preserve the complete fresh annotation collection.
   * - Associate annotations with relevant developing or
   *   qualified setups using shared evidence.
   * - Display only relevant setup-associated annotations.
   * - Retain historical annotations during data interruptions.
   * - Never modify the original analysis result.
   *
   * There is no Advanced Analysis display mode.
   * There are no visible technical stale-data messages.
   */

  const VERSION = '1.2.0';

  let lastFreshAnnotations = [];
  let lastFreshSetups = [];

  let lastFreshSymbol = null;
  let lastFreshTimeframe = null;

  let isStale = false;

  function normaliseText(value) {
    return String(value || '').trim().toUpperCase();
  }

  function getFreshness(result) {
    return normaliseText(
      result?.data?.freshness ||
      result?.data_status ||
      result?.freshness ||
      'UNKNOWN'
    );
  }

  function getCurrentChartState() {
    const chart = window.TensoFxChart;

    if (!chart || typeof chart.getState !== 'function') {
      return null;
    }

    return chart.getState() || null;
  }

  function getCurrentEvidenceIds(item) {
    return Array.isArray(item?.evidence_ids)
      ? item.evidence_ids.filter(
          value => typeof value === 'string' && value.length > 0
        )
      : [];
  }

  function getSupportingConcepts(setup) {
    return Array.isArray(setup?.supporting_concepts)
      ? setup.supporting_concepts.map(normaliseText)
      : [];
  }

  function isDisplayEligibleSetup(setup, symbol, timeframe) {
    if (!setup || typeof setup !== 'object') {
      return false;
    }

    if (
      setup.timeframe !== timeframe ||
      setup.status === 'INVALIDATED' ||
      setup.status === 'EXPIRED'
    ) {
      return false;
    }

    const status = normaliseText(setup.status);

    return (
      status === 'FORMING' ||
      status === 'QUALIFIED'
    );
  }

  /*
   * Match an annotation to a setup using evidence references
   * or an explicitly listed supporting concept.
   *
   * No setup association is invented when neither relationship
   * is present.
   */

  function findRelatedSetups(annotation) {
    const annotationEvidence = getCurrentEvidenceIds(annotation);
    const related = [];

    for (const setup of lastFreshSetups) {
      if (
        !isDisplayEligibleSetup(
          setup,
          lastFreshSymbol,
          lastFreshTimeframe
        )
      ) {
        continue;
      }

      const setupEvidence = getCurrentEvidenceIds(setup);

      const sharedEvidence = annotationEvidence.some(
        id => setupEvidence.includes(id)
      );

      const supportingConcepts = getSupportingConcepts(setup);

      const matchingConcept = supportingConcepts.includes(
        normaliseText(annotation.concept_id)
      );

      if (sharedEvidence || matchingConcept) {
        related.push({
          setup,
          relationship: sharedEvidence
            ? 'EVIDENCE_MATCH'
            : 'SUPPORTING_CONCEPT'
        });
      }
    }

    return related;
  }

  function getAnnotationsForCurrentChart() {
    const state = getCurrentChartState();

    if (!state) return [];

    if (
      state.symbol !== lastFreshSymbol ||
      state.timeframe !== lastFreshTimeframe
    ) {
      return [];
    }

    return lastFreshAnnotations.filter(item =>
      item &&
      item.symbol === state.symbol &&
      item.timeframe === state.timeframe
    );
  }

  /*
   * Only annotations connected to a relevant setup
   * are displayed.
   *
   * The original annotation objects are not modified.
   */

  function getVisibleAnnotations() {
    const annotations = getAnnotationsForCurrentChart();

    const visible = [];

    for (const annotation of annotations) {
      const relatedSetups = findRelatedSetups(annotation);

      if (relatedSetups.length === 0) {
        continue;
      }

      const setupIds = relatedSetups
        .map(item => item.setup.setup_id)
        .filter(Boolean);

      const isQualified = relatedSetups.some(
        item => normaliseText(item.setup.status) === 'QUALIFIED'
      );

      visible.push({
        ...annotation,

        setup_ids: setupIds,

        setup_relevance: isQualified
          ? 'PRIMARY'
          : 'SUPPORTING',

        importance: isQualified
          ? 'HIGH'
          : 'MEDIUM',

        data_freshness: isStale
          ? 'STALE'
          : 'FRESH'
      });
    }

    return visible;
  }

  function renderAnnotations() {
    const chart = window.TensoFxChart;

    if (!chart || typeof chart.setAnnotations !== 'function') {
      return;
    }

    chart.setAnnotations(getVisibleAnnotations());
  }

  /*
   * Preserve the complete annotation and setup collections
   * only when the analysis engine confirms fresh data.
   */

  function captureFreshAnalysis(event) {
    const result = event.detail;

    if (!result || typeof result !== 'object') {
      return;
    }

    const freshness = getFreshness(result);

    if (freshness !== 'FRESH') {
      isStale = true;
      return;
    }

    lastFreshSymbol = result.symbol || null;
    lastFreshTimeframe = result.timeframe || null;

    lastFreshAnnotations = Array.isArray(result.annotations)
      ? result.annotations.filter(item =>
          item &&
          typeof item === 'object' &&
          item.symbol === lastFreshSymbol &&
          item.timeframe === lastFreshTimeframe
        )
      : [];

    lastFreshSetups = Array.isArray(result.setups)
      ? result.setups.filter(item =>
          item &&
          typeof item === 'object' &&
          item.timeframe === lastFreshTimeframe
        )
      : [];

    isStale = false;
  }

  /*
   * CAPTURE PHASE
   *
   * Store the complete analysis before the chart's
   * normal event listener processes it.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    captureFreshAnalysis,
    true
  );

  /*
   * NORMAL EVENT PHASE
   *
   * The chart engine processes the original collection.
   * This controller then applies display filtering.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    () => {
      renderAnnotations();
    }
  );

  /*
   * OFFLINE
   *
   * Preserve the last fresh annotation collection.
   * Mark displayed copies as stale internally.
   */

  window.addEventListener('offline', () => {
    isStale = true;
    renderAnnotations();
  });

  /*
   * ONLINE
   *
   * Restored internet connectivity does not prove
   * that fresh broker data has arrived.
   */

  window.addEventListener('online', () => {
    isStale = true;
    renderAnnotations();
  });

  /*
   * Candle updates may occur after a timeframe change.
   * Re-evaluate visibility against the current chart.
   */

  window.addEventListener(
    'tensofx:candles-updated',
    () => {
      renderAnnotations();
    }
  );

  /*
   * Public interface for the chart and diagnostics.
   */

  window.TensoFxAnnotationDisplay = Object.freeze({

    refresh() {
      renderAnnotations();
    },

    getState() {
      return {
        version: VERSION,
        mode: 'INTELLIGENT',
        stale: isStale,

        storedAnnotations: lastFreshAnnotations.length,

        storedSetups: lastFreshSetups.length,

        visibleAnnotations: getVisibleAnnotations().length,

        symbol: lastFreshSymbol,

        timeframe: lastFreshTimeframe
      };
    }
  });

  console.info(
    `TensoFx intelligent annotation display v${VERSION} initialised.`
  );

})();
