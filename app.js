/* ==========================================================================
   LockIn Pro — Zero-Lag Desktop Study App
   Built by a Student, For Students • 100% Free to Use
   ========================================================================== */

(function () {
  "use strict";

  const FOUNDER_NAME = "ReStart Team";
  const PLEDGE_PHRASE = "I will study now";
  const HERO_RING_CIRC = 2 * Math.PI * 56;
  const ACTIVE_RING_CIRC = 2 * Math.PI * 96;

  const STORAGE_KEYS = {
    theme: "restart_theme_v6",
    user: "lockin_student_user",
    session: "lockin_active_session",
    history: "lockin_session_history",
    blockedSites: "lockin_blocked_sites",
    allowedSites: "lockin_allowed_sites",
    guardStats: "lockin_guard_stats",
    missions: "lockin_missions",
    bonusXP: "lockin_bonus_xp",
    exam: "lockin_target_exam",
    urges: "reclaim_urges_resisted",
  };

  const QUOTES = [
    "\"One focused hour today saves three panicked hours before the exam.\"",
    "\"Discipline beats motivation every single morning.\"",
    "\"You won't remember the Reels you skipped — you'll remember the goals you hit.\"",
    "\"Make your parents proud with quiet, daily hard work.\"",
    "\"Block the noise today so your future shines tomorrow.\"",
    "\"Toppers protect their focus like gold.\"",
  ];

  const RANKS = [
    { level: 1, minXP: 0, title: "Seed of Discipline", emoji: "🌱" },
    { level: 2, minXP: 500, title: "Rising Sprout", emoji: "🌿" },
    { level: 3, minXP: 1200, title: "Strong Sapling", emoji: "🪴" },
    { level: 4, minXP: 2500, title: "Focus Tree", emoji: "🌳" },
    { level: 5, minXP: 4500, title: "Iron Oak", emoji: "🌲" },
    { level: 6, minXP: 7500, title: "Legend Grove", emoji: "✨" },
  ];

  const DEFAULT_BLOCKED = [
    { label: "All Instagram & Reels", domain: "instagram.com", active: true },
    { label: "WhatsApp Web", domain: "whatsapp.com", active: true },
    { label: "YouTube Shorts", domain: "youtube.com/shorts", active: true },
    { label: "Facebook", domain: "facebook.com", active: true },
    { label: "Snapchat", domain: "snapchat.com", active: true },
    { label: "Reddit & X", domain: "reddit.com", active: true },
    { label: "Discord / Twitch", domain: "discord.com", active: true },
    { label: "Browser Games (Poki)", domain: "poki.com", active: true },
  ];

  const DEFAULT_ALLOWED = [
    { label: "NCERT Official", domain: "ncert.nic.in", active: true },
    { label: "Physics Wallah", domain: "pw.live", active: true },
    { label: "Khan Academy", domain: "khanacademy.org", active: true },
    { label: "Wikipedia", domain: "wikipedia.org", active: true },
    { label: "GeeksforGeeks", domain: "geeksforgeeks.org", active: true },
  ];

  const DEFAULT_MISSIONS = [
    { id: "m1", title: "Revise today's key formulas & notes", subject: "Physics", done: false },
    { id: "m2", title: "Solve 10 practice questions without phone", subject: "Maths", done: false },
  ];

  const STUDY_KEYWORDS = [
    "physics", "chemistry", "maths", "math", "biology", "ncert", "cbse",
    "jee", "neet", "lecture", "tutorial", "chapter", "notes", "exam",
    "calculus", "algebra", "history", "economics", "commerce", "accounts",
    "python", "coding", "javascript", "html", "css", "science", "study",
    "revision", "course", "class 11", "class 12", "newton", "thermodynamics",
  ];

  const KNOWN_DISTRACTIONS = [
    { match: "instagram.com", name: "Instagram & Reels" },
    { match: "whatsapp.com", name: "WhatsApp Web" },
    { match: "facebook.com", name: "Facebook" },
    { match: "fb.com", name: "Facebook" },
    { match: "snapchat.com", name: "Snapchat" },
    { match: "reddit.com", name: "Reddit" },
    { match: "twitter.com", name: "X / Twitter" },
    { match: "x.com", name: "X / Twitter" },
    { match: "tiktok.com", name: "TikTok" },
    { match: "discord.com", name: "Discord" },
    { match: "twitch.tv", name: "Twitch" },
    { match: "pinterest.com", name: "Pinterest" },
    { match: "threads.net", name: "Threads" },
    { match: "poki.com", name: "Browser Games (Poki)" },
    { match: "crazygames.com", name: "Browser Games (CrazyGames)" },
    { match: "netflix.com", name: "Netflix" },
  ];

  const KNOWN_STUDY_DOMAINS = [
    "ncert.nic.in", "khanacademy.org", "pw.live", "wikipedia.org",
    "geeksforgeeks.org", "coursera.org", "edx.org", "mit.edu", "ocw.mit.edu",
    "developer.mozilla.org", "w3schools.com", "freecodecamp.org", "brilliant.org",
    "wolframalpha.com", "desmos.com", "scholar.google.com", "cbseacademic.nic.in",
    "byjus.com", "vedantu.com", "unacademy.com", "toppr.com", "embibe.com",
    "stackoverflow.com", "github.com",
  ];

  const STARTER_WEEK_MINUTES = [95, 120, 60, 150, 110, 180, 0];

  // State
  let currentUser = loadJSON(STORAGE_KEYS.user, null);
  let blockedSites = loadJSON(STORAGE_KEYS.blockedSites, DEFAULT_BLOCKED);
  let allowedSites = loadJSON(STORAGE_KEYS.allowedSites, DEFAULT_ALLOWED);
  let sessionHistory = loadJSON(STORAGE_KEYS.history, []);
  let guardStats = loadJSON(STORAGE_KEYS.guardStats, { blocked: 0, allowed: 0 });
  let missions = loadJSON(STORAGE_KEYS.missions, DEFAULT_MISSIONS);
  let bonusXP = Number(loadJSON(STORAGE_KEYS.bonusXP, 0)) || 0;
  let urgesResisted = Number(loadJSON(STORAGE_KEYS.urges, 0)) || 0;
  let exam = loadJSON(STORAGE_KEYS.exam, { name: "Target Exam", date: "2027-02-20" });
  let breatheInterval = null;
  let activeSession = loadJSON(STORAGE_KEYS.session, null);
  let lockInterval = null;
  let toastTimeout = null;
  let quoteIndex = 0;
  let authMode = "signup";
  let deferredInstallPrompt = null;

  let audioCtx = null;
  let masterGain = null;
  let activeAudioStoppers = [];

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function escapeHTML(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function formatHMS(ms) {
    const t = Math.max(0, Math.floor(ms / 1000));
    return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((v) => String(v).padStart(2, "0")).join(":");
  }
  function formatDurationLabel(mins) {
    const h = Math.floor(mins / 60), m = mins % 60;
    if (h && m) return `${h}h ${m}m`;
    if (h) return `${h} hr${h > 1 ? "s" : ""}`;
    return `${m} min`;
  }
  function normalizeDomain(input) {
    return input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[?#]/)[0].replace(/\/+$/, "");
  }
  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 3200);
  }

  // Local Student Login Gate
  function renderUserChip() {
    const dot = document.getElementById("userAvatarDot");
    const label = document.getElementById("userNameLabel");
    if (currentUser && currentUser.name) {
      dot.textContent = currentUser.name.trim()[0].toUpperCase();
      label.textContent = currentUser.name.split(/\s+/)[0];
    } else {
      dot.textContent = "S";
      label.textContent = "Sign In";
    }
  }

  function initAuthGate() {
    const gate = document.getElementById("authGate");
    const nameGroup = document.getElementById("authNameGroup");
    const classGroup = document.getElementById("authClassGroup");
    const submitBtn = document.getElementById("authSubmitBtn");

    renderUserChip();
    // Landing/advertisement page opens FIRST — no forced login popup on the website!
    // Users create an account & password inside the installed Windows desktop app.
    gate.hidden = true;

    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        authMode = tab.dataset.authTab;
        document.querySelectorAll(".auth-tab").forEach((t) => t.classList.toggle("active", t === tab));
        const isSignup = authMode === "signup";
        nameGroup.hidden = !isSignup;
        classGroup.hidden = !isSignup;
        submitBtn.textContent = isSignup ? "Create Free Account →" : "Sign In →";
      });
    });

    document.getElementById("authForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("authEmail").value.trim();
      if (!email) return;
      const rawName = document.getElementById("authName").value.trim();
      const name = authMode === "signup"
        ? (rawName || email.split("@")[0])
        : (currentUser?.name || email.split("@")[0]);
      currentUser = {
        name,
        email,
        goal: document.getElementById("authClass").value,
        isGuest: false,
      };
      saveJSON(STORAGE_KEYS.user, currentUser);
      renderUserChip();
      gate.hidden = true;
      showToast(`Welcome to LockIn Pro, ${name}!`);
    });

    document.getElementById("guestContinueBtn")?.addEventListener("click", () => {
      currentUser = { name: "Guest", email: "guest", goal: "Senior Secondary", isGuest: true };
      saveJSON(STORAGE_KEYS.user, currentUser);
      renderUserChip();
      gate.hidden = true;
      showToast("Welcome to ReStart — ₹0 Monthly Fee!");
    });

    document.getElementById("userChipBtn")?.addEventListener("click", () => {
      gate.hidden = false;
      if (currentUser && !currentUser.isGuest) {
        document.getElementById("authEmail").value = currentUser.email || "";
        document.getElementById("authName").value = currentUser.name || "";
      }
    });
  }

  // XP, Ranks & Exam Countdown
  function getTotalXP() {
    return sessionHistory.reduce((sum, s) => sum + (s.minutes || 0) * 10 + (s.status === "completed" ? 50 : 0), 0) + bonusXP;
  }
  function getRankInfo(xp) {
    let current = RANKS[0], next = RANKS[1];
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXP) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((xp - current.minXP) / (next.minXP - current.minXP)) * 100)) : 100;
    return { current, next, pct };
  }
  function renderHUD() {
    const xp = getTotalXP();
    const { current, next, pct } = getRankInfo(xp);
    document.getElementById("xpLevelLabel").textContent = `LVL ${current.level}`;
    document.getElementById("xpRankLabel").textContent = current.title;
    document.getElementById("treeEmoji").textContent = current.emoji;
    const hTree = document.getElementById("heroTreeStage");
    if (hTree) hTree.textContent = `${current.emoji} ${current.title.split(" ")[0]}`;
    const hUrge = document.getElementById("heroUrgesCount");
    if (hUrge) hUrge.textContent = String(urgesResisted);
    const sUrge = document.getElementById("statUrges");
    if (sUrge) sUrge.textContent = String(urgesResisted);
    document.getElementById("xpText").textContent = next ? `${xp} / ${next.minXP} XP` : `${xp} XP (MAX)`;
    document.getElementById("xpBarFill").style.width = `${Math.max(4, pct)}%`;
    document.getElementById("statTotalXP").textContent = `${xp} XP`;
    renderExamCountdown();
  }
  function renderExamCountdown() {
    document.getElementById("examLabel").textContent = (exam.name || "TARGET EXAM").toUpperCase();
    const el = document.getElementById("examCountdown");
    if (!exam.date) { el.textContent = "Set date"; return; }
    const diff = new Date(`${exam.date}T09:00:00`).getTime() - Date.now();
    if (diff <= 0) { el.textContent = "Exam Day!"; return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    el.textContent = `${d}d ${h}h ${m}m`;
  }
  function initExamModal() {
    const modal = document.getElementById("examModal");
    const close = () => { modal.hidden = true; };
    document.getElementById("editExamBtn")?.addEventListener("click", () => {
      document.getElementById("inputExamName").value = exam.name || "";
      document.getElementById("inputExamDate").value = exam.date || "";
      modal.hidden = false;
    });
    document.getElementById("closeExamModal")?.addEventListener("click", close);
    modal?.addEventListener("click", (e) => { if (e.target === modal) close(); });
    document.getElementById("examForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      exam = {
        name: document.getElementById("inputExamName").value.trim() || "Target Exam",
        date: document.getElementById("inputExamDate").value || "2027-02-20",
      };
      saveJSON(STORAGE_KEYS.exam, exam);
      renderExamCountdown();
      close();
      showToast("Exam countdown updated!");
    });
  }

  // Share App Button
  function initShare() {
    document.getElementById("shareAppBtn")?.addEventListener("click", async () => {
      const text = `ReStart for Windows — a free student focus app with zero monthly fees. Blocks social media, Reels, Shorts, apps & games while keeping study channels open.`;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Share message copied! Paste on WhatsApp or Instagram.");
      } catch {
        showToast("Copy & share ReStart with your friends!");
      }
    });
  }

  // PWA Install
  function initPWA() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });
    const modal = document.getElementById("installModal");
    const close = () => { modal.hidden = true; };
    document.querySelectorAll(".install-trigger").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          const res = await deferredInstallPrompt.userChoice;
          if (res.outcome === "accepted") showToast("LockIn Pro installed on your PC!");
          deferredInstallPrompt = null;
        } else {
          modal.hidden = false;
        }
      });
    });
    document.getElementById("closeInstallModal")?.addEventListener("click", close);
    document.getElementById("closeInstallModalBtn")?.addEventListener("click", close);
    modal?.addEventListener("click", (e) => { if (e.target === modal) close(); });
  }

  // Theme & Mobile Menu
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) || "dark";
    document.documentElement.setAttribute("data-theme", saved);
    document.getElementById("themeToggle")?.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(STORAGE_KEYS.theme, next);
    });
  }

  // Hero Live Window Tab Switcher
  function initHeroWindowTabs() {
    const tabs = document.querySelectorAll(".win-tab");
    const scenes = document.querySelectorAll(".win-scene");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.dataset.winTab;
        tabs.forEach((t) => t.classList.toggle("active", t === tab));
        scenes.forEach((s) => s.classList.toggle("active", s.id === `win-scene-${key}`));
      });
    });
  }

  // Interactive Evening Flow Timeline (With ReStart vs Without ReStart)
  function initEveningFlow() {
    const track = document.getElementById("timelineTrack");
    const onBtn = document.getElementById("flowOnBtn");
    const offBtn = document.getElementById("flowOffBtn");
    if (!track || !onBtn || !offBtn) return;

    const WITH_DATA = [
      { time: "6:00 PM", title: "Start Exam Beast", desc: "ReStart closes Discord & games automatically. Soft Rain starts.", good: true },
      { time: "7:15 PM", title: "Urge hits — breathe", desc: "10-second Mindful Pause stops you from opening Reels. +25 XP.", good: true },
      { time: "8:30 PM", title: "Physics complete", desc: "3 study tasks checked off. Your Focus Tree grows to Level 2.", good: true },
      { time: "9:30 PM", title: "Done with calm", desc: "Parent report ready. Zero guilt. Early, peaceful sleep.", good: true },
    ];
    const WITHOUT_DATA = [
      { time: "6:00 PM", title: "Just 5 min of Reels", desc: "One click into Instagram Web turns into 45 minutes lost.", good: false },
      { time: "7:15 PM", title: "Rabbit hole", desc: "YouTube Shorts & Discord ping every 4 minutes. Brain scattered.", good: false },
      { time: "8:30 PM", title: "Half chapter done", desc: "Guilt kicks in. You switch back and forth between notes and tabs.", good: false },
      { time: "11:30 PM", title: "Late-night panic", desc: "Tired eyes, unfinished syllabus, and stress before school.", good: false },
    ];

    function render(items) {
      track.innerHTML = items
        .map(
          (item) => `
          <article class="time-card ${item.good ? "is-good" : "is-bad"}">
            <div class="time-hour">${item.time}</div>
            <h4>${item.title}</h4>
            <p>${item.desc}</p>
          </article>`
        )
        .join("");
    }

    onBtn.addEventListener("click", () => {
      onBtn.classList.add("active-on");
      offBtn.classList.remove("active-off");
      render(WITH_DATA);
    });
    offBtn.addEventListener("click", () => {
      offBtn.classList.add("active-off");
      onBtn.classList.remove("active-on");
      render(WITHOUT_DATA);
    });

    render(WITH_DATA);
  }

  // Smooth Scroll Reveal
  function initScrollReveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in-view"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    els.forEach((el) => obs.observe(el));
  }
  function initMobileMenu() {
    const btn = document.getElementById("mobileMenuBtn");
    const menu = document.getElementById("mobileMenu");
    if (!btn || !menu) return;
    btn.addEventListener("click", () => {
      const open = !menu.hidden;
      menu.hidden = open;
      btn.setAttribute("aria-expanded", String(!open));
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }));
  }

  // Hero Ring Live Preview
  function initHeroPreview() {
    const timerEl = document.getElementById("heroTimer");
    const ringEl = document.getElementById("heroRingFill");
    if (!timerEl || !ringEl) return;
    let remaining = (2 * 3600 + 14 * 60 + 38) * 1000;
    const total = 4 * 3600 * 1000;
    setInterval(() => {
      remaining -= 1000;
      if (remaining < 60000) remaining = (2 * 3600 + 14 * 60 + 38) * 1000;
      timerEl.textContent = formatHMS(remaining);
      const pct = Math.min(1, Math.max(0.1, (total - remaining) / total));
      ringEl.style.strokeDashoffset = String(HERO_RING_CIRC * (1 - pct));
    }, 1000);
  }

  function initQuotes() {
    document.getElementById("nextQuoteBtn")?.addEventListener("click", () => {
      quoteIndex = (quoteIndex + 1) % QUOTES.length;
      document.getElementById("quoteText").textContent = QUOTES[quoteIndex];
    });
  }

  // Tabs
  function switchStudioTab(tabName) {
    document.querySelectorAll(".studio-tab").forEach((t) => {
      const on = t.dataset.tab === tabName;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll(".studio-panel").forEach((p) => { p.hidden = p.id !== `panel-${tabName}`; });
    if (tabName === "analytics") renderAnalytics();
  }
  function initTabs() {
    document.querySelectorAll(".studio-tab").forEach((t) => t.addEventListener("click", () => switchStudioTab(t.dataset.tab)));
    document.querySelectorAll("[data-open-tab]").forEach((el) => el.addEventListener("click", () => { if (el.dataset.openTab) switchStudioTab(el.dataset.openTab); }));
  }

  // Timer Setup
  function renderSiteChips() {
    const bg = document.getElementById("blockedSitesGrid");
    const ag = document.getElementById("whitelistGrid");
    bg.innerHTML = blockedSites.map((s, i) => `<button type="button" class="site-chip ${s.active ? "active-block" : ""}" data-block-idx="${i}"><span>${s.active ? "✕" : "+"}</span><span>${escapeHTML(s.label)}</span></button>`).join("");
    bg.querySelectorAll("[data-block-idx]").forEach((btn) => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.blockIdx);
      blockedSites[i].active = !blockedSites[i].active;
      saveJSON(STORAGE_KEYS.blockedSites, blockedSites);
      renderSiteChips(); updateSummary();
    }));
    ag.innerHTML = allowedSites.map((s, i) => `<button type="button" class="site-chip ${s.active ? "active-allow" : ""}" data-allow-idx="${i}"><span>${s.active ? "✓" : "+"}</span><span>${escapeHTML(s.label)}</span></button>`).join("");
    ag.querySelectorAll("[data-allow-idx]").forEach((btn) => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.allowIdx);
      allowedSites[i].active = !allowedSites[i].active;
      saveJSON(STORAGE_KEYS.allowedSites, allowedSites);
      renderSiteChips(); updateSummary();
    }));
  }
  function getSelectedDurationMinutes() {
    return Math.max(0, Math.min(24, Number(document.getElementById("customHours")?.value || 0))) * 60 + Math.max(0, Math.min(59, Number(document.getElementById("customMinutes")?.value || 0)));
  }
  function getSelectedMode() {
    return document.querySelector('input[name="lockMode"]:checked')?.value || "strict";
  }
  function getBreakPlan(mins) {
    const count = Math.max(0, Math.floor(mins / 60));
    if (count === 0) return mins >= 25 ? "1 × 5 min break" : "0 breaks";
    return `${count} × 10 min break${count > 1 ? "s" : ""}`;
  }
  function updateSummary() {
    const mins = getSelectedDurationMinutes();
    const mode = getSelectedMode();
    document.getElementById("sumDuration").textContent = mins > 0 ? formatDurationLabel(mins) : "Set time";
    const sb = document.getElementById("sumBreaks");
    if (sb) sb.textContent = getBreakPlan(mins);
    document.getElementById("sumXP").textContent = mins > 0 ? `+${mins * 10 + 50} XP` : "0 XP";
    document.getElementById("sumMode").textContent = "₹50 Early Exit";
    document.getElementById("sumBlocked").textContent = `${blockedSites.filter((s) => s.active).length} rules`;
  }
  function initSetupControls() {
    renderSiteChips();
    const hInput = document.getElementById("customHours");
    const mInput = document.getElementById("customMinutes");
    const presets = document.querySelectorAll(".preset-btn");
    presets.forEach((btn) => btn.addEventListener("click", () => {
      presets.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const total = Number(btn.dataset.minutes);
      hInput.value = Math.floor(total / 60);
      mInput.value = total % 60;
      updateSummary();
    }));
    [hInput, mInput].forEach((i) => i?.addEventListener("input", () => { presets.forEach((b) => b.classList.remove("active")); updateSummary(); }));
    document.querySelectorAll('input[name="lockMode"]').forEach((r) => r.addEventListener("change", () => {
      document.querySelectorAll(".mode-card").forEach((c) => c.classList.toggle("selected", c.dataset.modeCard === r.value));
      updateSummary();
    }));
    document.getElementById("addBlockBtn")?.addEventListener("click", () => {
      const inp = document.getElementById("customBlockInput");
      const d = normalizeDomain(inp.value);
      if (!d || !d.includes(".")) return showToast("Enter a domain like twitch.tv");
      if (!blockedSites.some((s) => s.domain === d)) {
        blockedSites.push({ label: d, domain: d, active: true });
        saveJSON(STORAGE_KEYS.blockedSites, blockedSites);
        renderSiteChips(); updateSummary();
      }
      inp.value = ""; showToast(`Blocked ${d}`);
    });
    document.getElementById("addAllowBtn")?.addEventListener("click", () => {
      const inp = document.getElementById("customAllowInput");
      const d = normalizeDomain(inp.value);
      if (!d || !d.includes(".")) return showToast("Enter a study domain like coursera.org");
      if (!allowedSites.some((s) => s.domain === d)) {
        allowedSites.push({ label: d, domain: d, active: true });
        saveJSON(STORAGE_KEYS.allowedSites, allowedSites);
        renderSiteChips(); updateSummary();
      }
      inp.value = ""; showToast(`Allowed ${d}`);
    });
    document.getElementById("startLockBtn")?.addEventListener("click", () => {
      const mins = getSelectedDurationMinutes();
      if (mins < 1) return showToast("Pick at least 1 minute.");
      const phrase = document.getElementById("pledgeInput");
      if (phrase.value.trim().toLowerCase() !== PLEDGE_PHRASE.toLowerCase()) {
        phrase.focus();
        return showToast(`Type "${PLEDGE_PHRASE}" to start.`);
      }
      const now = Date.now();
      activeSession = {
        title: document.getElementById("sessionTitle").value.trim() || "Deep Study Session",
        mode: getSelectedMode(),
        startTime: now,
        endTime: now + mins * 60 * 1000,
        durationMinutes: mins,
        blocked: blockedSites.filter((s) => s.active).map((s) => s.label),
        allowed: allowedSites.filter((s) => s.active).map((s) => s.label),
      };
      saveJSON(STORAGE_KEYS.session, activeSession);
      phrase.value = "";
      renderActiveLock();
      showToast("Study Lock Started! You got this!");
    });
    document.querySelectorAll(".focus-mode-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const title = chip.dataset.fmodeTitle;
        const total = Number(chip.dataset.fmodeMins);
        const style = chip.dataset.fmodeStyle;
        document.getElementById("sessionTitle").value = title;
        hInput.value = Math.floor(total / 60);
        mInput.value = total % 60;
        const radio = document.querySelector(`input[name="lockMode"][value="${style}"]`);
        if (radio) {
          radio.checked = true;
          document.querySelectorAll(".mode-card").forEach((c) => c.classList.toggle("selected", c.dataset.modeCard === style));
        }
        presets.forEach((b) => b.classList.toggle("active", Number(b.dataset.minutes) === total));
        updateSummary();
        showToast(`${title} selected! Type "${PLEDGE_PHRASE}" to start.`);
      });
    });

    updateSummary();
  }

  // Mindful Pause & Breathe Modal
  function initBreatheModal() {
    const modal = document.getElementById("breatheModal");
    const timerEl = document.getElementById("breathTimer");
    const cueEl = document.getElementById("breathCue");
    if (!modal) return;

    const close = () => {
      clearInterval(breatheInterval);
      modal.hidden = true;
    };

    document.getElementById("breatheBtn")?.addEventListener("click", () => {
      let left = 10;
      timerEl.textContent = String(left);
      cueEl.textContent = "Breathe In...";
      modal.querySelectorAll(".urge-btn").forEach((b) => b.classList.remove("active"));
      modal.hidden = false;
      clearInterval(breatheInterval);
      breatheInterval = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          clearInterval(breatheInterval);
          timerEl.textContent = "✓";
          cueEl.textContent = "Calm & Ready!";
          return;
        }
        timerEl.textContent = String(left);
        cueEl.textContent = left > 6 ? "Breathe In..." : left > 3 ? "Hold Gently..." : "Breathe Out...";
      }, 1000);
    });

    modal.querySelectorAll(".urge-btn").forEach((b) => {
      b.addEventListener("click", () => {
        modal.querySelectorAll(".urge-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      });
    });

    document.getElementById("claimUrgeBtn")?.addEventListener("click", () => {
      urgesResisted += 1;
      bonusXP += 25;
      saveJSON(STORAGE_KEYS.urges, urgesResisted);
      saveJSON(STORAGE_KEYS.bonusXP, bonusXP);
      close();
      renderHUD();
      showToast("Urge defeated! +25 XP — Focus Tree nourished!");
    });

    document.getElementById("closeBreatheModal")?.addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  }
  function renderActiveLock() {
    const setupEl = document.getElementById("timerSetup");
    const activeEl = document.getElementById("timerActive");
    if (!activeSession) { setupEl.hidden = false; activeEl.hidden = true; clearInterval(lockInterval); return; }
    setupEl.hidden = true; activeEl.hidden = false;
    document.getElementById("activeSessionName").textContent = activeSession.title;
    document.getElementById("activeEndTime").textContent = `Ends at ${new Date(activeSession.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    document.getElementById("activeModeBadge").textContent = "₹50 COMPULSORY EARLY EXIT";
    const exitBtn = document.getElementById("attemptExitBtn");
    exitBtn.disabled = false;
    exitBtn.textContent = "Exit Early (Compulsory ₹50)";
    document.getElementById("activeBlockedChips").innerHTML = activeSession.blocked.map((s) => `<span class="mini-chip chip-red">${escapeHTML(s)}</span>`).join("");
    document.getElementById("activeAllowedChips").innerHTML = activeSession.allowed.map((s) => `<span class="mini-chip chip-green">${escapeHTML(s)}</span>`).join("");
    clearInterval(lockInterval); tickActiveLock(); lockInterval = setInterval(tickActiveLock, 500);
  }
  function tickActiveLock() {
    if (!activeSession) return;
    const totalMs = Math.max(1000, activeSession.endTime - activeSession.startTime);
    const rem = activeSession.endTime - Date.now();
    if (rem <= 0) return finishSession("completed");
    const pct = Math.min(100, Math.max(0, ((totalMs - rem) / totalMs) * 100));
    document.getElementById("activeClock").textContent = formatHMS(rem);
    document.getElementById("activeProgressText").textContent = `${Math.floor(pct)}% done`;
    document.getElementById("activeProgressRing").style.strokeDashoffset = String(ACTIVE_RING_CIRC * (1 - pct / 100));
    const mt = document.getElementById("modalTimeLeft");
    if (mt) mt.textContent = formatHMS(rem);
  }
  function finishSession(status) {
    if (!activeSession) return;
    const ended = activeSession;
    clearInterval(lockInterval);
    const mins = status === "completed" ? ended.durationMinutes : Math.max(1, Math.round((Date.now() - ended.startTime) / 60000));
    sessionHistory.unshift({ date: new Date().toISOString(), title: ended.title, minutes: mins, mode: ended.mode === "strict" ? "Strict" : "Free", status });
    saveJSON(STORAGE_KEYS.history, sessionHistory);
    activeSession = null;
    localStorage.removeItem(STORAGE_KEYS.session);
    renderActiveLock(); renderHUD(); renderAnalytics();
    if (status === "completed") {
      const earnedBreaks = Math.max(0, Math.floor(mins / 60));
      const breakMins = earnedBreaks > 0 ? 10 : mins >= 25 ? 5 : 0;
      document.getElementById("completeSummary").textContent = `You finished "${ended.title}" (${formatDurationLabel(mins)}) and earned +${mins * 10 + 50} XP — ₹0 free!`;
      const rbCount = document.getElementById("rewardBreakCount");
      const rbMeta = document.getElementById("rewardBreakMeta");
      const rbBtn = document.getElementById("startBreakBtn");
      if (rbCount && rbMeta && rbBtn) {
        if (breakMins > 0) {
          rbCount.textContent = earnedBreaks > 1 ? `${earnedBreaks} × 10:00 Breaks` : `${breakMins}:00 Break`;
          rbMeta.textContent = earnedBreaks > 0
            ? `Pattern: 1 hr study + 10 min break (${earnedBreaks} reward${earnedBreaks > 1 ? "s" : ""} earned).`
            : "Quick 5-minute recharge break earned!";
          rbBtn.hidden = false;
          rbBtn.dataset.breakMins = String(breakMins);
        } else {
          rbCount.textContent = "Keep going!";
          rbMeta.textContent = "Study 1 hour to unlock a full 10-minute reward break.";
          rbBtn.hidden = true;
        }
      }
      document.getElementById("completeModal").hidden = false;
    } else if (status === "early_exit") {
      showToast("Session stopped early. Logged in history.");
    } else {
      showToast("Unlocked using Parent PIN.");
    }
  }

  // Exit & Complete Modals (Compulsory ₹100 early exit — no Parent PIN)
  function initModals() {
    const exitModal = document.getElementById("exitModal");
    const ack = document.getElementById("demoPayAck");
    const simBtn = document.getElementById("confirmDemoPayBtn");
    const close = () => { exitModal.hidden = true; };

    document.getElementById("attemptExitBtn")?.addEventListener("click", () => {
      if (!activeSession || activeSession.mode === "free") return;
      ack.checked = false; simBtn.disabled = true;
      exitModal.hidden = false;
    });
    document.getElementById("closeExitModal")?.addEventListener("click", close);
    document.getElementById("closeExitModalTop")?.addEventListener("click", close);
    ack?.addEventListener("change", () => { simBtn.disabled = !ack.checked; });
    simBtn?.addEventListener("click", () => { if (ack.checked) { close(); finishSession("early_exit"); } });
    document.getElementById("startBreakBtn")?.addEventListener("click", (e) => {
      const bm = Number(e.currentTarget.dataset.breakMins || 10);
      document.getElementById("completeModal").hidden = true;
      let left = bm * 60;
      const btn = document.getElementById("breatheBtn");
      showToast(`Reward Break started: ${bm}:00 — relax and recharge!`);
      const modal = document.getElementById("breatheModal");
      const timerEl = document.getElementById("breathTimer");
      const cueEl = document.getElementById("breathCue");
      if (modal && timerEl && cueEl) {
        modal.hidden = false;
        clearInterval(breatheInterval);
        cueEl.textContent = "Reward Break";
        timerEl.textContent = `${String(bm).padStart(2, "0")}:00`;
        breatheInterval = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            clearInterval(breatheInterval);
            timerEl.textContent = "✓";
            cueEl.textContent = "Break Over!";
            return;
          }
          const mm = String(Math.floor(left / 60)).padStart(2, "0");
          const ss = String(left % 60).padStart(2, "0");
          timerEl.textContent = `${mm}:${ss}`;
        }, 1000);
      } else if (btn) {
        btn.click();
      }
    });
    document.getElementById("closeCompleteModal")?.addEventListener("click", () => { document.getElementById("completeModal").hidden = true; });
    exitModal?.addEventListener("click", (e) => { if (e.target === exitModal) close(); });
  }

  // Study Tasks (+50 XP)
  function renderMissions() {
    const list = document.getElementById("missionList");
    const done = missions.filter((m) => m.done).length;
    document.getElementById("missionProgressPill").textContent = `${done} / ${missions.length} DONE`;
    document.getElementById("missionProgressFill").style.width = `${missions.length ? Math.round((done / missions.length) * 100) : 0}%`;
    list.innerHTML = missions.length
      ? missions.map((m, i) => `<li class="mission-item ${m.done ? "done" : ""}"><input type="checkbox" ${m.done ? "checked" : ""} data-mission-toggle="${i}" /><span class="mission-title">${escapeHTML(m.title)}</span><span class="subject-tag">${escapeHTML(m.subject)}</span><button type="button" class="mission-del" data-mission-del="${i}">×</button></li>`).join("")
      : `<li class="muted" style="text-align:center;padding:1rem">Add a study task to earn +50 XP!</li>`;
    list.querySelectorAll("[data-mission-toggle]").forEach((cb) => cb.addEventListener("change", () => {
      const i = Number(cb.dataset.missionToggle);
      const prev = missions[i].done;
      missions[i].done = cb.checked;
      bonusXP = Math.max(0, bonusXP + (!prev && cb.checked ? 50 : prev && !cb.checked ? -50 : 0));
      saveJSON(STORAGE_KEYS.bonusXP, bonusXP);
      saveJSON(STORAGE_KEYS.missions, missions);
      if (!prev && cb.checked) showToast("Task done! +50 XP earned!");
      renderMissions(); renderHUD();
    }));
    list.querySelectorAll("[data-mission-del]").forEach((b) => b.addEventListener("click", () => {
      missions.splice(Number(b.dataset.missionDel), 1);
      saveJSON(STORAGE_KEYS.missions, missions); renderMissions();
    }));
  }
  function initMissions() {
    renderMissions();
    document.getElementById("missionForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("missionInput");
      if (!inp.value.trim()) return;
      missions.unshift({ id: `m_${Date.now()}`, title: inp.value.trim(), subject: document.getElementById("missionSubject").value, done: false });
      saveJSON(STORAGE_KEYS.missions, missions); inp.value = ""; renderMissions();
    });
  }

  // Offline Audio
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = (Number(document.getElementById("soundVolume").value) / 100) * 0.45;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }
  function stopAudio() { activeAudioStoppers.forEach((f) => { try { f(); } catch {} }); activeAudioStoppers = []; }
  function noiseBuffer(type) {
    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 3, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "brown") { d[i] = (last + 0.02 * w) / 1.02; last = d[i]; d[i] *= 3.2; }
      else d[i] = w * 0.5;
    }
    return buf;
  }
  function playSound(kind) {
    stopAudio();
    document.querySelectorAll(".sound-card").forEach((c) => c.classList.toggle("active", c.dataset.sound === kind));
    const pill = document.getElementById("audioStatusPill");
    const viz = document.getElementById("audioVisualizer");
    if (kind === "off") { pill.textContent = "STOPPED"; viz.classList.remove("playing"); return; }
    ensureAudio();
    pill.textContent = "PLAYING"; viz.classList.add("playing");
    if (kind === "rain" || kind === "brown") {
      const s = audioCtx.createBufferSource(); s.buffer = noiseBuffer(kind === "brown" ? "brown" : "white"); s.loop = true;
      const f = audioCtx.createBiquadFilter(); f.type = kind === "rain" ? "bandpass" : "lowpass"; f.frequency.value = kind === "rain" ? 1100 : 380;
      s.connect(f); f.connect(masterGain); s.start();
      activeAudioStoppers.push(() => { s.stop(); s.disconnect(); f.disconnect(); });
    } else if (kind === "ocean") {
      const s = audioCtx.createBufferSource(); s.buffer = noiseBuffer("brown"); s.loop = true;
      const f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 340;
      const wg = audioCtx.createGain(); wg.gain.value = 0.65;
      const lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.14;
      const la = audioCtx.createGain(); la.gain.value = 0.45;
      lfo.connect(la); la.connect(wg.gain); s.connect(f); f.connect(wg); wg.connect(masterGain);
      s.start(); lfo.start();
      activeAudioStoppers.push(() => { s.stop(); lfo.stop(); s.disconnect(); lfo.disconnect(); wg.disconnect(); });
    } else {
      const o1 = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), g = audioCtx.createGain();
      o1.type = "sine"; o2.type = "triangle"; o1.frequency.value = 136.1; o2.frequency.value = 204.15; g.gain.value = 0.22;
      o1.connect(g); o2.connect(g); g.connect(masterGain); o1.start(); o2.start();
      activeAudioStoppers.push(() => { o1.stop(); o2.stop(); g.disconnect(); });
    }
  }
  function initAudio() {
    document.querySelectorAll(".sound-card").forEach((c) => c.addEventListener("click", () => playSound(c.dataset.sound)));
    const v = document.getElementById("soundVolume");
    v?.addEventListener("input", () => {
      document.getElementById("volumeLabel").textContent = `${v.value}%`;
      if (masterGain) masterGain.gain.value = (Number(v.value) / 100) * 0.45;
    });
  }

  // Site Guard
  function evaluateUrl(raw) {
    const inp = raw.trim(); if (!inp) return null;
    let p;
    try { p = new URL(/^https?:\/\//i.test(inp) ? inp : "https://" + inp); }
    catch { return { verdict: "invalid" }; }
    const host = p.hostname.toLowerCase().replace(/^(www|m|mobile|web|l)\./, "");
    const pq = (p.pathname + p.search).toLowerCase();
    const strictYT = document.getElementById("guardStrictYouTube")?.checked ?? true;
    for (const item of KNOWN_DISTRACTIONS) {
      if (host === item.match || host.endsWith("." + item.match)) return { verdict: "blocked", site: item.name, reason: `Blocked distraction (${item.match}).` };
    }
    if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") {
      if (pq.includes("/shorts")) return { verdict: "blocked", site: "YouTube Shorts", reason: "YouTube Shorts blocked during study time." };
      if (!strictYT) return { verdict: "allowed", site: "YouTube", url: p.href, reason: "All YouTube allowed right now." };
      const kw = STUDY_KEYWORDS.find((k) => pq.includes(k));
      return kw ? { verdict: "allowed", site: "YouTube Study Video", url: p.href, reason: `Allowed — study topic "${kw}" found.` } : { verdict: "blocked", site: "YouTube (Not Study)", reason: "Only study videos allowed when filter is ON." };
    }
    const allowed = [...new Set([...KNOWN_STUDY_DOMAINS, ...allowedSites.filter((s) => s.active).map((s) => s.domain.toLowerCase())])];
    for (const d of allowed) {
      if (host === d || host.endsWith("." + d)) return { verdict: "allowed", site: host, url: p.href, reason: `Safe study website (${d}).` };
    }
    return { verdict: "blocked", site: host, reason: "Not on your Study-Only list." };
  }
  function renderGuardResult(res) {
    const c = document.getElementById("guardResult");
    if (!res) return;
    if (res.verdict === "invalid") { c.innerHTML = `<div class="guard-empty"><h4>Enter a valid website link</h4></div>`; return; }
    if (res.verdict === "blocked") {
      guardStats.blocked += 1; saveJSON(STORAGE_KEYS.guardStats, guardStats);
      c.innerHTML = `<div class="guard-screen blocked"><div class="guard-icon-badge">✕</div><h4>Blocked by LockIn Guard</h4><p><strong>${escapeHTML(res.site)}</strong> is blocked during study time.</p><span class="guard-reason">${escapeHTML(res.reason)}</span><div class="guard-study-links"><a class="sample-chip" href="https://ncert.nic.in" target="_blank" rel="noopener">Open NCERT ↗</a><a class="sample-chip" href="https://www.pw.live" target="_blank" rel="noopener">Open PW ↗</a></div></div>`;
    } else {
      guardStats.allowed += 1; saveJSON(STORAGE_KEYS.guardStats, guardStats);
      c.innerHTML = `<div class="guard-screen allowed"><div class="guard-icon-badge">✓</div><h4>Allowed for Studying</h4><p><strong>${escapeHTML(res.site)}</strong> is open for learning.</p><span class="guard-reason">${escapeHTML(res.reason)}</span><div class="guard-study-links"><a class="btn btn-primary btn-sm" href="${escapeHTML(res.url)}" target="_blank" rel="noopener">Open Study Link ↗</a></div></div>`;
    }
    document.getElementById("guardBlockedCount").textContent = String(guardStats.blocked);
    document.getElementById("guardAllowedCount").textContent = String(guardStats.allowed);
  }
  function initGuard() {
    document.getElementById("guardBlockedCount").textContent = String(guardStats.blocked);
    document.getElementById("guardAllowedCount").textContent = String(guardStats.allowed);
    const inp = document.getElementById("guardUrlInput");
    document.getElementById("guardForm")?.addEventListener("submit", (e) => { e.preventDefault(); renderGuardResult(evaluateUrl(inp.value)); });
    document.querySelectorAll(".sample-chip").forEach((ch) => ch.addEventListener("click", () => { inp.value = ch.dataset.url; renderGuardResult(evaluateUrl(inp.value)); }));
  }

  // Analytics & Badges
  function renderAnalytics() {
    const completed = sessionHistory.filter((s) => s.status === "completed");
    const early = sessionHistory.filter((s) => s.status === "early_exit");
    const totalMins = sessionHistory.reduce((a, s) => a + (s.minutes || 0), 0);
    document.getElementById("statTotalTime").textContent = formatDurationLabel(totalMins);
    document.getElementById("statCompleted").textContent = String(completed.length);
    document.getElementById("statPenalty").textContent = String(early.length);
    renderHUD();

    const badges = [
      { icon: "🔒", name: "First Lock", desc: "Finish 1 session", ok: completed.length >= 1 },
      { icon: "⚡", name: "30-Min Focus", desc: "Study 30+ mins", ok: totalMins >= 30 },
      { icon: "🔥", name: "1-Hour Hero", desc: "Study 60+ mins", ok: totalMins >= 60 },
      { icon: "✅", name: "Task Finisher", desc: "Complete 1 task", ok: missions.some((m) => m.done) },
      { icon: "🛡️", name: "Guard Pro", desc: "Block 3+ sites", ok: guardStats.blocked >= 3 },
      { icon: "💎", name: "Strict Winner", desc: "Finish a Strict Lock", ok: completed.some((s) => s.mode === "Strict") },
    ];
    document.getElementById("badgesCountPill").textContent = `${badges.filter((b) => b.ok).length} / ${badges.length} UNLOCKED`;
    document.getElementById("badgesGrid").innerHTML = badges.map((b) => `<div class="badge-tile ${b.ok ? "unlocked" : ""}"><div class="badge-icon">${b.icon}</div><div><strong>${b.name}</strong><span>${b.desc}</span></div></div>`).join("");

    const days = [], now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(now.getDate() - i);
      const mins = sessionHistory.filter((s) => new Date(s.date).toDateString() === d.toDateString()).reduce((a, s) => a + (s.minutes || 0), 0);
      days.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), mins });
    }
    const data = sessionHistory.length ? days : days.map((d, i) => ({ label: d.label, mins: STARTER_WEEK_MINUTES[i] }));
    const maxV = Math.max(60, ...data.map((d) => d.mins));
    const W = 640, H = 190, bw = 46, gap = (W - 7 * bw) / 8;
    const bars = data.map((d, i) => {
      const bh = Math.max(4, (d.mins / maxV) * 125), x = gap + i * (bw + gap), y = 148 - bh;
      return `<g><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="8" fill="${d.mins > 0 ? "url(#barGrad)" : "var(--border)"}"></rect><text x="${x + bw / 2}" y="${y - 8}" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">${d.mins}m</text><text x="${x + bw / 2}" y="172" text-anchor="middle" fill="var(--text-soft)" font-size="12" font-weight="600">${d.label}</text></g>`;
    }).join("");
    document.getElementById("weeklyChart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:210px;display:block"><defs><linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#818cf8"/><stop offset="100%" stop-color="#22d3ee"/></linearGradient></defs><line x1="16" y1="148" x2="${W - 16}" y2="148" stroke="var(--border)"/>${bars}</svg>`;

    const tbody = document.getElementById("historyTableBody");
    if (!sessionHistory.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-soft);padding:1.4rem">No sessions yet — try a 1-minute test lock!</td></tr>`;
      return;
    }
    tbody.innerHTML = sessionHistory.slice(0, 20).map((item) => {
      const dt = new Date(item.date).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
      const b = item.status === "early_exit" ? `<span class="status-pill status-locked">Stopped Early</span>` : item.status === "parent_pin" ? `<span class="status-pill status-roadmap">Parent PIN</span>` : `<span class="status-pill status-live">Completed</span>`;
      return `<tr><td>${escapeHTML(dt)}</td><td><strong>${escapeHTML(item.title)}</strong></td><td>${escapeHTML(formatDurationLabel(item.minutes))}</td><td>${escapeHTML(item.mode)}</td><td>${b}</td></tr>`;
    }).join("");
  }

  function exportReport() {
    const xp = getTotalXP(), { current } = getRankInfo(xp);
    const done = sessionHistory.filter((s) => s.status === "completed").length;
    const mins = sessionHistory.reduce((a, s) => a + (s.minutes || 0), 0);
    const lines = [
      "=============================================",
      "  RESTART — STUDENT STUDY REPORT",
      "  100% Free Windows PC Focus App",
      "=============================================",
      `Student: ${currentUser?.name || "Student"}`,
      `Rank: Level ${current.level} — ${current.title} (${xp} XP)`,
      `Total Study Time: ${formatDurationLabel(mins)}`,
      `Completed Sessions: ${done}`,
      `Tasks Finished: ${missions.filter((m) => m.done).length} / ${missions.length}`,
      `Generated: ${new Date().toLocaleString()}`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "lockin-pro-report.txt"; a.click(); URL.revokeObjectURL(url);
    showToast("Report downloaded!");
  }

  function initAnalyticsActions() {
    document.getElementById("exportReportBtn")?.addEventListener("click", exportReport);
    document.getElementById("clearHistoryBtn")?.addEventListener("click", () => {
      if (!confirm("Reset saved study history and counters?")) return;
      sessionHistory = []; bonusXP = 0; guardStats = { blocked: 0, allowed: 0 };
      saveJSON(STORAGE_KEYS.history, sessionHistory); saveJSON(STORAGE_KEYS.bonusXP, bonusXP); saveJSON(STORAGE_KEYS.guardStats, guardStats);
      document.getElementById("guardBlockedCount").textContent = "0"; document.getElementById("guardAllowedCount").textContent = "0";
      renderAnalytics(); showToast("History reset.");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initMobileMenu();
    initAuthGate();
    initPWA();
    initShare();
    initHeroPreview();
    initHeroWindowTabs();
    initEveningFlow();
    initScrollReveal();
    initQuotes();
    initTabs();
    initSetupControls();
    initMissions();
    initAudio();
    initGuard();
    initExamModal();
    initBreatheModal();
    initModals();
    initAnalyticsActions();
    renderActiveLock();
    renderAnalytics();
    setInterval(renderExamCountdown, 60000);
  });
})();
