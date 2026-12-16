const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const API_URL = 'https://tensofx-v4.tensonnthambo35.workers.dev/api/market-data';
const SESSION_URL = '/api/auth/get-session';
const POLL_INTERVAL = 15000;
const CONNECTION_TIMEOUT = 180;
const LIVE_TICK_AGE = 300;
const SNAPSHOT_STORAGE_KEY = 'tensofx.lastMarketSnapshot.v1';

// Keep the complete instrument catalogue for future expansion.
// Only symbols listed in ACTIVE_SYMBOLS are exposed in this initial release.
const INSTRUMENT_CATALOG = [
  {symbol:'EURUSD',name:'Euro / US Dollar',type:'forex'},
  {symbol:'GBPUSD',name:'British Pound / US Dollar',type:'forex'},
  {symbol:'USDJPY',name:'US Dollar / Japanese Yen',type:'forex'},
  {symbol:'AUDUSD',name:'Australian Dollar / US Dollar',type:'forex'},
  {symbol:'EURJPY',name:'Euro / Japanese Yen',type:'forex'},
  {symbol:'EURGBP',name:'Euro / British Pound',type:'forex'},
  {symbol:'USDCAD',name:'US Dollar / Canadian Dollar',type:'forex'},
  {symbol:'USDCHF',name:'US Dollar / Swiss Franc',type:'forex'},
  {symbol:'XAUUSD',name:'Gold / US Dollar',type:'metals'},
  {symbol:'XAGUSD',name:'Silver / US Dollar',type:'metals'}
];

const ACTIVE_SYMBOLS = new Set(['EURUSD']);
const pairs = INSTRUMENT_CATALOG.filter(pair =>
  ACTIVE_SYMBOLS.has(pair.symbol)
);

let activeView = 'home';
let marketFilter = 'all';
let selectedPair = 'EURUSD';
let analystMode = 'combined';
let favourites = new Set(['EURUSD']);
let watchlist = new Set(['EURUSD']);

let latestPrices = {};
let connectionState = 'checking';
let lastReceivedAt = null;
let lastTickTime = null;
let lastFeedMessage = 'Checking the MT5 data feed…';

// Hide instrument categories that are not part of the active release.
document.querySelectorAll('[data-market-filter="metals"]').forEach(button => {
  button.hidden = !pairs.some(pair => pair.type === 'metals');
});

let authenticatedUser = null;

// Load the real Better Auth session and populate the account identity.
async function loadAuthenticatedUser() {
  const nameElement = $('#profileName');
  const emailElement = $('#profileEmail');
  const avatarElement = $('#profileAvatar');
  const statusElement = $('#profileStatus');
  const homeTitle = $('#homeTitle');

  try {
    const response = await fetch(SESSION_URL, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Session check returned HTTP ' + response.status);
    }

    const sessionData = await response.json();

    if (!sessionData || !sessionData.user) {
      window.location.replace('/login');
      return;
    }

    const user = sessionData.user;

    authenticatedUser = {
      id: user.id,
      name: typeof user.name === 'string' ? user.name.trim() : '',
      email: typeof user.email === 'string' ? user.email.trim() : ''
    };

    const displayName =
      authenticatedUser.name ||
      authenticatedUser.email ||
      'TensoFX User';

    const firstName = displayName.split(/\s+/)[0];

    if (nameElement) nameElement.textContent = displayName;
    if (emailElement) {
      emailElement.textContent = authenticatedUser.email || 'Email not available';
    }
    if (avatarElement) {
      avatarElement.textContent = firstName.charAt(0).toUpperCase() || '?';
    }
    if (statusElement) {
      statusElement.textContent = 'SIGNED IN';
      statusElement.classList.remove('danger');
    }
    if (homeTitle) homeTitle.textContent = 'Welcome, ' + firstName;

    console.info('TensoFX authenticated account loaded.');
  } catch (error) {
    console.error('TensoFX account session could not be loaded:', error);

    if (nameElement) nameElement.textContent = 'Account unavailable';
    if (emailElement) emailElement.textContent = 'Unable to verify your session';
    if (avatarElement) avatarElement.textContent = '?';
    if (statusElement) statusElement.textContent = 'CHECK FAILED';
    if (homeTitle) homeTitle.textContent = 'Welcome';
  }
}

