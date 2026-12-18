const params = new URLSearchParams(window.location.search);
const mode = params.get('mode') || 'pause';
const site = params.get('site') || '';
const label = params.get('label') || site || 'esta web';
const originalUrl = params.get('url') || '';

const badgeEl = document.getElementById('mode-badge');
const titleEl = document.getElementById('title');
const subtitleEl = document.getElementById('subtitle');
const orbWrapEl = document.getElementById('orb-wrap');
const countdownEl = document.getElementById('countdown');
const breathHintEl = document.getElementById('breath-hint');
const strictBoxEl = document.getElementById('strict-box');
const strictTimerEl = document.getElementById('strict-timer');
const resistBtn = document.getElementById('resist-btn');
const passBtn = document.getElementById('pass-btn');
const statsLineEl = document.getElementById('stats-line');

function formatMs(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
  if (!response || !response.ok) return;
  const { config } = response;
  const resistedToday = config.dailyStats?.resisted || 0;
  const siteAttempts = config.dailyStats?.attemptsBySite?.[site] || 1;
  statsLineEl.textContent = `Hoy has resistido ${resistedToday} veces en PC · Intentos en ${label}: ${siteAttempts}`;

  if (mode === 'strict' && config.strictLockUntil > Date.now()) {
    badgeEl.textContent = 'Modo Estricto';
    badgeEl.classList.add('strict');
    titleEl.textContent = `${label} está bloqueado ahora`;
    subtitleEl.textContent = 'Protegiendo tu bloque de atención sin distracciones.';
    orbWrapEl.classList.add('hidden');
    breathHintEl.classList.add('hidden');
    strictBoxEl.classList.remove('hidden');
    passBtn.classList.add('hidden');

    const updateStrict = () => {
      const left = config.strictLockUntil - Date.now();
      strictTimerEl.textContent = formatMs(left);
      if (left <= 0) {
        strictTimerEl.textContent = '00:00';
        subtitleEl.textContent = '¡Bloque terminado! Ya puedes cerrar o continuar.';
      }
    };
    updateStrict();
    setInterval(updateStrict, 1000);
    return;
  }

  if (mode === 'expired') {
    badgeEl.textContent = 'Tiempo agotado';
    titleEl.textContent = `Tus 5 minutos en ${label} terminaron`;
    subtitleEl.textContent =
      'Cierra la pestaña ahora para no caer en otra hora de scroll automático.';
  } else {
    titleEl.textContent = `Un segundo antes de abrir ${label}`;
    subtitleEl.textContent =
      'Respira 10 segundos. Tú decides si quieres entrar o proteger tu tiempo.';
  }

  let secondsLeft = 10;
  countdownEl.textContent = String(secondsLeft);

  const tick = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      clearInterval(tick);
      countdownEl.textContent = '✓';
      breathHintEl.textContent = 'Ahora elige con calma:';
      passBtn.classList.remove('hidden');
      return;
    }
    countdownEl.textContent = String(secondsLeft);
    if (secondsLeft <= 3) {
      breathHintEl.textContent = 'Suelta el aire...';
    } else if (secondsLeft <= 6) {
      breathHintEl.textContent = 'Sostén un instante...';
    }
  }, 1000);
});

resistBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'RESIST' });
});

passBtn.addEventListener('click', () => {
  passBtn.disabled = true;
  chrome.runtime.sendMessage({
    type: 'GRANT_PASS',
    minutes: 5,
    site,
    url: originalUrl,
  });
});
