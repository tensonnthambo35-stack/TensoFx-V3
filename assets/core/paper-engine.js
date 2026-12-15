
(() => {
  'use strict';

  const STORAGE_KEY = 'tensofx.paperRisk.v2';

  const defaults = {
    balance: 15,
    currency: 'USD',
    riskMode: 'fixed',
    riskValue: 1.50,
    dailyLossLimit: 10
  };

  let settings = { ...defaults };
  let approvedRisk = false;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

    if (saved && typeof saved === 'object') {
      settings = { ...defaults, ...saved };
    }
  } catch (error) {
    console.warn('Paper settings could not be restored.', error);
  }

  const $ = id => document.getElementById(id);

  const number = value => {
    const result = Number(value);
    return Number.isFinite(result) ? result : NaN;
  };

  const money = value =>
    '$' + Number(value || 0).toFixed(2);

  function node(tag, className, text) {
    const el = document.createElement(tag);

    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;

    return el;
  }

  function metric(label, value) {
    const row = node('div', 'pe-metric');
    row.append(
      node('span', '', label),
      node('strong', '', value)
    );
    return row;
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      return true;
    } catch (error) {
      console.error('Could not save paper account settings.', error);
      return false;
    }
  }

  function installStyles() {
    if ($('paperEngineStyles')) return;

    const style = node('style');
    style.id = 'paperEngineStyles';

    style.textContent = `
      .pe-engine {
        border-top: 1px solid #26364d;
        margin-top: 20px;
        padding-top: 18px;
      }

      .pe-grid {
        display: grid;
        grid-template-columns: repeat(2,minmax(0,1fr));
        gap: 10px;
      }

      .pe-field {
        min-width: 0;
        margin: 9px 0;
      }

      .pe-field label {
        display: block;
        color: #aab7c9;
        font-size: 10px;
        margin-bottom: 6px;
      }

      .pe-field input,
      .pe-field select {
        width: 100%;
        min-width: 0;
        font-size: 11px;
      }

      .pe-result {
        padding: 13px;
        border: 1px solid #30435d;
        border-radius: 11px;
        background: #101c2e;
        margin-top: 12px;
      }

      .pe-result > strong {
        display: block;
        font-size: 12px;
        margin-bottom: 8px;
      }

      .pe-result p {
        font-size: 10px;
        line-height: 1.6;
        color: #aab7c9;
        margin: 7px 0;
      }

      .pe-actions {
        display: grid;
        gap: 8px;
        margin-top: 12px;
      }

      .pe-muted {
        font-size: 9px;
        color: #8291a6;
        line-height: 1.6;
      }

      .pe-metric {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 0;
        border-bottom: 1px solid #1d2b40;
        font-size: 10px;
      }

      .pe-metric span {
        color: #91a0b6;
      }

      .pe-metric strong {
        text-align: right;
      }

      .pe-warning {
        border-color: #80642e;
      }

      .pe-danger {
        border-color: #713d45;
      }

      @media(max-width:360px) {
        .pe-grid {
          grid-template-columns: 1fr;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function addField(grid, id, label, type, options = {}) {
    const wrapper = node('div', 'pe-field');
    const labelNode = node('label', '', label);

    labelNode.htmlFor = id;

    let input;

    if (options.choices) {
      input = document.createElement('select');

      options.choices.forEach(choice => {
        const option = node('option', '', choice.label);
        option.value = choice.value;
        input.appendChild(option);
      });
    } else {
      input = document.createElement('input');
      input.type = type || 'number';

      if (options.min !== undefined) input.min = options.min;
      if (options.max !== undefined) input.max = options.max;
      if (options.step !== undefined) input.step = options.step;
      if (options.placeholder) input.placeholder = options.placeholder;
    }

    input.id = id;

    wrapper.append(labelNode, input);
    grid.appendChild(wrapper);

    return input;
  }

  function buildInterface(panel) {
    if ($('paperEngineInterface')) return true;

    installStyles();

    const host = node('div');
    host.id = 'paperEngineInterface';
    host.className = 'pe-engine';

    const accountHeading = node('div', 'panel-heading');
    const accountTitle = node('div');

    accountTitle.append(
      node('span', 'eyebrow', 'YOUR VIRTUAL ACCOUNT'),
      node('h2', '', 'Account configuration')
    );

    accountHeading.append(
      accountTitle,
      node('span', 'tag', 'PERSONALISED')
    );

    const accountDescription = node(
      'p',
      'muted',
      'Choose the virtual capital and risk limits that reflect your intended trading account.'
    );

    const accountGrid = node('div', 'pe-grid');

    const balance = addField(
      accountGrid,
      'peBalance',
      'Starting balance (USD)',
      'number',
      { min: '0.01', step: '0.01' }
    );

    const riskMode = addField(
      accountGrid,
      'peRiskMode',
      'Risk preference',
      'select',
      {
        choices: [
          { value: 'fixed', label: 'Fixed dollar amount' },
          { value: 'percent', label: 'Percentage of balance' }
        ]
      }
    );

    const riskValue = addField(
      accountGrid,
      'peRiskValue',
      'Preferred risk ($)',
      'number',
      { min: '0.01', step: '0.01' }
    );

    const dailyLimit = addField(
      accountGrid,
      'peDailyLimit',
      'Daily loss limit (%)',
      'number',
      { min: '0.1', max: '100', step: '0.1' }
    );

    const accountSummary = node('div', 'pe-result');
    accountSummary.id = 'peAccountSummary';

    const saveButton = node(
      'button',
      'btn btn-primary full',
      'Save account settings'
    );

    saveButton.type = 'button';
    saveButton.id = 'peSaveAccount';

    const accountActions = node('div', 'pe-actions');
    accountActions.appendChild(saveButton);

    const accountNote = node(
      'p',
      'pe-muted',
      'Settings are saved on this device. They are not yet synchronised between devices or stored in your online account.'
    );

    const divider = document.createElement('hr');
    divider.style.cssText =
      'border:0;border-top:1px solid #26364d;margin:20px 0';

    const riskHeading = node('div', 'panel-heading');
    const riskTitle = node('div');

    riskTitle.append(
      node('span', 'eyebrow', 'STRUCTURAL STOP-LOSS'),
      node('h2', '', 'Position risk calculator')
    );

    riskHeading.append(
      riskTitle,
      node('span', 'tag', 'PRE-TRADE CHECK')
    );

    const riskDescription = node(
      'p',
      'muted',
      'Enter the intended trade and verified broker specifications. The stop-loss must represent technical invalidation.'
    );

    const tradeGrid = node('div', 'pe-grid');

    addField(tradeGrid, 'peSymbol', 'Instrument', 'text', {
      placeholder: 'EURUSD'
    });

    addField(tradeGrid, 'peDirection', 'Direction', 'select', {
      choices: [
        { value: 'BUY', label: 'BUY' },
        { value: 'SELL', label: 'SELL' }
      ]
    });

    addField(tradeGrid, 'peEntry', 'Entry price', 'number', {
      step: 'any',
      placeholder: 'Entry'
    });

    addField(tradeGrid, 'peStop', 'Structural stop-loss', 'number', {
      step: 'any',
      placeholder: 'Stop-loss'
    });

    addField(tradeGrid, 'peTarget', 'Take-profit (optional)', 'number', {
      step: 'any',
      placeholder: 'Target'
    });

    addField(tradeGrid, 'pePipSize', 'Price unit / pip size', 'number', {
      step: 'any',
      placeholder: 'Verified value'
    });

    addField(
      tradeGrid,
      'pePipValue',
      'Pip value per 1.00 lot (USD)',
      'number',
      { step: 'any', placeholder: 'Verified value' }
    );

    addField(
      tradeGrid,
      'peMinLot',
      'Broker minimum lot',
      'number',
      { step: 'any', placeholder: 'Verified value' }
    );

    addField(
      tradeGrid,
      'peLotStep',
      'Broker lot increment',
      'number',
      { step: 'any', placeholder: 'Verified value' }
    );

    const calculateButton = node(
      'button',
      'btn btn-primary full',
      'Calculate position risk'
    );

    calculateButton.type = 'button';
    calculateButton.id = 'peCalculate';

    const calculationActions = node('div', 'pe-actions');
    calculationActions.appendChild(calculateButton);

    const result = node('div', 'pe-result');
    result.id = 'peCalculationResult';
    result.setAttribute('aria-live', 'polite');

    result.append(
      node('strong', '', 'Awaiting trade details'),
      node('p', '', 'Complete the required fields to assess position sizing.')
    );

    const brokerNote = node(
      'p',
      'pe-muted',
      'Broker specifications must be verified for each instrument. Estimates exclude spread, commission, slippage and currency conversion costs.'
    );

    host.append(
      accountHeading,
      accountDescription,
      accountGrid,
      accountSummary,
      accountActions,
      accountNote,
      divider,
      riskHeading,
      riskDescription,
      tradeGrid,
      calculationActions,
      result,
      brokerNote
    );

    panel.appendChild(host);

    balance.value = settings.balance;
    riskMode.value = settings.riskMode;
    riskValue.value = settings.riskValue;
    dailyLimit.value = settings.dailyLossLimit;

    updateRiskLabel();
    updateAccountSummary();

    riskMode.addEventListener('change', () => {
      updateRiskLabel();
      updateAccountSummary();
    });

    [balance, riskValue, dailyLimit].forEach(input => {
      input.addEventListener('input', updateAccountSummary);
    });

    saveButton.addEventListener('click', saveAccount);
    calculateButton.addEventListener('click', calculateRisk);

    return true;
  }

  function updateRiskLabel() {
    const label = document.querySelector('label[for="peRiskValue"]');
    const mode = $('peRiskMode')?.value;

    if (label) {
      label.textContent = mode === 'fixed'
        ? 'Preferred risk ($)'
        : 'Preferred risk (%)';
    }
  }

  function updateAccountSummary() {
    const balance = number($('peBalance')?.value);
    const riskValue = number($('peRiskValue')?.value);
    const mode = $('peRiskMode')?.value;
    const summary = $('peAccountSummary');

    if (!summary) return;

    if (!(balance > 0) || !(riskValue > 0)) {
      summary.textContent =
        'Enter a valid balance and risk preference.';
      return;
    }

    const riskCash = mode === 'fixed'
      ? riskValue
      : balance * riskValue / 100;

    const riskPercent = riskCash / balance * 100;

    summary.replaceChildren(
      metric('Virtual balance', money(balance)),
      metric('Preferred risk', money(riskCash)),
      metric('Balance at risk', riskPercent.toFixed(2) + '%')
    );
  }

  function saveAccount() {
    const balance = number($('peBalance').value);
    const riskValue = number($('peRiskValue').value);
    const dailyLossLimit = number($('peDailyLimit').value);
    const riskMode = $('peRiskMode').value;

    if (
      !(balance > 0) ||
      !(riskValue > 0) ||
      !(dailyLossLimit > 0) ||
      dailyLossLimit > 100 ||
      !['fixed', 'percent'].includes(riskMode) ||
      (riskMode === 'percent' && riskValue > 100)
    ) {
      showResult(
        'INVALID ACCOUNT SETTINGS',
        'Enter a positive balance, a valid risk preference and a daily loss limit between 0.1% and 100%.',
        'pe-danger'
      );
      return;
    }

    settings = {
      balance,
      currency: 'USD',
      riskMode,
      riskValue,
      dailyLossLimit
    };

    if (!saveSettings()) {
      showResult(
        'SETTINGS NOT SAVED',
        'Your browser could not store these settings. Check browser storage permissions.',
        'pe-danger'
      );
      return;
    }

    approvedRisk = false;

    updateAccountSummary();
    updateDashboardBalance();

    showResult(
      'ACCOUNT SETTINGS SAVED',
      'Your personalised virtual balance and risk preferences have been saved on this device.'
    );
  }

  function updateDashboardBalance() {
    const balance = money(settings.balance);

    if ($('paperBalance')) {
      $('paperBalance').textContent = balance;
    }

    if ($('paperEquity')) {
      $('paperEquity').textContent = balance;
    }

    if ($('paperAccountStatus')) {
      $('paperAccountStatus').textContent =
        'Configured virtual starting balance';
    }
  }

  function showResult(title, message, className = '') {
    const result = $('peCalculationResult');
    if (!result) return;

    result.className = 'pe-result ' + className;

    result.replaceChildren(
      node('strong', '', title),
      node('p', '', message)
    );
  }

  function calculateRisk() {
    approvedRisk = false;

    const symbol = $('peSymbol').value.trim().toUpperCase();
    const direction = $('peDirection').value;
    const entry = number($('peEntry').value);
    const stop = number($('peStop').value);
    const target = number($('peTarget').value);
    const pipSize = number($('pePipSize').value);
    const pipValue = number($('pePipValue').value);
    const minLot = number($('peMinLot').value);
    const lotStep = number($('peLotStep').value);

    if (!/^[A-Z0-9._-]{1,20}$/.test(symbol)) {
      showResult(
        'INVALID INSTRUMENT',
        'Enter a valid instrument symbol, such as EURUSD.',
        'pe-danger'
      );
      return;
    }

    if (
      !(entry > 0) ||
      !(stop > 0) ||
      !(pipSize > 0) ||
      !(pipValue > 0) ||
      !(minLot > 0) ||
      !(lotStep > 0)
    ) {
      showResult(
        'NOT EXECUTABLE',
        'Complete all required trade and broker specification fields using positive values.',
        'pe-danger'
      );
      return;
    }

    if (
      (direction === 'BUY' && stop >= entry) ||
      (direction === 'SELL' && stop <= entry)
    ) {
      showResult(
        'INVALID STOP-LOSS',
        'A BUY stop must be below entry. A SELL stop must be above entry.',
        'pe-danger'
      );
      return;
    }

    if (
      Number.isFinite(target) &&
      target > 0 &&
      (
        (direction === 'BUY' && target <= entry) ||
        (direction === 'SELL' && target >= entry)
      )
    ) {
      showResult(
        'INVALID TAKE-PROFIT',
        'The target must be beyond entry in the intended trade direction.',
        'pe-danger'
      );
      return;
    }

    const stepUnits = minLot / lotStep;

    if (Math.abs(stepUnits - Math.round(stepUnits)) > 1e-8) {
      showResult(
        'INVALID BROKER SPECIFICATIONS',
        'The minimum lot is not aligned with the supplied lot increment. Verify the broker specifications.',
        'pe-danger'
      );
      return;
    }

    const stopPips = Math.abs(entry - stop) / pipSize;
    const riskPerLot = stopPips * pipValue;

    const preferredRisk = settings.riskMode === 'fixed'
      ? settings.riskValue
      : settings.balance * settings.riskValue / 100;

    const rawLots = preferredRisk / riskPerLot;

    const roundedLots =
      Math.floor((rawLots + 1e-10) / lotStep) * lotStep;

    const minimumLotRisk = riskPerLot * minLot;

    const requiredRiskPercent =
      minimumLotRisk / settings.balance * 100;

    const precision = Math.min(
      8,
      Math.max(0, (String(lotStep).split('.')[1] || '').length)
    );

    if (roundedLots + 1e-10 < minLot) {
      const result = $('peCalculationResult');

      result.className = 'pe-result pe-warning';

      result.replaceChildren(
        node('strong', '', 'RISK WARNING — MINIMUM LOT EXCEEDS PREFERENCE'),
        metric('Instrument', symbol),
        metric('Stop distance', stopPips.toFixed(2) + ' pips'),
        metric('Minimum lot', String(minLot)),
        metric('Risk at minimum lot', money(minimumLotRisk)),
        metric('Account percentage', requiredRiskPercent.toFixed(2) + '%'),
        metric('Preferred risk', money(preferredRisk)),
        node(
          'p',
          '',
          'The structural stop is preserved. Broker minimum volume makes this trade more expensive than your preferred risk.'
        )
      );

      const approve = node(
        'button',
        'btn btn-secondary full',
        'Acknowledge risk for paper simulation'
      );

      approve.type = 'button';

      approve.addEventListener('click', () => {
        approvedRisk = true;
        approve.disabled = true;
        approve.textContent = 'Risk acknowledged';

        const note = node(
          'p',
          'pe-muted',
          'Risk acknowledgement recorded for this calculation only. No simulated trade has been opened.'
        );

        result.appendChild(note);
      });

      const actions = node('div', 'pe-actions');
      actions.appendChild(approve);
      result.appendChild(actions);

      return;
    }

    const actualLots = Number(roundedLots.toFixed(precision));
    const actualRisk = riskPerLot * actualLots;

    const rr = Number.isFinite(target) && target > 0
      ? Math.abs(target - entry) / Math.abs(entry - stop)
      : null;

    const result = $('peCalculationResult');
    result.className = 'pe-result';

    result.replaceChildren(
      node('strong', '', 'EXECUTABLE — WITHIN PREFERRED RISK'),
      metric('Instrument', symbol),
      metric('Direction', direction),
      metric('Stop distance', stopPips.toFixed(2) + ' pips'),
      metric('Calculated volume', actualLots.toFixed(precision) + ' lots'),
      metric('Estimated stop risk', money(actualRisk)),
      metric(
        'Account percentage',
        (actualRisk / settings.balance * 100).toFixed(2) + '%'
      )
    );

    if (rr !== null) {
      result.appendChild(
        metric('Potential reward-to-risk', '1:' + rr.toFixed(2))
      );
    }

    result.appendChild(
      node(
        'p',
        '',
        'This is a position-sizing assessment, not a placed trade. Spread, commission, slippage and currency conversion costs are excluded.'
      )
    );
  }

  function start() {
    const panel = $('paperControlsPanel');

    if (!panel) {
      console.error('Paper Trading risk management panel was not found.');
      return;
    }

    if (buildInterface(panel)) {
      updateDashboardBalance();
      console.info('TensoFX Paper Trading account calculator loaded.');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
