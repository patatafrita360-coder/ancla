const DEFAULT_WEB_APP_URL = 'https://patatafrita360-coder.github.io/ancla/';

const DEFAULT_SITES = [
  { pattern: 'tiktok.com', label: 'TikTok', enabled: true },
  { pattern: 'instagram.com', label: 'Instagram', enabled: true },
  { pattern: 'x.com', label: 'X (Twitter)', enabled: true },
  { pattern: 'twitter.com', label: 'Twitter', enabled: true },
  { pattern: 'reddit.com', label: 'Reddit', enabled: true },
  { pattern: 'twitch.tv', label: 'Twitch', enabled: true },
  { pattern: 'facebook.com', label: 'Facebook', enabled: false },
  { pattern: 'youtube.com/shorts', label: 'YouTube Shorts', enabled: true },
];

function todayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function getConfig() {
  const stored = await chrome.storage.local.get([
    'sites',
    'passes',
    'strictLockUntil',
    'dailyStats',
    'webAppUrl',
  ]);

  let stats = stored.dailyStats;
  const key = todayKey();
  if (!stats || stats.date !== key) {
    stats = { date: key, resisted: 0, passes: 0, attemptsBySite: {} };
    await chrome.storage.local.set({ dailyStats: stats });
  }

  return {
    sites: Array.isArray(stored.sites) && stored.sites.length > 0 ? stored.sites : DEFAULT_SITES,
    passes: stored.passes && typeof stored.passes === 'object' ? stored.passes : {},
    strictLockUntil: typeof stored.strictLockUntil === 'number' ? stored.strictLockUntil : 0,
    dailyStats: stats,
    webAppUrl:
      typeof stored.webAppUrl === 'string' && stored.webAppUrl.trim()
        ? stored.webAppUrl
        : DEFAULT_WEB_APP_URL,
  };
}

function matchBlockedSite(rawUrl, sites) {
  if (!rawUrl || !rawUrl.startsWith('http')) return null;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const hostAndPath = `${host}${parsed.pathname.toLowerCase()}`;

  for (const site of sites) {
    if (!site.enabled) continue;
    const cleanPattern = String(site.pattern || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '');
    if (!cleanPattern) continue;

    if (cleanPattern.includes('/')) {
      if (hostAndPath.startsWith(cleanPattern) || hostAndPath.includes(cleanPattern)) {
        return site;
      }
    } else if (host === cleanPattern || host.endsWith(`.${cleanPattern}`)) {
      return site;
    }
  }
  return null;
}

function buildBlockedUrl(mode, site, originalUrl) {
  const base = chrome.runtime.getURL('blocked.html');
  const params = new URLSearchParams({
    mode,
    site: site.pattern,
    label: site.label || site.pattern,
    url: originalUrl,
  });
  return `${base}?${params.toString()}`;
}

async function checkAndRedirectTab(tabId, url) {
  if (!url || url.startsWith(chrome.runtime.getURL(''))) return;
  const config = await getConfig();
  const matched = matchBlockedSite(url, config.sites);
  if (!matched) return;

  const now = Date.now();
  if (config.strictLockUntil > now) {
    await chrome.tabs.update(tabId, { url: buildBlockedUrl('strict', matched, url) });
    return;
  }

  const passUntil = config.passes[matched.pattern] || 0;
  if (passUntil > now) {
    return;
  }

  const attemptsBySite = { ...(config.dailyStats.attemptsBySite || {}) };
  attemptsBySite[matched.pattern] = (attemptsBySite[matched.pattern] || 0) + 1;
  await chrome.storage.local.set({
    dailyStats: { ...config.dailyStats, attemptsBySite },
  });

  await chrome.tabs.update(tabId, { url: buildBlockedUrl('pause', matched, url) });
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['sites', 'webAppUrl']);
  const patch = {};
  if (!existing.sites) {
    patch.sites = DEFAULT_SITES;
  }
  if (!existing.webAppUrl) {
    patch.webAppUrl = DEFAULT_WEB_APP_URL;
  }
  if (Object.keys(patch).length > 0) {
    await chrome.storage.local.set(patch);
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const targetUrl = changeInfo.url || (changeInfo.status === 'loading' ? tab.url : null);
  if (targetUrl) {
    void checkAndRedirectTab(tabId, targetUrl);
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name.startsWith('pass:')) {
    const sitePattern = alarm.name.slice(5);
    const config = await getConfig();
    const nextPasses = { ...config.passes };
    delete nextPasses[sitePattern];
    await chrome.storage.local.set({ passes: nextPasses });

    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (!tab.id || !tab.url) continue;
      const matched = matchBlockedSite(tab.url, config.sites);
      if (matched && matched.pattern === sitePattern) {
        await chrome.tabs.update(tab.id, {
          url: buildBlockedUrl('expired', matched, tab.url),
        });
      }
    }
  } else if (alarm.name === 'strict_end') {
    await chrome.storage.local.set({ strictLockUntil: 0 });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  void (async () => {
    const config = await getConfig();

    if (message.type === 'GET_STATE') {
      sendResponse({ ok: true, config });
      return;
    }

    if (message.type === 'RESIST') {
      const nextStats = {
        ...config.dailyStats,
        resisted: (config.dailyStats.resisted || 0) + 1,
      };
      await chrome.storage.local.set({ dailyStats: nextStats });

      const tabId = message.tabId || sender.tab?.id;
      if (tabId) {
        try {
          await chrome.tabs.remove(tabId);
        } catch {
          await chrome.tabs.update(tabId, { url: 'about:blank' });
        }
      }
      sendResponse({ ok: true, dailyStats: nextStats });
      return;
    }

    if (message.type === 'GRANT_PASS') {
      const minutes = Number(message.minutes) || 5;
      const sitePattern = String(message.site || '');
      const targetUrl = String(message.url || '');
      const until = Date.now() + minutes * 60_000;

      const nextPasses = { ...config.passes, [sitePattern]: until };
      const nextStats = {
        ...config.dailyStats,
        passes: (config.dailyStats.passes || 0) + 1,
      };

      await chrome.storage.local.set({ passes: nextPasses, dailyStats: nextStats });
      await chrome.alarms.create(`pass:${sitePattern}`, { delayInMinutes: minutes });

      const tabId = message.tabId || sender.tab?.id;
      if (tabId && targetUrl.startsWith('http')) {
        await chrome.tabs.update(tabId, { url: targetUrl });
      }
      sendResponse({ ok: true });
      return;
    }

    if (message.type === 'START_STRICT') {
      const minutes = Math.max(5, Number(message.minutes) || 25);
      const until = Date.now() + minutes * 60_000;
      await chrome.storage.local.set({ strictLockUntil: until });
      await chrome.alarms.create('strict_end', { delayInMinutes: minutes });

      // Redirect any already-open blocked tabs immediately
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (!tab.id || !tab.url) continue;
        const matched = matchBlockedSite(tab.url, config.sites);
        if (matched) {
          await chrome.tabs.update(tab.id, {
            url: buildBlockedUrl('strict', matched, tab.url),
          });
        }
      }
      sendResponse({ ok: true, strictLockUntil: until });
      return;
    }

    if (message.type === 'SAVE_SITES') {
      await chrome.storage.local.set({ sites: message.sites });
      sendResponse({ ok: true });
      return;
    }

    if (message.type === 'SAVE_WEB_URL') {
      await chrome.storage.local.set({ webAppUrl: String(message.url || '') });
      sendResponse({ ok: true });
      return;
    }

    sendResponse({ ok: false });
  })();

  return true;
});
