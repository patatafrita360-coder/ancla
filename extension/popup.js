const resistedPill = document.getElementById('resisted-pill');
const statsSubtitle = document.getElementById('stats-subtitle');
const strictStatusEl = document.getElementById('strict-status');
const strictButtons = document.querySelectorAll('#strict-buttons button');
const lockTomorrowBtn = document.getElementById('lock-tomorrow-btn');
const siteListEl = document.getElementById('site-list');
const addForm = document.getElementById('add-form');
const newSiteInput = document.getElementById('new-site');
const webUrlInput = document.getElementById('web-url');
const openWebBtn = document.getElementById('open-web');

let currentSites = [];
let strictTimerId = null;

function formatRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (totalSec >= 3600) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${h}h ${String(m).padStart(2, '0')}min`;
  }
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderStrictStatus(until) {
  if (strictTimerId) clearInterval(strictTimerId);
  if (!until || until <= Date.now()) {
    strictStatusEl.classList.add('hidden');
    return;
  }
  strictStatusEl.classList.remove('hidden');

  const update = () => {
    const left = until - Date.now();
    if (left <= 0) {
      strictStatusEl.classList.add('hidden');
      clearInterval(strictTimerId);
      return;
    }
    strictStatusEl.textContent = `🔒 Ancla Firme activa · faltan ${formatRemaining(left)}`;
  };
  update();
  strictTimerId = setInterval(update, 1000);
}

function renderSites() {
  siteListEl.innerHTML = '';
  currentSites.forEach((site, idx) => {
    const row = document.createElement('div');
    row.className = 'site-row';

    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = Boolean(site.enabled);
    checkbox.addEventListener('change', () => {
      currentSites[idx].enabled = checkbox.checked;
      chrome.runtime.sendMessage({ type: 'SAVE_SITES', sites: currentSites });
    });

    const span = document.createElement('span');
    span.textContent = `${site.label || site.pattern} (${site.pattern})`;

    label.appendChild(checkbox);
    label.appendChild(span);
    row.appendChild(label);
    siteListEl.appendChild(row);
  });
}

chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
  if (!response || !response.ok) return;
  const { config } = response;
  const resisted = config.dailyStats?.resisted || 0;
  const passMinutes = config.dailyStats?.passMinutesToday || 0;
  resistedPill.textContent = `${resisted} vencidos hoy`;
  statsSubtitle.textContent = `${passMinutes} min en pases hoy`;
  currentSites = config.sites || [];
  webUrlInput.value = config.webAppUrl || '';
  renderSites();
  renderStrictStatus(config.strictLockUntil);
});

strictButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mins = Number(btn.getAttribute('data-mins')) || 30;
    chrome.runtime.sendMessage({ type: 'START_STRICT', minutes: mins }, (res) => {
      if (res && res.strictLockUntil) {
        renderStrictStatus(res.strictLockUntil);
      }
    });
  });
});

lockTomorrowBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'LOCK_UNTIL_TOMORROW' }, (res) => {
    if (res && res.strictLockUntil) {
      renderStrictStatus(res.strictLockUntil);
    }
  });
});

addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = newSiteInput.value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');
  if (!raw) return;

  if (!currentSites.some((s) => s.pattern === raw)) {
    currentSites.push({ pattern: raw, label: raw, enabled: true });
    chrome.runtime.sendMessage({ type: 'SAVE_SITES', sites: currentSites });
    renderSites();
  }
  newSiteInput.value = '';
});

webUrlInput.addEventListener('blur', () => {
  chrome.runtime.sendMessage({ type: 'SAVE_WEB_URL', url: webUrlInput.value.trim() });
});

openWebBtn.addEventListener('click', () => {
  const url = webUrlInput.value.trim();
  chrome.runtime.sendMessage({ type: 'SAVE_WEB_URL', url });
  if (url && url.startsWith('http')) {
    chrome.tabs.create({ url });
  }
});