function showToast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => el.classList.remove('show'), 2300);
}

function navigate(view) {
  if (!$('#view-' + view)) return;
  activeView = view;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  window.scrollTo({top:0, behavior:'smooth'});
  history.replaceState(null, '', '#' + view);
}

$$('[data-view]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.view)));
$$('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));

function formatPrice(item, field) {
  if (!item || !Number.isFinite(Number(item[field]))) return '—';
  const digits = Number.isInteger(item.digits) ? item.digits : 5;
  return Number(item[field]).toFixed(digits);
}

function formatAge(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return 'Unknown';
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return Math.floor(seconds / 60) + ' min ago';
  if (seconds < 86400) return Math.floor(seconds / 3600) + ' hr ago';
  return Math.floor(seconds / 86400) + ' days ago';
}

// The normal global Forex session follows the New York weekly close/open.
// The UTC close shifts with US daylight-saving time. Broker holiday calendars
// can differ, so a fresh MT5 heartbeat is also required before showing MARKET CLOSED.
function nthSundayUTC(year, monthIndex, occurrence) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const firstSunday = firstDay === 0 ? 1 : 8 - firstDay;
  return firstSunday + ((occurrence - 1) * 7);
}

function isUsEasternDaylightSavingTime(date) {
  const year = date.getUTCFullYear();
  const secondSundayMarch = nthSundayUTC(year, 2, 2);
  const firstSundayNovember = nthSundayUTC(year, 10, 1);
  const dstStarts = Date.UTC(year, 2, secondSundayMarch, 7, 0, 0);
  const dstEnds = Date.UTC(year, 10, firstSundayNovember, 6, 0, 0);
  return date.getTime() >= dstStarts && date.getTime() < dstEnds;
}

function isForexMarketClosed(date = new Date()) {
  const day = date.getUTCDay();
  const hour = date.getUTCHours();
  const closeHourUTC = isUsEasternDaylightSavingTime(date) ? 21 : 22;
  if (day === 6) return true;
  if (day === 0) return hour < closeHourUTC;
  if (day === 5) return hour >= closeHourUTC;
  return false;
}

// Render the saved market snapshot on the Home dashboard.
function renderHomePrices() {
  const list = $('#homeMarketList');
    const status = $('#homePriceStatus');
  const ageNote = $('#homePriceAge');
  if (!list || !status || !ageNote) return;

  const availablePairs = pairs.filter(pair => latestPrices[pair.symbol]);
  const labels = {
    live:'LIVE',
    stale:'STALE',
    market_closed:'MARKET CLOSED',
    disconnected:'DISCONNECTED',
    checking:'CHECKING'
  };
  status.textContent = labels[connectionState] || 'CHECKING';

  if (!availablePairs.length) {
    list.innerHTML = `
      <div class="empty-state compact-empty">
        <strong>No saved market snapshot yet</strong>
        <p>Prices will appear here after the first successful MT5 upload.</p>
      </div>`;
    ageNote.textContent = lastReceivedAt
      ? 'Last successful MT5 upload: ' + formatAge((Date.now() - Date.parse(lastReceivedAt)) / 1000)
      : 'No successful MT5 upload recorded.';
    return;
  }

  list.innerHTML = availablePairs.map(pair => {
    const price = latestPrices[pair.symbol];
    return `
      <div class="home-price-row">
        <span class="home-price-pair">
          <strong>${pair.symbol}</strong>
          <small>${pair.name}</small>
        </span>
        <span class="home-price-values">
          <strong>${formatPrice(price, 'bid')}</strong>
          <small>${formatPrice(price, 'ask')}</small>
        </span>
      </div>`;
  }).join('');
    const uploadAge = lastReceivedAt
    ? formatAge(Math.max(0, (Date.now() - Date.parse(lastReceivedAt)) / 1000))
    : 'Unknown';
  const tickAge = lastTickTime
    ? formatAge(Math.max(0, (Date.now() / 1000) - lastTickTime))
    : 'Unknown';

  if (connectionState === 'live') {
    ageNote.textContent = 'MT5 is connected. Last upload: ' + uploadAge + '. Fresh market ticks are arriving.';
  } else if (connectionState === 'stale') {
    ageNote.textContent = 'The MT5 bridge is communicating, but price ticks are stale. Last upload: ' + uploadAge + '; last tick: ' + tickAge + '. Do not use these prices for a current trade decision.';
  } else if (connectionState === 'market_closed') {
    ageNote.textContent = 'MT5 is connected. Forex market is closed. Last upload: ' + uploadAge + '; last tick: ' + tickAge + '.';
  } else {
    ageNote.textContent = 'Last successful MT5 upload: ' + uploadAge + '. Saved prices are for reference only; do not use them for current trade decisions.';
  }
}

// Save only successfully validated market snapshots.
function saveMarketSnapshot(data) {
  try {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('TensoFX could not save the market snapshot:', error);
  }
}

// Restore the last valid snapshot saved on this device.
// Cached prices are always treated as stale until a fresh API response arrives.
function restoreCachedMarketSnapshot() {
  try {
    const saved = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!saved) return false;

    const data = JSON.parse(saved);

    if (!data || !Array.isArray(data.prices) || !data.received_at) {
      return false;
    }

    const restored = updateMarketData(data, 'cache');

    if (restored) {
      console.info('TensoFX restored the last saved market snapshot.');
      return true;
    }

    return false;
  } catch (error) {
    console.warn('TensoFX could not restore the saved market snapshot:', error);
    return false;
  }
}

