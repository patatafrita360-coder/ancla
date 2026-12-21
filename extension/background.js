const SITES_VERSION = 2;

const DEFAULT_SITES = [
  { pattern: 'x.com', label: 'X', enabled: true },
  { pattern: 'twitter.com', label: 'Twitter / X', enabled: true },
  { pattern: 'instagram.com/reels', label: 'Instagram Reels', enabled: true },
  { pattern: 'instagram.com', label: 'Instagram completo', enabled: false },
  { pattern: 'youtube.com/shorts', label: 'YouTube Shorts', enabled: false },
  { pattern: 'reddit.com', label: 'Reddit', enabled: false },
];

function todayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNextSevenAmTimestamp() {
  const now = new Date();
  const target = new Date(now.getTime());
  target.setHours(7, 0, 0, 0);
  if (now.getHours() >= 7 || target.getTime() - now.getTime() < 60 * 60_000) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

async function getConfig() {
  const stored = await chrome.storage.local.get([
    'sites',
    'sitesVersion',
    'passes',
    'strictLockUntil',
    'dailyStats',
    'webAppUrl',
  ]);

  let sites = stored.sites;
  if (!Array.isArray(sites) || sites.length === 0 || stored.sitesVersion !== SITES_VERSION) {
    sites = DEFAULT_SITES;
    await chrome.storage.local.set({ sites, sitesVersion: SITES_VERSION });
  }

  let stats = stored.dailyStats;
  const key = todayKey();
  if (!stats || stats.date !== key) {
    stats = { date: key, resisted: 0, passes: 0, passMinutesToday: 0, attemptsBySite: {} };
    await chrome.storage.local.set({ dailyStats: stats });
  } else if (typeof stats.passMinutesToday !== 'number') {
    stats = { ...stats, passMinutesToday: 0 };
    await chrome.storage.local.set({ dailyStats: stats });
  }

  return {
    sites,
    passes: stored.passes && typeof stored.passes === 'object' ? stored.passes : {},
    strictLockUntil: typeof stored.strictLockUntil === 'number' ? stored.strictLockUntil : 0,
    dailyStats: stats,
    webAppUrl: typeof stored.webAppUrl === 'string' ? stored.webAppUrl : '',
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

async function redirectOpenBlockedTabs(sites, mode) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.id || !tab.url) continue;
    const matched = matchBlockedSite(tab.url, sites);
    if (matched) {
      await chrome.tabs.update(tab.id, {
        url: buildBlockedUrl(mode, matched, tab.url),
      });
    }
  }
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
  const existing = await chrome.storage.local.get(['sitesVersion']);
  if (existing.sitesVersion !== SITES_VERSION) {
    await chrome.storage.local.set({ sites: DEFAULT_SITES, sitesVersion: SITES_VERSION });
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
      const minutes = Math.max(1, Number(message.minutes) || 3);
      const sitePattern = String(message.site || '');
      const targetUrl = String(message.url || '');
      const until = Date.now() + minutes * 60_000;

      const nextPasses = { ...config.passes, [sitePattern]: until };
      const nextStats = {
        ...config.dailyStats,
        passes: (config.dailyStats.passes || 0) + 1,
        passMinutesToday: (config.dailyStats.passMinutesToday || 0) + minutes,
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
      const minutes = Math.max(5, Number(message.minutes) || 30);
      const until = Date.now() + minutes * 60_000;
      await chrome.storage.local.set({ strictLockUntil: until });
      await chrome.alarms.create('strict_end', { when: until });

      await redirectOpenBlockedTabs(config.sites, 'strict');
      sendResponse({ ok: true, strictLockUntil: until });
      return;
    }

    if (message.type === 'LOCK_UNTIL_TOMORROW') {
      const until = getNextSevenAmTimestamp();
      await chrome.storage.local.set({ strictLockUntil: until });
      await chrome.alarms.create('strict_end', { when: until });

      await redirectOpenBlockedTabs(config.sites, 'strict');
      sendResponse({ ok: true, strictLockUntil: until });
      return;
    }

    if (message.type === 'SAVE_SITES') {
      await chrome.storage.local.set({ sites: message.sites, sitesVersion: SITES_VERSION });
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
