const BLOCKED_DOMAINS = [
  "instagram.com",
  "whatsapp.com",
  "facebook.com",
  "fb.com",
  "snapchat.com",
  "reddit.com",
  "x.com",
  "twitter.com",
  "threads.net",
  "tiktok.com",
  "pinterest.com",
  "discord.com",
  "twitch.tv",
  "poki.com",
  "crazygames.com",
];

function isBlockedUrl(rawUrl) {
  if (!rawUrl || !rawUrl.startsWith("http")) return false;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.toLowerCase();

    for (const domain of BLOCKED_DOMAINS) {
      if (host === domain || host.endsWith("." + domain)) {
        return true;
      }
    }
    if ((host === "youtube.com" || host.endsWith(".youtube.com")) && path.startsWith("/shorts")) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function blockedPageUrl() {
  return chrome.runtime.getURL("blocked.html");
}

async function applyRuleset(enabled) {
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: enabled ? ["study_rules"] : [],
    disableRulesetIds: enabled ? [] : ["study_rules"],
  });
}

async function sweepOpenTabs() {
  const { studyMode } = await chrome.storage.local.get({ studyMode: true });
  if (!studyMode) return;
  const tabs = await chrome.tabs.query({});
  const target = blockedPageUrl();
  for (const tab of tabs) {
    if (tab.id && isBlockedUrl(tab.url)) {
      await chrome.tabs.update(tab.id, { url: target }).catch(() => {});
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const { studyMode } = await chrome.storage.local.get({ studyMode: true });
  await chrome.storage.local.set({ studyMode });
  await applyRuleset(studyMode);
  await sweepOpenTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  const { studyMode } = await chrome.storage.local.get({ studyMode: true });
  await applyRuleset(studyMode);
  await sweepOpenTabs();
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const url = changeInfo.url || tab.url;
  if (!url || !isBlockedUrl(url)) return;
  const { studyMode } = await chrome.storage.local.get({ studyMode: true });
  if (studyMode) {
    chrome.tabs.update(tabId, { url: blockedPageUrl() }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "SET_STUDY_MODE") {
    const enabled = Boolean(message.enabled);
    applyRuleset(enabled)
      .then(() => (enabled ? sweepOpenTabs() : null))
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});