function renderMarkets() {
  const query = ($('#pairSearch')?.value || '').toLowerCase();

  const shown = pairs.filter(p =>
    (marketFilter === 'all' ||
      (marketFilter === 'favourites'
        ? favourites.has(p.symbol)
        : p.type === marketFilter)) &&
    (p.symbol.toLowerCase().includes(query) ||
      p.name.toLowerCase().includes(query))
  );

  $('#marketList').innerHTML = shown.length
    ? shown.map(p => {
        const price = latestPrices[p.symbol];
        return `
          <button class="market-row" data-pair="${p.symbol}">
            <span class="pair-name">
              <strong>${p.symbol}</strong>
              <small>${p.name}</small>
            </span>
            <span class="price-cell">
              ${price
                ? `${formatPrice(price,'bid')} / ${formatPrice(price,'ask')}`
                : '— / —'}
            </span>
            <span class="change-cell">—</span>
          </button>`;
      }).join('')
    : '<div class="empty-state"><strong>No matching instruments</strong><p>Try another symbol or filter.</p></div>';

  $$('[data-pair]').forEach(b => b.addEventListener('click', () => {
    selectedPair = b.dataset.pair;
    $('#chartPair').textContent = selectedPair + ' · Chart';
    $('#chartFav').textContent = favourites.has(selectedPair) ? '★' : '☆';
    showToast(
      latestPrices[selectedPair]
        ? selectedPair + ' saved price displayed'
        : selectedPair + ' is not in the current MT5 feed'
    );
  }));

  $('#chartFav').textContent = favourites.has(selectedPair) ? '★' : '☆';
}

$$('[data-market-filter]').forEach(b => b.addEventListener('click', () => {
  marketFilter = b.dataset.marketFilter;
  $$('[data-market-filter]').forEach(x =>
    x.classList.toggle('selected', x === b)
  );
  renderMarkets();
}));

$('#pairSearch').addEventListener('input', renderMarkets);

$('#chartFav').addEventListener('click', () => {
  favourites.has(selectedPair)
    ? favourites.delete(selectedPair)
    : favourites.add(selectedPair);
  renderMarkets();
  showToast('Favourites updated');
});

