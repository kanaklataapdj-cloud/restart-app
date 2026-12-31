(function () {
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

  function shouldBlockNow() {
    const host = location.hostname.toLowerCase().replace(/^www\./, "");
    const path = location.pathname.toLowerCase();
    if (BLOCKED_DOMAINS.some((d) => host === d || host.endsWith("." + d))) return true;
    if ((host === "youtube.com" || host.endsWith(".youtube.com")) && path.startsWith("/shorts")) return true;
    return false;
  }

  function blockIfEnabled() {
    if (!shouldBlockNow()) return;
    chrome.storage.local.get({ studyMode: true }, ({ studyMode }) => {
      if (studyMode) location.replace(chrome.runtime.getURL("blocked.html"));
    });
  }

  blockIfEnabled();
  let lastHref = location.href;
  setInterval(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      blockIfEnabled();
    }
  }, 400);
})();
