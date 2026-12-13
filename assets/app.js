
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const API_URL = 'https://tensofx-v4.tensonnthambo35.workers.dev/api/market-data';
const SESSION_URL = '/api/auth/get-session';
const POLL_INTERVAL = 15000;
const CONNECTION_TIMEOUT = 180000;
const LIVE_TICK_AGE = 300;
const SNAPSHOT_STORAGE_KEY = 'tensofx.lastMarketSnapshot.v1';

const pairs = [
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

let activeView = 'home';
let marketFilter = 'all';
let selectedPair = 'EURUSD';
let analystMode = 'combined';
let favourites = new Set(['EURUSD','GBPUSD','USDJPY']);
let watchlist = new Set(['EURUSD','GBPUSD','USDJPY','AUDUSD','XAUUSD']);

let latestPrices = {};
let connectionState = 'checking';
let lastReceivedAt = null;
let lastTickTime = null;
let lastFeedMessage = 'Checking the MT5 data feed…';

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

// Render the saved market snapshot on the Home dashboard.
function renderHomePrices() {
  const list = $('#homeMarketList');
  const status = $('#homePriceStatus');
  const ageNote = $('#homePriceAge');

  if (!list || !status || !ageNote) return;

  const availablePairs = pairs.filter(pair => latestPrices[pair.symbol]);

  if (!availablePairs.length) {
    status.textContent = connectionState === 'offline' ? 'OFFLINE' : 'NO DATA';
    list.innerHTML = `
      <div class="empty-state compact-empty">
        <strong>No saved market snapshot yet</strong>
        <p>Prices will appear here after the first successful MT5 upload.</p>
      </div>`;
    ageNote.textContent = 'No successful MT5 upload recorded on this device.';
    return;
  }

  status.textContent = connectionState === 'live' ? 'LIVE' : 'STALE';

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

  const age = lastReceivedAt
    ? formatAge(Math.max(0, (Date.now() - Date.parse(lastReceivedAt)) / 1000))
    : 'Unknown';

  ageNote.textContent = connectionState === 'live'
    ? 'Last MT5 upload: ' + age + '. Prices are currently being refreshed.'
    : 'Last successful MT5 upload: ' + age + '. Saved prices are stale and for reference only.';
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

function setConnectionDisplay(state, message) {
  connectionState = state;
  lastFeedMessage = message;

  const configurations = {
    checking: {
      label:'MT5 CHECKING',
      title:'Checking MT5 connection',
      description:'Contacting the TensoFX market data service.',
      tag:'CHECKING',
      colour:'#e5b84f'
    },
    live: {
      label:'MT5 LIVE',
      title:'MT5 connected — live prices',
      description:'Recent MT5 uploads and fresh market ticks are available.',
      tag:'LIVE DATA',
      colour:'#54c99a'
    },
    stale: {
      label:'MT5 STALE',
      title:'Last MT5 market data is stale',
      description:message || 'The last saved prices are shown for reference only. Do not use them to make current trading decisions.',
      tag:'STALE DATA',
      colour:'#e5b84f'
    },
    offline: {
      label:'MT5 OFFLINE',
      title:'Market data unavailable',
      description:message || 'The market-data service cannot currently be reached.',
      tag:'OFFLINE',
      colour:'#e77979'
    }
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
        state === 'stale' ? 'Saved prices — stale' :
        state === 'offline' ? 'Service unavailable' : 'Checking';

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
        ? 'The last saved MT5 prices are available for reference, but they are stale. I will not generate or validate current trade setups from them.'
        : state === 'offline'
        ? 'The market-data service is currently unavailable. General educational questions can still be discussed.'
        : 'Checking the MT5 connection. Please wait.';
  }

  updateHomeMarketInfo();
  renderHomePrices();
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
        ? 'Last saved prices — stale'
        : 'Prices retained for reference';
    }
  }

  const scannerTag = $('.panel-heading .tag');
  if (scannerTag) {
    scannerTag.textContent = connectionState === 'live'
      ? 'PRICE FEED LIVE'
      : connectionState === 'stale'
      ? 'STALE DATA'
      : 'NO LIVE FEED';
  }
}