// Publish the validated MT5 connection and freshness state for other
// application modules. Consumers must treat liveEligible as false unless
// the bridge heartbeat, market tick and normal Forex session are all valid.
function publishConnectionState(state) {
  const now = Date.now();
  const tickAgeSeconds = Number.isFinite(lastTickTime)
    ? (now / 1000) - lastTickTime
    : null;
  const receivedTimestamp = lastReceivedAt
    ? Date.parse(lastReceivedAt)
    : NaN;
  const receivedAgeSeconds = Number.isFinite(receivedTimestamp)
    ? (now - receivedTimestamp) / 1000
    : null;
  const marketStatus = isForexMarketClosed(new Date(now))
    ? 'CLOSED'
    : 'OPEN';

  const liveEligible =
    state === 'live' &&
    marketStatus === 'OPEN' &&
    Number.isFinite(tickAgeSeconds) &&
    tickAgeSeconds >= -60 &&
    tickAgeSeconds <= LIVE_TICK_AGE &&
    Number.isFinite(receivedAgeSeconds) &&
    receivedAgeSeconds >= -60 &&
    receivedAgeSeconds <= CONNECTION_TIMEOUT;
    window.dispatchEvent(new CustomEvent('tensofx:connection-state-updated', {
    detail: {
      state,
      lastTickTime: Number.isFinite(lastTickTime) ? lastTickTime : null,
      tickAgeSeconds,
      receivedAt: lastReceivedAt || null,
      receivedAgeSeconds,
      marketStatus,
      observedAt: new Date(now).toISOString(),
      liveEligible
    }
  }));
}

function setConnectionDisplay(state, message) {
  connectionState = state;
  lastFeedMessage = message;
  const configurations = {
    checking:{label:'MT5 CHECKING',title:'Checking MT5 connection',description:'Contacting the TensoFX market data service.',tag:'CHECKING',colour:'#e5b84f'},
    live:{label:'MT5 LIVE',title:'MT5 connected — live prices',description:'Recent MT5 uploads and fresh market ticks are available.',tag:'LIVE DATA',colour:'#54c99a'},
    stale:{label:'MT5 STALE',title:'MT5 bridge communicating — price ticks stale',description:message || 'The MT5 bridge is still communicating, but fresh market ticks have not arrived. Saved prices must not be treated as live.',tag:'STALE DATA',colour:'#e5a04f'},
    market_closed:{label:'MT5 MARKET CLOSED',title:'MT5 connected — Forex market closed',description:message || 'The MT5 bridge is still communicating. The normal Forex market session is closed, so prices may remain unchanged.',tag:'MARKET CLOSED',colour:'#e5b84f'},
    disconnected:{label:'MT5 DISCONNECTED',title:'MT5 market-data feed disconnected',description:message || 'Fresh MT5 data is unavailable. Saved prices are retained for reference only.',tag:'DISCONNECTED',colour:'#e77979'}
  };
  const config = configurations[state];
  if (!config) return;

  const pill = $('#connectionPill');
  if (pill) {
    const label = $('span', pill);
    const dot = $('i', pill);
    if (label) label.textContent = config.label;
    if (dot) dot.style.background = config.colour;
    pill.style.borderColor = config.colour;
  }

  const banner = $('.status-banner');
  if (banner) {
    const title = $('strong', banner);
    const description = $('p', banner);
    const tag = $('.status-tag', banner);
    if (title) title.textContent = config.title;
    if (description) description.textContent = config.description;
    if (tag) {
      tag.textContent = config.tag;
      tag.style.color = config.colour;
      tag.style.borderColor = config.colour;
    }
  }
   const profilePanel = $('#view-profile .panel:not(.profile-head)');
  if (profilePanel) {
    const headingTag = $('.panel-heading .tag', profilePanel);
    const brokerTag = $('.broker-row .tag', profilePanel);
    [headingTag, brokerTag].forEach(tag => {
      if (tag) {
        tag.textContent = config.label;
        tag.style.color = config.colour;
        tag.style.borderColor = config.colour;
      }
    });
    const diagnosticValues = $$('.diagnostics div strong', profilePanel);
    if (diagnosticValues.length >= 5) {
      diagnosticValues[0].textContent = config.label;
      diagnosticValues[1].textContent = 'TemplerFX MT5';
      diagnosticValues[2].textContent =
        state === 'live' ? 'Live prices' :
        state === 'stale' ? 'Bridge active — ticks stale' :
        state === 'market_closed' ? 'Connected — market closed' :
        state === 'disconnected' ? 'Price feed unavailable' : 'Checking';
      diagnosticValues[3].textContent = lastReceivedAt
        ? new Date(lastReceivedAt).toLocaleString()
        : 'Not received';
      diagnosticValues[4].textContent = Object.keys(latestPrices).length;
    }
  }

  const analystResponse = $('#analystResponse');
  if (analystResponse && !analystResponse.dataset.userResponse) {
    analystResponse.textContent =
      state === 'live'
        ? 'MT5 uploads and market ticks are recent. Technical analysis still requires verified candle history.'
        : state === 'stale'
        ? 'The MT5 bridge is communicating, but fresh price ticks are unavailable. I will not treat saved prices as live or validate a current trade setup.'
        : state === 'market_closed'
        ? 'MT5 is connected, but the normal Forex market session is closed. Historical analysis remains possible; live setups cannot be validated until fresh market ticks resume.'
        : state === 'disconnected'
        ? 'The MT5 market-data feed is disconnected or has stopped updating. I will not generate or validate current trade setups from saved prices.'
        : 'Checking the MT5 connection. Please wait.';
  }
  updateHomeMarketInfo();
  renderHomePrices();
  publishConnectionState(state);
}

