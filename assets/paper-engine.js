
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

  const money = value =>
    '$' + Number(value || 0).toFixed(2);

  const number = value => {
    const result = Number(value);
    return Number.isFinite(result) ? result : NaN;
  };

  const element = (tag, attributes = {}, content = '') => {
    const node = document.createElement(tag);
    Object.entries(attributes).forEach(([key, value]) => {
      node.setAttribute(key, value);
    });
    node.textContent = content;
    return node;
  };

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
    if (document.getElementById('paperEngineStyles')) return;

    const style = element('style', { id: 'paperEngineStyles' });
    style.textContent = `
      .pe-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      .pe-field{min-width:0;margin:10px 0}
      .pe-field label{display:block;color:#aab7c9;font-size:10px;margin-bottom:6px}
      .pe-field input,.pe-field select{width:100%;min-width:0}
      .pe-full{grid-column:1/-1}
      .pe-result{padding:13px;border:1px solid #30435d;border-radius:11px;background:#101c2e;margin-top:12px}
      .pe-result strong{display:block;font-size:13px;margin-bottom:6px}
      .pe-result p{font-size:10px;line-height:1.6;color:#aab7c9;margin:5px 0}
      .pe-actions{display:grid;gap:8px;margin-top:12px}
      .pe-muted{font-size:9px;color:#8291a6;line-height:1.6}
      .pe-metric{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #1d2b40;font-size:10px}
      .pe-metric span{color:#91a0b6}
      .pe-metric strong{text-align:right}
      .pe-warning{border-color:#80642e}
      .pe-danger{border-color:#713d45}
      @media(max-width:360px){.pe-grid{grid-template-columns:1fr}}
    `;
    document.head.appendChild(style);
  }

  function installInterface() {
    const panel = document.getElementById('paperControlsPanel');
    if (!panel) return false;

    installStyles();

    panel.innerHTML = `
      <div class="panel-heading">
        <div>
          <span class="eyebrow">YOUR VIRTUAL ACCOUNT</span>
          <h2>Account configuration</h2>
        </div>
        <span class="tag">PERSONALISED</span>
      </div>

      <p class="muted">
        Configure a simulation that reflects your actual trading capital
        and preferred risk limits.
      </p>

      <div class="pe-grid">
        <div class="pe-field">
          <label for="peBalance">Starting balance (USD)</label>
          <input id="peBalance" type="number" min="1" step="0.01">
        </div>
        <div class="pe-field">
          <label for="peRiskMode">Risk preference</label>
          <select id="peRiskMode">
            <option value="fixed">Fixed dollar amount</option>
            <option value="percent">Percentage of balance</option>
          </select>
        </div>
        <div class="pe-field">
          <label for="peRiskValue" id="peRiskLabel">Preferred risk ($)</label>
          <input id="peRiskValue" type="number" min="0.01" step="0.01">
        </div>
        <div class="pe-field">
          <label for="peDailyLimit">Daily loss limit (%)</label>
          <input id="peDailyLimit" type="number" min="0.1" max="100" step="0.1">
        </div>
      </div>

      <div class="pe-result" id="peAccountSummary">
        Account settings
      </div>

      <div class="pe-actions">
        <button class="btn btn-primary full" id="peSaveAccount">
          Save account settings
        </button>
      </div>

      <p class="pe-muted">
        Settings are currently stored on this device. They are not yet
        synchronised between devices or stored in the user account database.
      </p>

      <hr style="border:0;border-top:1px solid #26364d;margin:20px 0">

      <div class="panel-heading">
        <div>
          <span class="eyebrow">STRUCTURAL STOP-LOSS</span>
          <h2>Position risk calculator</h2>
        </div>
        <span class="tag">PRE-TRADE CHECK</span>
      </div>

      <p class="muted">
        Enter the intended trade and verified broker specifications.
        The stop-loss must reflect the technical invalidation level.
      </p>

      <div class="pe-grid">
        <div class="pe-field">
          <label for="peSymbol">Instrument</label>
          <input id="peSymbol" placeholder="EURUSD">
        </div>
        <div class="pe-field">
          <label for="peDirection">Direction</label>
          <select id="peDirection">
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>
        </div>
        <div class="pe-field">
          <label for="peEntry">Entry price</label>
          <input id="peEntry" type="number" step="any" placeholder="Entry">
        </div>
        <div class="pe-field">
          <label for="peStop">Structural stop-loss</label>
          <input id="peStop" type="number" step="any" placeholder="Stop-loss">
        </div>
        <div class="pe-field">
          <label for="peTarget">Take-profit (optional)</label>
          <input id="peTarget" type="number" step="any" placeholder="Target">
        </div>
        <div class="pe-field">
          <label for="pePipSize">Price unit / pip size</label>
          <input id="pePipSize" type="number" step="any" placeholder="Verified value">
        </div>
        <div class="pe-field">
          <label for="pePipValue">Pip value per 1.00 lot (USD)</label>
          <input id="pePipValue" type="number" step="any" placeholder="Verified value">
        </div>
        <div class="pe-field">
          <label for="peMinLot">Broker minimum lot</label>
          <input id="peMinLot" type="number" step="any" placeholder="Verified value">
        </div>
        <div class="pe-field">
          <label for="peLotStep">Broker lot increment</label>
          <input id="peLotStep" type="number" step="any" placeholder="Verified value">
        </div>
      </div>

      <div class="pe-actions">
        <button class="btn btn-primary full" id="peCalculate">
          Calculate position risk
        </button>
      </div>

      <div id="peCalculationResult" class="pe-result" aria-live="polite">
        <strong>Awaiting trade details</strong>
        <p>Position sizing will appear after all required values are entered.</p>
      </div>

      <p class="pe-muted">
        Broker specifications must be verified for each instrument.
        This calculator does not assume that all pairs, metals or CFDs
        have identical pip values or contract sizes.
      </p>
    `;

    document.getElementById('peBalance').value = settings.balance;
    document.getElementById('peRiskMode').value = settings.riskMode;
    document.getElementById('peRiskValue').value = settings.riskValue;
    document.getElementById('peDailyLimit').value = settings.dailyLossLimit;

    updateRiskLabel();
    updateAccountSummary();

    document.getElementById('peRiskMode').addEventListener('change', () => {
      updateRiskLabel();
      updateAccountSummary();
    });

    ['peBalance','peRiskValue','peDailyLimit'].forEach(id => {
      document.getElementById(id).addEventListener('input', updateAccountSummary);
    });

    document.getElementById('peSaveAccount').addEventListener('click', saveAccount);
    document.getElementById('peCalculate').addEventListener('click', calculateRisk);

    return true;
  }

  function updateRiskLabel() {
    const mode = document.getElementById('peRiskMode').value;
    document.getElementById('peRiskLabel').textContent =
      mode === 'fixed' ? 'Preferred risk ($)' : 'Preferred risk (%)';
  }

  function updateAccountSummary() {
    const balance = number(document.getElementById('peBalance').value);
    const riskValue = number(document.getElementById('peRiskValue').value);
    const mode = document.getElementById('peRiskMode').value;
    const summary = document.getElementById('peAccountSummary');

    if (!(balance > 0) || !(riskValue > 0)) {
      summary.textContent = 'Enter a valid balance and risk preference.';
      return;
    }

    const riskCash = mode === 'fixed'
      ? riskValue
      : balance * riskValue / 100;

    const riskPercent = riskCash / balance * 100;

    summary.innerHTML = `
      <div class="pe-metric"><span>Virtual balance</span><strong>${money(balance)}</strong></div>
      <div class="pe-metric"><span>Preferred risk</span><strong>${money(riskCash)}</strong></div>
      <div class="pe-metric"><span>Balance at risk</span><strong>${riskPercent.toFixed(2)}%</strong></div>
    `;
  }

  function saveAccount() {
    const balance = number(document.getElementById('peBalance').value);
    const riskValue = number(document.getElementById('peRiskValue').value);
    const dailyLossLimit = number(document.getElementById('peDailyLimit').value);

    if (!(balance > 0) || !(riskValue > 0) ||
        !(dailyLossLimit > 0) || dailyLossLimit > 100) {
      showResult('Invalid account settings',
        'Enter a positive balance, risk preference and daily loss limit.',
        'pe-danger');
      return;
    }

    settings = {
      balance,
      currency: 'USD',
      riskMode: document.getElementById('peRiskMode').value,
      riskValue,
      dailyLossLimit
    };

    saveSettings();
    approvedRisk = false;
    updateAccountSummary();
    updateDashboardBalance();

    showResult('Account settings saved',
      'Your virtual account and risk preferences have been updated.');
  }

  function updateDashboardBalance() {
    const balance = money(settings.balance);
    const mainBalance = document.getElementById('paperBalance');
    const equity = document.getElementById('paperEquity');
    const status = document.getElementById('paperAccountStatus');

    if (mainBalance) mainBalance.textContent = balance;
    if (equity) equity.textContent = balance;
    if (status) status.textContent = 'Configured virtual starting balance';
  }

  function showResult(title, message, className = '') {
    const result = document.getElementById('peCalculationResult');
    if (!result) return;

    result.className = 'pe-result ' + className;
    result.replaceChildren(
      element('strong', {}, title),
      element('p', {}, message)
    );
  }

  function calculateRisk() {
    approvedRisk = false;

    const symbol = document.getElementById('peSymbol').value.trim().toUpperCase();
    const direction = document.getElementById('peDirection').value;
    const entry = number(document.getElementById('peEntry').value);
    const stop = number(document.getElementById('peStop').value);
    const target = number(document.getElementById('peTarget').value);
    const pipSize = number(document.getElementById('pePipSize').value);
    const pipValue = number(document.getElementById('pePipValue').value);
    const minLot = number(document.getElementById('peMinLot').value);
    const lotStep = number(document.getElementById('peLotStep').value);

    const result = document.getElementById('peCalculationResult');

    if (!symbol || !(entry > 0) || !(stop > 0) ||
        !(pipSize > 0) || !(pipValue > 0) ||
        !(minLot > 0) || !(lotStep > 0)) {
      showResult('NOT EXECUTABLE',
        'Complete all required trade and broker specification fields with valid positive values.',
        'pe-danger');
      return;
    }

    if ((direction === 'BUY' && stop >= entry) ||
        (direction === 'SELL' && stop <= entry)) {
      showResult('INVALID STOP-LOSS',
        'A BUY stop must be below entry. A SELL stop must be above entry.',
        'pe-danger');
      return;
    }

    if (target > 0 &&
        ((direction === 'BUY' && target <= entry) ||
         (direction === 'SELL' && target >= entry))) {
      showResult('INVALID TAKE-PROFIT',
        'The target must be beyond entry in the intended trade direction.',
        'pe-danger');
      return;
    }

    const stopPips = Math.abs(entry - stop) / pipSize;
    const riskPerLot = stopPips * pipValue;
    const preferredRisk = settings.riskMode === 'fixed'
      ? settings.riskValue
      : settings.balance * settings.riskValue / 100;

    const rawLots = preferredRisk / riskPerLot;
    const roundedLots = Math.floor((rawLots + 1e-10) / lotStep) * lotStep;
    const minimumLotRisk = riskPerLot * minLot;
    const lotPrecision = Math.min(8, Math.max(0,
      (String(lotStep).split('.')[1] || '').length
    ));

    const requiredRiskPercent = minimumLotRisk / settings.balance * 100;

    if (roundedLots + 1e-10 < minLot) {
      result.className = 'pe-result pe-warning';
      result.innerHTML = `
        <strong>RISK WARNING — MINIMUM LOT EXCEEDS PREFERENCE</strong>
        <div class="pe-metric"><span>Instrument</span><strong>${symbol}</strong></div>
        <div class="pe-metric"><span>Stop distance</span><strong>${stopPips.toFixed(2)} pips</strong></div>
        <div class="pe-metric"><span>Minimum lot</span><strong>${minLot}</strong></div>
        <div class="pe-metric"><span>Risk at minimum lot</span><strong>${money(minimumLotRisk)}</strong></div>
        <div class="pe-metric"><span>Account percentage</span><strong>${requiredRiskPercent.toFixed(2)}%</strong></div>
        <div class="pe-metric"><span>Preferred risk</span><strong>${money(preferredRisk)}</strong></div>
        <p>The structural stop is preserved. The broker's minimum volume makes this trade more expensive than your preferred risk.</p>
      `;

      const approve = element('button', {
        class: 'btn btn-secondary full',
        type: 'button'
      }, 'Approve minimum-lot risk for paper simulation');

      approve.addEventListener('click', () => {
        approvedRisk = true;
        approve.textContent = 'Risk approved for this simulation only';
        approve.disabled = true;
        showToast('Risk approval recorded for this calculation.');
      });

      const actions = element('div', { class: 'pe-actions' });
      actions.appendChild(approve);
      result.appendChild(actions);
      return;
    }

    const actualLots = Number(roundedLots.toFixed(lotPrecision));
    const actualRisk = riskPerLot * actualLots;
    const rr = target > 0
      ? Math.abs(target - entry) / Math.abs(entry - stop)
      : null;

    result.className = 'pe-result';
    result.innerHTML = `
      <strong>EXECUTABLE — WITHIN PREFERRED RISK</strong>
      <div class="pe-metric"><span>Instrument</span><strong>${symbol}</strong></div>
      <div class="pe-metric"><span>Stop distance</span><strong>${stopPips.toFixed(2)} pips</strong></div>
      <div class="pe-metric"><span>Calculated volume</span><strong>${actualLots.toFixed(lotPrecision)} lots</strong></div>
      <div class="pe-metric"><span>Estimated stop risk</span><strong>${money(actualRisk)}</strong></div>
      <div class="pe-metric"><span>Account percentage</span><strong>${(actualRisk / settings.balance * 100).toFixed(2)}%</strong></div>
      ${rr ? `<div class="pe-metric"><span>Potential reward-to-risk</span><strong>1:${rr.toFixed(2)}</strong></div>` : ''}
      <p>This is a sizing assessment, not a placed trade. Spread, commission, slippage and conversion costs are not included yet.</p>
    `;
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2300);
  }

  function start() {
    if (!installInterface()) {
      setTimeout(start, 100);
      return;
    }
    updateDashboardBalance();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