// Validate incoming data before replacing the last known valid prices.
function updateMarketData(data, source = 'api') {
  if (!data || !Array.isArray(data.prices)) {
    if (Object.keys(latestPrices).length > 0) {
      renderMarkets();
      setConnectionDisplay('stale', 'The latest API response was invalid. Your last saved prices remain visible for reference only.');
    } else {
      setConnectionDisplay('offline', 'The API response did not contain valid price records and no saved snapshot exists.');
    }
    return false;
  }

  const receivedTime = Date.parse(data.received_at);

  if (!Number.isFinite(receivedTime)) {
    if (Object.keys(latestPrices).length > 0) {
      renderMarkets();
      setConnectionDisplay('stale', 'The latest MT5 timestamp is invalid. Your last saved prices remain visible for reference only.');
    } else {
      setConnectionDisplay('offline', 'The MT5 data timestamp is invalid and no saved snapshot exists.');
    }
    return false;
  }

  const receivedAge = (Date.now() - receivedTime) / 1000;

  if (receivedAge < -60) {
    if (Object.keys(latestPrices).length > 0) {
      renderMarkets();
      setConnectionDisplay('stale', 'The latest MT5 upload timestamp is unexpectedly in the future. Your previous saved prices remain visible.');
    } else {
      setConnectionDisplay('offline', 'The MT5 upload timestamp is unexpectedly in the future.');
    }
    return false;
  }

  const validPrices = {};

  data.prices.forEach(item => {
    if (
      item &&
      typeof item.symbol === 'string' &&
      Number.isFinite(Number(item.bid)) &&
      Number.isFinite(Number(item.ask)) &&
      Number(item.bid) > 0 &&
      Number(item.ask) > Number(item.bid)
    ) {
      validPrices[item.symbol] = item;
    }
  });

  if (Object.keys(validPrices).length === 0) {
    if (Object.keys(latestPrices).length > 0) {
      renderMarkets();
      setConnectionDisplay('stale', 'The latest snapshot contained no valid prices. Your previous saved prices remain visible for reference only.');
    } else {
      setConnectionDisplay('offline', 'The saved snapshot contains no valid price records.');
    }
    return false;
  }

  latestPrices = validPrices;
  lastReceivedAt = data.received_at;

  const tickTimes = Object.values(validPrices)
    .map(item => Number(item.tick_time))
    .filter(time => Number.isFinite(time) && time > 0);

  lastTickTime = tickTimes.length ? Math.max(...tickTimes) : null;

  renderMarkets();

  // A locally restored snapshot is never considered live.
  if (source === 'cache') {
    const age = (Date.now() - Date.parse(lastReceivedAt)) / 1000;

    setConnectionDisplay(
      'stale',
      'Showing the last market snapshot saved on this device. Upload age: ' +
        formatAge(age) +
        '. These prices are for reference only and cannot validate trade setups.'
    );

    return true;
  }

  // Save the latest validated snapshot for future offline use.
  saveMarketSnapshot(data);

  // An old upload means the bridge has not sent a recent snapshot.
  if (receivedAge > CONNECTION_TIMEOUT) {
    setConnectionDisplay(
      'stale',
      'No recent MT5 upload has arrived. The last saved prices are displayed for reference only and must not be used for current trade setups. Last upload: ' +
        formatAge(receivedAge) + '.'
    );
    return true;
  }

  // A recent upload does not guarantee a fresh market tick.
  if (tickAgeIsFresh(lastTickTime)) {
    setConnectionDisplay('live', 'Recent MT5 uploads and fresh market ticks are available.');
  } else {
    setConnectionDisplay(
      'stale',
      'The MT5 service has uploaded a snapshot, but its latest market tick is old or unavailable. The saved prices are for reference only.'
    );
  }

  return true;
}

function tickAgeIsFresh(tickTime) {
  if (!tickTime) return false;

  const tickAge = (Date.now() / 1000) - tickTime;
  return tickAge >= -60 && tickAge <= LIVE_TICK_AGE;
}

async function checkMT5Connection() {
  try {
    const response = await fetch(API_URL, {
      method:'GET',
      cache:'no-store'
    });

    if (!response.ok) {
      throw new Error('API returned HTTP ' + response.status);
    }

    const result = await response.json();

    if (result.status === 'received' && result.data) {
      updateMarketData(result.data, 'api');
    } else if (result.status === 'waiting') {
      if (Object.keys(latestPrices).length > 0) {
        renderMarkets();
        setConnectionDisplay(
          'stale',
          'The API is online but has no current snapshot. Your last saved prices remain visible for reference only.'
        );
      } else {
        setConnectionDisplay(
          'offline',
          'The API is online but has not received an MT5 market-data snapshot.'
        );
      }
    } else {
      if (Object.keys(latestPrices).length > 0) {
        renderMarkets();
        setConnectionDisplay(
          'stale',
          'The API returned an unexpected response. Your last saved prices remain visible for reference only.'
        );
      } else {
        setConnectionDisplay('offline', 'The API returned an unexpected response.');
      }
    }
  } catch (error) {
    console.error('TensoFX MT5 connection check failed:', error);

    if (Object.keys(latestPrices).length > 0) {
      renderMarkets();
      setConnectionDisplay(
        'stale',
        'Cannot reach the TensoFX market-data service. Your last saved prices remain visible for reference only. Check your internet connection.'
      );
    } else {
      setConnectionDisplay(
        'offline',
        'Cannot reach the TensoFX market-data service and no saved market snapshot exists. Check your internet connection.'
      );
    }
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
    ? `Your question: "${q}" The MT5 uploads and market ticks are recent, but verified candle history and a full analysis engine are still required before I can confirm a trade setup.`
    : connectionState === 'stale'
    ? `Your question: "${q}" The last saved MT5 prices are stale. I cannot verify a current trade setup from them.`
    : `Your question: "${q}" MT5 market data is not currently available. I can still explain trading concepts and methodology, but cannot verify current market conditions.`;

  $('#analystQuestion').value = '';
});

function renderWatchlist() {
  const host = $('#watchlistPicks');

  host.innerHTML = pairs
    .filter(p => [
      'EURUSD','GBPUSD','USDJPY','AUDUSD',
      'XAUUSD','EURJPY','EURGBP','USDCAD'
    ].includes(p.symbol))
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
      watchlist = new Set(saved.watchlist);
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