function updateHomeMarketInfo() {
  const metricCards = $$('.metric-card');
  if (metricCards.length >= 2) {
    const priceCount = Object.keys(latestPrices).length;
    const movers = metricCards[1];
    const value = $('strong', movers);
    const note = $('small', movers);
    if (value) value.textContent = priceCount ? priceCount + ' pairs' : '—';
    if (note) {
      note.textContent = !priceCount
        ? 'Waiting for price feed'
        : connectionState === 'live'
        ? 'Fresh prices received from MT5'
        : connectionState === 'stale'
        ? 'MT5 bridge active — price ticks stale'
        : connectionState === 'market_closed'
        ? 'MT5 connected — Forex market closed'
        : connectionState === 'disconnected'
        ? 'MT5 data feed disconnected'
        : 'Checking market data';
    }
  }
  const scannerTag = $('.panel-heading .tag');
  if (scannerTag) {
    scannerTag.textContent = connectionState === 'live'
      ? 'PRICE FEED LIVE'
      : connectionState === 'stale'
      ? 'STALE PRICE DATA'
      : connectionState === 'market_closed'
      ? 'MARKET CLOSED'
      : connectionState === 'disconnected'
      ? 'NO LIVE FEED'
      : 'CHECKING FEED';
  }
}

// Validate incoming data before replacing the last known valid prices.
function updateMarketData(data, source = 'api') {
  if (!data || !Array.isArray(data.prices)) {
    setConnectionDisplay('disconnected','The API response did not contain a valid MT5 price snapshot. Saved prices are retained for reference only.');
    return false;
  }
  const receivedTime = Date.parse(data.received_at);
  if (!Number.isFinite(receivedTime)) {
    setConnectionDisplay('disconnected','The MT5 upload timestamp is missing or invalid. Saved prices are retained for reference only.');
    return false;
  }
  const receivedAge = (Date.now() - receivedTime) / 1000;
  if (receivedAge < -60) {
    setConnectionDisplay('disconnected','The MT5 upload timestamp is unexpectedly in the future. Previous saved prices are retained for reference only.');
    return false;
  }

  const validPrices = {};
  data.prices.forEach(item => {
    const symbol = item && typeof item.symbol === 'string'
      ? item.symbol.trim().toUpperCase()
      : '';

    if (ACTIVE_SYMBOLS.has(symbol) &&
        Number.isFinite(Number(item.bid)) &&
        Number.isFinite(Number(item.ask)) &&
        Number(item.bid) > 0 && Number(item.ask) > Number(item.bid)) {
      validPrices[symbol] = {...item, symbol};
    }
  });
  if (Object.keys(validPrices).length === 0) {
    setConnectionDisplay('disconnected','The latest MT5 snapshot contained no valid prices. Previous saved prices are retained for reference only.');
    return false;
  }

  latestPrices = validPrices;
  lastReceivedAt = data.received_at;
  const tickTimes = Object.values(validPrices)
    .map(item => Number(item.tick_time))
    .filter(time => Number.isFinite(time) && time > 0);
  lastTickTime = tickTimes.length ? Math.max(...tickTimes) : null;
  renderMarkets();

  if (source === 'cache') {
    setConnectionDisplay(
      'disconnected',
      'Showing the last market snapshot saved on this device. It does not confirm that MT5 is connected. Last saved upload: ' +
        formatAge(Math.max(0, (Date.now() - Date.parse(lastReceivedAt)) / 1000)) +
        '. Prices are for reference only.'
    );
    return true;
  }

  saveMarketSnapshot(data);
    // Each accepted snapshot is a bridge heartbeat. 180 seconds allows
  // several missed 5-second uploads before declaring the feed disconnected.
  if (receivedAge > CONNECTION_TIMEOUT) {
    setConnectionDisplay(
      'disconnected',
      'No recent MT5 snapshot has arrived. The bridge may be switched off or unable to reach the service. Last upload: ' +
        formatAge(receivedAge) + '. Saved prices are for reference only.'
    );
    return true;
  }

  if (tickAgeIsFresh(lastTickTime)) {
    setConnectionDisplay('live','MT5 is connected and fresh market ticks are arriving.');
    return true;
  }

  if (isForexMarketClosed()) {
    setConnectionDisplay(
      'market_closed',
      'The MT5 bridge is still sending regular snapshots. The normal Forex weekend session is closed; the last available prices are retained.'
    );
    return true;
  }

  setConnectionDisplay(
    'stale',
    'The MT5 bridge is still sending regular snapshots, but the latest price tick is older than the allowed freshness window. The feed is reachable, but the price data is not fresh enough for current trade confirmation.'
  );
  return true;
}
function tickAgeIsFresh(tickTime) {
  if (!tickTime) return false;

  const tickAge = (Date.now() / 1000) - tickTime;
  return tickAge >= -60 && tickAge <= LIVE_TICK_AGE;
}

