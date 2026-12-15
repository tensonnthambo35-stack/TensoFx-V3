
(() => {
  'use strict';

  /*
   * TensoFx — Chart Annotation Display Controller
   * Version: 1.0.0
   *
   * Separates annotation visibility from detection.
   * Does not modify strategy evidence or generate trade signals.
   */

  const MODES = {
    SETUP: 'SETUP',
    ADVANCED: 'ADVANCED'
  };

  let displayMode = MODES.SETUP;
  let lastFreshAnnotations = [];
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
    const associated = hasSetupAssociation(item);

    if (!associated) return false;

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

  function getVisibleAnnotations() {
    if (displayMode === MODES.ADVANCED) {
      return lastFreshAnnotations.slice();
    }

    return lastFreshAnnotations.filter(
      visibleInSetupMode
    );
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

    if (!toolbar || toolbar.querySelector('.tensofx-annotation-controls')) {
      return;
    }

    const controls = document.createElement('div');

    controls.className = 'tensofx-annotation-controls';

    controls.innerHTML = `
      <button type="button"
        data-tensofx-annotation-mode="SETUP">
        Setup Focus
      </button>

      <button type="button"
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

    if (chartHost && !chartHost.querySelector('.tensofx-annotation-stale')) {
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
   * Capture phase runs before the chart engine's normal
   * analysis listener. This allows display filtering without
   * changing the analysis engine or strategy modules.
   */

  window.addEventListener(
    'tensofx:analysis-updated',
    event => {
      const result = event.detail;

      if (!result || typeof result !== 'object') return;

      const freshness = getFreshness(result);

      if (freshness !== 'FRESH') {
        isStale = true;

        result.annotations = getVisibleAnnotations();

        updateStaleIndicator();
        return;
      }

      if (Array.isArray(result.annotations)) {
        lastFreshAnnotations = result.annotations.filter(
          item =>
            item &&
            typeof item === 'object' &&
            item.symbol === result.symbol &&
            item.timeframe === result.timeframe
        );
      }

      isStale = false;

      result.annotations = getVisibleAnnotations();

      updateStaleIndicator();
    },
    true
  );

  window.addEventListener('offline', () => {
    isStale = true;

    updateStaleIndicator();
  });

  window.addEventListener('online', () => {
    /*
     * Do not declare data fresh merely because internet
     * connectivity has returned. Wait for fresh analysis.
     */
    isStale = true;

    updateStaleIndicator();
  });

  window.TensoFxAnnotationDisplay = {
    setMode,

    getState() {
      return {
        mode: displayMode,
        stale: isStale,
        storedAnnotations: lastFreshAnnotations.length,
        visibleAnnotations: getVisibleAnnotations().length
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
    'TensoFx annotation display controller initialised.'
  );
})();
