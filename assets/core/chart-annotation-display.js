(() => {
  'use strict';

  /*
   * TensoFx — Intelligent Chart Annotation Display
   * Version: 1.3.2
   *
   * Responsibilities:
   * - Preserve complete fresh annotation and setup collections.
   * - Use explicit setup IDs for annotation association.
   * - Respect setup lifecycle and annotation relevance.
   * - Display only eligible setup-related annotations.
   * - Retain safe historical annotations during interruptions.
   * - Preserve original annotation lifecycle and source timestamps.
   * - Never modify the original analysis result.
   *
   * There is one Intelligent Setup-Focused Display.
   * There is no Advanced Analysis mode.
   */

  const VERSION = '1.3.2';

  const ACTIVE_SETUP_STATUSES = new Set([
    'FORMING',
    'QUALIFIED'
  ]);

  const TERMINAL_SETUP_STATUSES = new Set([
    'INVALIDATED',
    'EXPIRED'
  ]);

  const VALID_RELEVANCE = new Set([
    'NONE',
    'SUPPORTING',
    'PRIMARY',
    'INVALIDATION'
  ]);

  let lastFreshAnnotations = [];
  let lastFreshSetups = [];

  let lastFreshSymbol = null;
  let lastFreshTimeframe = null;

  let isStale = false;
  let lastObservedMarketStatus = 'UNKNOWN';
  let lastObservedFreshness = 'UNKNOWN';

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

  function isValidIdentity(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function getSetupIds(annotation) {
    if (!Array.isArray(annotation?.setup_ids)) {
      return [];
    }

    return [
      ...new Set(
        annotation.setup_ids.filter(isValidIdentity)
      )
    ];
  }

  function getAnnotationRelevance(annotation) {
    const direct = normaliseText(annotation?.setup_relevance);

    const nested = normaliseText(
      annotation?.display?.setup_relevance
    );

    const relevance = VALID_RELEVANCE.has(direct)
      ? direct
      : nested;

    return VALID_RELEVANCE.has(relevance)
      ? relevance
      : 'NONE';
  }

  function isEligibleSetup(setup, symbol, timeframe) {
    if (!setup || typeof setup !== 'object') {
      return false;
    }

    if (
      setup.timeframe !== timeframe ||
      (
        setup.symbol &&
        setup.symbol !== symbol
      )
    ) {
      return false;
    }

    const status = normaliseText(setup.status);

    if (TERMINAL_SETUP_STATUSES.has(status)) {
      return false;
    }

    return ACTIVE_SETUP_STATUSES.has(status);
  }

  /*
   * Associations are accepted only through explicit setup IDs.
   *
   * Evidence overlap, chart proximity and display labels
   * must never be used to invent a setup relationship.
   */

  function findRelatedSetups(annotation) {
    const explicitIds = getSetupIds(annotation);

    if (explicitIds.length === 0) {
      return [];
    }

    const relevance = getAnnotationRelevance(annotation);

    if (relevance === 'NONE') {
      return [];
    }

    const related = [];
        for (const setup of lastFreshSetups) {
      if (!explicitIds.includes(setup.setup_id)) {
        continue;
      }

      if (
        !isEligibleSetup(
          setup,
          lastFreshSymbol,
          lastFreshTimeframe
        )
      ) {
        continue;
      }

      const status = normaliseText(setup.status);

      /*
       * A FORMING setup may display only an explicitly
       * designated primary component or invalidation.
       *
       * Supporting evidence alone is not sufficient.
       */

      if (
        status === 'FORMING' &&
        !['PRIMARY', 'INVALIDATION'].includes(relevance)
      ) {
        continue;
      }

      if (
        !['PRIMARY', 'SUPPORTING', 'INVALIDATION'].includes(
          relevance
        )
      ) {
        continue;
      }

      related.push(setup);
    }

    return related;
  }

  function getAnnotationsForCurrentChart() {
    const state = getCurrentChartState();

    if (!state) {
      return [];
    }

    if (
      state.symbol !== lastFreshSymbol ||
      state.timeframe !== lastFreshTimeframe
    ) {
      return [];
    }

    return lastFreshAnnotations.filter(annotation =>
      annotation &&
      annotation.symbol === state.symbol &&
      annotation.timeframe === state.timeframe
    );
  }

  /*
   * Create display copies only.
   *
   * Original analysis annotations and setup records
   * remain unchanged.
   */

  function createDisplayAnnotation(annotation, relatedSetups) {
    const setupIds = relatedSetups
      .map(setup => setup.setup_id)
      .filter(isValidIdentity);

    const copy = {
       ...annotation,
      setup_ids: setupIds,
      setup_relevance: getAnnotationRelevance(annotation),
      data_freshness: isStale ? 'STALE' : 'FRESH'
    };

    if (annotation.display) {
      copy.display = {
        ...annotation.display,
        setup_relevance: copy.setup_relevance
      };
    }

    /*
     * Preserve the original source timestamp and lifecycle.
     * Mark retained market data stale without changing
     * the annotation's analytical status.
     */

    if (annotation.market_data) {
      copy.market_data = {
        ...annotation.market_data,
        data_status: isStale
          ? 'STALE'
          : (
              annotation.market_data.data_status ||
              'FRESH'
            )
      };
    } else {
      copy.market_data = {
        data_status: isStale ? 'STALE' : 'FRESH'
      };
    }

    return copy;
  }

  function getVisibleAnnotations() {
    const annotations = getAnnotationsForCurrentChart();

    const visible = [];

    for (const annotation of annotations) {
      const relatedSetups = findRelatedSetups(annotation);

      if (relatedSetups.length === 0) {
        continue;
      }

      visible.push(
        createDisplayAnnotation(annotation, relatedSetups)
      );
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
   * Capture a new snapshot only when the analysis engine
   * confirms fresh candle data and verified live eligibility.
   *
   * Non-fresh analysis must not replace the last valid
   * annotation and setup collections.
   */

  function captureFreshAnalysis(event) {
    const result = event?.detail;

    if (!result || typeof result !== 'object') {
      return;
    }

    const freshness = getFreshness(result);
    const marketStatus = normaliseText(result?.market?.status);

    lastObservedFreshness = freshness;
    lastObservedMarketStatus = marketStatus || 'UNKNOWN';

    /*
     * Fresh candle timestamps alone do not make an analysis live-eligible.
     * The MT5 connection, latest tick, heartbeat and connection-state
     * observation must also pass the analysis engine's freshness checks.
     * Keep the last valid live snapshot when any of those checks fail.
     */
    const liveEligible =
      result?.live_eligibility?.allowed === true &&
      result?.connection?.live_eligible === true &&
      normaliseText(result?.connection?.status) === 'LIVE';

    if (
      freshness !== 'FRESH' ||
      marketStatus !== 'OPEN' ||
      !liveEligible
    ) {
      isStale = true;
      return;
    }

    if (
      !isValidIdentity(result.symbol) ||
      !isValidIdentity(result.timeframe)
    ) {
      isStale = true;
      return;
    }

    const symbol = result.symbol;
    const timeframe = result.timeframe;

    const annotations = Array.isArray(result.annotations)
      ? result.annotations.filter(annotation =>
          annotation &&
          typeof annotation === 'object' &&
          annotation.symbol === symbol &&
          annotation.timeframe === timeframe
        )
      : [];

    const setups = Array.isArray(result.setups)
      ? result.setups.filter(setup =>
          setup &&
          typeof setup === 'object' &&
          isValidIdentity(setup.setup_id) &&
          setup.timeframe === timeframe &&
          (
            !setup.symbol ||
            setup.symbol === symbol
          )
        )
      : [];

    lastFreshSymbol = symbol;
    lastFreshTimeframe = timeframe;

    lastFreshAnnotations = annotations;
    lastFreshSetups = setups;

    isStale = false;
  }
    /*
   * CAPTURE PHASE
   *
   * Capture the complete analysis before normal
   * event listeners process the same event.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    captureFreshAnalysis,
    true
  );

  /*
   * DISPLAY PHASE
   *
   * The analysis and chart engines remain independent
   * of individual strategy modules.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    () => {
      renderAnnotations();
    }
  );

  /*
   * MT5 CONNECTION STATE
   *
   * Any loss of verified live eligibility marks the retained
   * annotations stale. A later LIVE event does not clear stale
   * state; only a new fully eligible analysis can do that.
   */

  window.addEventListener(
    'tensofx:connection-state-updated',
    event => {
      const detail = event?.detail;

      const liveEligible =
        detail?.state === 'live' &&
        detail?.marketStatus === 'OPEN' &&
        detail?.liveEligible === true;

      if (!liveEligible) {
        isStale = true;
        renderAnnotations();
      }
    }
  );

  /*
   * ANALYSIS OR CANDLE RETRIEVAL ERRORS
   *
   * Keep the last valid snapshot, but never present it as fresh.
   */

  function handleDataInterruption() {
    isStale = true;
    renderAnnotations();
  }

  window.addEventListener(
    'tensofx:analysis-error',
    handleDataInterruption
  );

  window.addEventListener(
    'tensofx:candles-error',
    handleDataInterruption
  );

  /*
   * OFFLINE
   *
   * Retain the last fresh snapshot.
   * Display copies are marked stale internally.
   */

  window.addEventListener('offline', () => {
    isStale = true;
    renderAnnotations();
  });

  /*
   * ONLINE
   *
   * Internet restoration does not prove that
   * fresh broker data has arrived.
   */

  window.addEventListener('online', () => {
    isStale = true;
    renderAnnotations();
  });

  /*
   * Re-evaluate the display after candle updates.
   * This also handles chart timeframe changes.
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

        observedFreshness: lastObservedFreshness,

        observedMarketStatus: lastObservedMarketStatus,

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