async function checkMT5Connection() {
  try {
    const response = await fetch(API_URL,{method:'GET',cache:'no-store'});
    if (!response.ok) throw new Error('API returned HTTP ' + response.status);
    const result = await response.json();
    if (result.status === 'received' && result.data) {
      updateMarketData(result.data,'api');
    } else if (result.status === 'waiting') {
      setConnectionDisplay('disconnected','The API is online but has not received an MT5 market-data snapshot. Start the MT5 terminal and TensoFx bridge to reconnect.');
    } else {
      setConnectionDisplay('disconnected','The API returned an unexpected market-data response. The feed cannot currently be verified.');
    }
  } catch (error) {
    console.error('TensoFX MT5 connection check failed:',error);
    setConnectionDisplay('disconnected','Cannot reach the TensoFX market-data service. Check your internet connection and the MT5 bridge. Saved prices are for reference only.');
  }
}

$$('[data-mode]').forEach(b => b.addEventListener('click', () => {
  analystMode = b.dataset.mode;
  $$('[data-mode]').forEach(x =>
    x.classList.toggle('selected', x === b)
  );
  showToast(analystMode[0].toUpperCase() + analystMode.slice(1) + ' analysis selected');
}));

$$('[data-prompt]').forEach(b => b.addEventListener('click', () => {
  $('#analystQuestion').value = b.dataset.prompt;
  $('#analystQuestion').focus();
}));

