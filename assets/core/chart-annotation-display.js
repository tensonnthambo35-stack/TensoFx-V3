(() => {
  'use strict';

  /*
   * TensoFx — Chart Annotation Display Controller
   * Version: 1.1.0
   *
   * Separates annotation visibility from analytical evidence.
   * The complete analysis annotation collection is never modified.
   * Only the chart's displayed annotations are filtered.
   */

  const MODES = {
    SETUP: 'SETUP',
    ADVANCED: 'ADVANCED'
  };

  let displayMode = MODES.SETUP;
  let lastFreshAnnotations = [];
  let lastFreshSymbol = null;
  let lastFreshTimeframe = null;
  let isStale = false;

  const style = document.createElement('style');

  style.textContent = `
    .tensofx-annotation-controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 7px;
      margin: 8px 0;
    }

    .tensofx-annotation-controls button {
      border: 1px solid #34445a;
      border-radius: 7px;
      padding: 7px 11px;
      background: #111e30;
      color: #aebbd0;
      font-size: 11px;
      cursor: pointer;
    }

    .tensofx-annotation-controls button.active {
      border-color: #54c99a;
      background: #15382f;
      color: #a4f0cf;
    }

    .tensofx-annotation-stale {
      display: none;
      margin: 5px 0;
      padding: 6px 9px;
      border: 1px solid #8b7541;
      border-radius: 6px;
      background: #332b19;
      color: #f0cc79;
      font-size: 11px;
    }

    .tensofx-annotation-stale.visible {
      display: inline-block;
    }
  `;

  document.head.appendChild(style);

  function getImportance(item) {
    return String(item.importance || 'LOW').toUpperCase();
  }

  function getRelevance(item) {
    return String(
      item.setup_relevance || 'NONE'
    ).toUpperCase();
  }

  function hasSetupAssociation(item) {
    const ids = Array.isArray(item.setup_ids)
      ? item.setup_ids
      : [];

    if (ids.length === 0) return false;

    const status = String(
      item.status || 'DETECTED'
    ).toUpperCase();

    const relevance = getRelevance(item);

    return (
      ['QUALIFIED', 'ACTIVE'].includes(status) ||
      ['PRIMARY', 'SUPPORTING', 'INVALIDATION'].includes(relevance)
    );
  }

  function visibleInSetupMode(item) {
    const importance = getImportance(item);
    const relevance = getRelevance(item);

    if (!hasSetupAssociation(item)) return false;

    if (importance === 'CRITICAL') return true;

    if (importance === 'HIGH') return true;

    if (
      importance === 'MEDIUM' &&
      ['PRIMARY', 'SUPPORTING'].includes(relevance)
    ) {
      return true;
    }

    return false;
  }

  function getAnnotationsForCurrentChart() {
    const chart = window.TensoFxChart;

    if (!chart || typeof chart.getState !== 'function') {
      return [];
    }

    const state = chart.getState();

    if (!state) return [];

    if (
      state.symbol !== lastFreshSymbol ||
      state.timeframe !== lastFreshTimeframe
    ) {
      return [];
    }

    return lastFreshAnnotations.filter(
      item =>
        item.symbol === state.symbol &&
        item.timeframe === state.timeframe
    );
  }

  function getVisibleAnnotations() {
    const annotations = getAnnotationsForCurrentChart();

    if (displayMode === MODES.ADVANCED) {
      return annotations.slice();
    }

    return annotations.filter(visibleInSetupMode);
  }

  function renderAnnotations() {
    const chart = window.TensoFxChart;

    if (!chart || typeof chart.setAnnotations !== 'function') {
      return;
    }

    chart.setAnnotations(getVisibleAnnotations());
  }

  function updateControls() {
    document
      .querySelectorAll('[data-tensofx-annotation-mode]')
      .forEach(button => {
        const active =
          button.dataset.tensofxAnnotationMode === displayMode;

        button.classList.toggle('active', active);

        button.setAttribute(
          'aria-pressed',
          active ? 'true' : 'false'
        );
      });
  }

  function updateStaleIndicator() {
    document
      .querySelectorAll('.tensofx-annotation-stale')
      .forEach(indicator => {
        indicator.classList.toggle('visible', isStale);

        indicator.textContent = isStale
          ? 'STALE — Historical annotations retained; wait for fresh analysis.'
          : '';
      });
  }

  function setMode(mode) {
    if (!Object.values(MODES).includes(mode)) return;

    displayMode = mode;

    updateControls();
    renderAnnotations();
  }

  function createControls() {
    const toolbar = document.querySelector('.chart-toolbar');

    if (
      !toolbar ||
      toolbar.querySelector('.tensofx-annotation-controls')
    ) {
      return;
    }

    const controls = document.createElement('div');

    controls.className = 'tensofx-annotation-controls';

    controls.innerHTML = `
      <button
        type="button"
        data-tensofx-annotation-mode="SETUP">
        Setup Focus
      </button>

      <button
        type="button"
        data-tensofx-annotation-mode="ADVANCED">
        Advanced
      </button>
    `;

    controls.addEventListener('click', event => {
      const button = event.target.closest(
        '[data-tensofx-annotation-mode]'
      );

      if (!button) return;

      setMode(button.dataset.tensofxAnnotationMode);
    });

    toolbar.insertAdjacentElement('afterend', controls);

    const chartHost = document.querySelector('.chart-placeholder');

    if (
      chartHost &&
      !chartHost.querySelector('.tensofx-annotation-stale')
    ) {
      const indicator = document.createElement('div');

      indicator.className = 'tensofx-annotation-stale';
      indicator.setAttribute('role', 'status');

      chartHost.insertAdjacentElement('beforebegin', indicator);
    }

    updateControls();
    updateStaleIndicator();
  }

  function getFreshness(result) {
    return String(
      result?.data?.freshness ||
      result?.data_status ||
      result?.freshness ||
      'UNKNOWN'
    ).toUpperCase();
  }

  /*
   * CAPTURE PHASE
   *
   * The chart engine has already registered its normal
   * analysis listener. This capture listener stores the
   * original fresh annotations without modifying them.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    event => {
      const result = event.detail;

      if (!result || typeof result !== 'object') return;

      const freshness = getFreshness(result);

      if (freshness !== 'FRESH') {
        isStale = true;

        updateStaleIndicator();
        return;
      }

      lastFreshSymbol = result.symbol || null;
      lastFreshTimeframe = result.timeframe || null;

      lastFreshAnnotations = Array.isArray(result.annotations)
        ? result.annotations.filter(
            item =>
              item &&
              typeof item === 'object' &&
              item.symbol === lastFreshSymbol &&
              item.timeframe === lastFreshTimeframe
          )
        : [];

      isStale = false;

      updateStaleIndicator();
    },
    true
  );

  /*
   * NORMAL EVENT PHASE
   *
   * The chart engine processes the complete analysis first.
   * This listener then applies display-only filtering through
   * the chart's existing public API.
   *
   * result.annotations remains unchanged.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    () => {
      renderAnnotations();
    }
  );

  window.addEventListener('offline', () => {
    isStale = true;

    updateStaleIndicator();
  });

  window.addEventListener('online', () => {
    /*
     * Internet connectivity returning does not prove
     * that fresh market data has arrived.
     */
    isStale = true;

    updateStaleIndicator();
  });

  window.TensoFxAnnotationDisplay = {
    setMode,

    getState() {
      return {
        version: '1.1.0',
        mode: displayMode,
        stale: isStale,
        storedAnnotations: lastFreshAnnotations.length,
        visibleAnnotations: getVisibleAnnotations().length,
        symbol: lastFreshSymbol,
        timeframe: lastFreshTimeframe
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      createControls,
      { once: true }
    );
  } else {
    createControls();
  }

  console.info(
    'TensoFx annotation display controller v1.1.0 initialised.'
  );
})();