$('#analystForm').addEventListener('submit', e => {
  e.preventDefault();
  const q = $('#analystQuestion').value.trim();
  if (!q) return;
  const response = $('#analystResponse');
  response.dataset.userResponse = 'true';
  response.textContent = connectionState === 'live'
    ? `Your question: "${q}" MT5 uploads and market ticks are recent, but verified candle history and a full analysis engine are still required before I can confirm a trade setup.`
    : connectionState === 'stale'
    ? `Your question: "${q}" The MT5 bridge is communicating, but fresh price ticks are unavailable. I can explain trading concepts, but cannot verify a current market setup using stale prices.`
    : connectionState === 'market_closed'
    ? `Your question: "${q}" MT5 is connected, but the Forex market is closed. I can discuss historical context, but cannot verify a live setup until fresh ticks resume.`
    : `Your question: "${q}" The MT5 market-data feed is disconnected or unavailable. I can still explain trading concepts and methodology, but cannot verify current market conditions.`;
  $('#analystQuestion').value = '';
});

function renderWatchlist() {
  const host = $('#watchlistPicks');

  host.innerHTML = pairs
    .map(p => `
      <button type="button"
        class="watch-pick ${watchlist.has(p.symbol) ? 'selected' : ''}"
        data-watch="${p.symbol}">
        ${p.symbol}
      </button>
    `).join('');

  $$('[data-watch]').forEach(b => b.addEventListener('click', () => {
    const s = b.dataset.watch;
    watchlist.has(s) ? watchlist.delete(s) : watchlist.add(s);
    b.classList.toggle('selected', watchlist.has(s));
  }));
}

renderWatchlist();

$('#savePreferences').addEventListener('click', () => {
  const prefs = {
    style:$('#tradingStyle').value,
    risk:$('#riskPercent').value,
    dailyLimit:$('#dailyLimit').value,
    currency:$('#accountCurrency').value,
    watchlist:[...watchlist]
  };

  try {
    localStorage.setItem('tensofx.preferences', JSON.stringify(prefs));
    $('#saveMessage').textContent = 'Preferences saved on this device.';
  } catch (e) {
    $('#saveMessage').textContent = 'Could not save preferences in this browser.';
  }
});

try {
  const saved = JSON.parse(localStorage.getItem('tensofx.preferences') || 'null');

  if (saved) {
    $('#tradingStyle').value = saved.style || $('#tradingStyle').value;
    $('#riskPercent').value = saved.risk || 1;
    $('#dailyLimit').value = saved.dailyLimit || 3;
    $('#accountCurrency').value = saved.currency || 'USD';

    if (Array.isArray(saved.watchlist)) {
      watchlist = new Set(saved.watchlist
        .map(symbol => String(symbol).trim().toUpperCase())
        .filter(symbol => ACTIVE_SYMBOLS.has(symbol)));
    }

    renderWatchlist();
  }
} catch (e) {}

// Remove the legacy service worker and its cached dashboard files.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();

      await Promise.all(
        registrations.map(registration => registration.unregister())
      );

      if ('caches' in window) {
        const cacheNames = await caches.keys();

        await Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        );
      }

      console.info('TensoFX legacy service workers and caches cleared.');
    } catch (error) {
      console.error('TensoFX service worker cleanup failed:', error);
    }
  });
}

const hash = location.hash.replace('#', '');

if (['home','markets','analyst','signals','paper','profile'].includes(hash)) {
  navigate(hash);
}

// Restore saved prices before checking the live API.
const hasCachedSnapshot = restoreCachedMarketSnapshot();

if (!hasCachedSnapshot) {
  setConnectionDisplay('checking', 'Checking the MT5 data feed…');
}

loadAuthenticatedUser();
checkMT5Connection();
setInterval(checkMT5Connection, POLL_INTERVAL);
