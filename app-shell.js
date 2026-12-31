/* ==========================================================================
   ReStart Engine — Living Botanical Tree, Personal AI Coach, Music Studio,
   ₹50 Early-Exit Accountability, Break Passes (1/hr) & 3-Step OTP Auth
   Battery-light GPU transforms • Zero lag • Works Offline
   ========================================================================== */

(function () {
  "use strict";

  const STORE_KEY = "restart_app_store_v3";
  const IS_ANDROID = /android/i.test(navigator.userAgent);

  // 6 Natural Tree Growth Stages (streak / completed hours drive growth; early exit resets to Small Plant!)
  const TREE_STAGES = [
    { id: 1, name: "Living Seed", minHours: 0 },
    { id: 2, name: "Small Plant", minHours: 1 },
    { id: 3, name: "Young Sprout", minHours: 2 },
    { id: 4, name: "Strong Sapling", minHours: 5 },
    { id: 5, name: "Thriving Tree", minHours: 10 },
    { id: 6, name: "Ancient Canopy", minHours: 20 },
  ];

  const STUDY_KEYWORDS = [
    "physics", "chemistry", "maths", "math", "biology", "ncert", "cbse",
    "jee", "neet", "lecture", "tutorial", "chapter", "notes", "exam",
    "calculus", "algebra", "history", "economics", "python", "coding", "study", "revision",
  ];

  const ALLOWED_DOMAINS = [
    "ncert.nic.in", "khanacademy.org", "pw.live", "wikipedia.org", "geeksforgeeks.org",
    "coursera.org", "edx.org", "mit.edu", "cbseacademic.nic.in", "stackoverflow.com", "github.com",
  ];

  const DEFAULT_BLOCKED_ANDROID = [
    { label: "Instagram & Reels", active: true },
    { label: "WhatsApp", active: true },
    { label: "Snapchat", active: true },
    { label: "YouTube Shorts", active: true },
    { label: "Discord", active: true },
    { label: "BGMI / Free Fire", active: true },
  ];

  const DEFAULT_BLOCKED_WINDOWS = [
    { label: "Instagram Web & Reels", active: true },
    { label: "WhatsApp Desktop/Web", active: true },
    { label: "Discord & Telegram", active: true },
    { label: "YouTube Shorts", active: true },
    { label: "Steam / Epic / Valorant", active: true },
    { label: "Poki / CrazyGames", active: true },
  ];

  function defaultBucket() {
    return {
      tasks: [
        { title: "Revise today's core chapter notes", subject: "Core", done: false },
        { title: "Complete 15 focused practice problems", subject: "Maths", done: false },
      ],
      blocked: (IS_ANDROID ? DEFAULT_BLOCKED_ANDROID : DEFAULT_BLOCKED_WINDOWS).map((x) => ({ ...x })),
      history: [],
      bonusXP: 0,
      streak: 0,
      treePowerHours: 0, // Drops to 1 (Small Plant) whenever streak breaks / early exit!
      breaksUsed: 0,
      lastStudyDate: null,
      lastVisitMs: Date.now(),
      guardChecks: 0,
      session: null,
    };
  }

  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (s && typeof s === "object") return { currentKey: s.currentKey || null, accounts: s.accounts || {} };
    } catch {}
    return { currentKey: null, accounts: {} };
  }

  let store = loadStore();
  let selectedHrs = 1;
  let selectedExtraMins = 0;
  let tickTimer = null;
  let toastTimer = null;

  let pendingSignupOtp = null;
  let signupPhoneVerified = false;
  let pendingForgotOtp = null;
  let forgotAccountKey = null;

  // Web Audio Studio state
  let audioCtx = null;
  let masterGain = null;
  let audioStops = [];
  let customAudioUrl = null;

  const $ = (id) => document.getElementById(id);
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch {} };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const genCode = () => String(Math.floor(100000 + Math.random() * 900000));
  const toast = (msg) => {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2700);
  };
  const hms = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((v) => String(v).padStart(2, "0")).join(":");
  };

  const userObj = () => (store.currentKey ? store.accounts[store.currentKey] || null : null);
  function bucket() {
    const u = userObj();
    if (!u) return defaultBucket();
    if (!u.data) u.data = defaultBucket();
    return u.data;
  }

  // Beautiful layered botanical SVG renderer for all 6 living growth stages
  function renderTreeSVG(stageNum, witherNow) {
    const soil = `
      <ellipse cx="120" cy="196" rx="74" ry="13" fill="#231c15"/>
      <ellipse cx="120" cy="193" rx="64" ry="9" fill="#32271c"/>
      <ellipse cx="120" cy="190" rx="46" ry="5" fill="#10b981" opacity="0.16"/>
    `;
    let art = "";
    if (stageNum === 1) {
      // Living Seed in warm glowing earth
      art = `
        <ellipse cx="120" cy="184" rx="13" ry="16" fill="#c28e4c"/>
        <path d="M120 168 Q128 178 120 198" stroke="#855b26" stroke-width="2" fill="none"/>
        <circle cx="120" cy="176" r="22" fill="#34d399" opacity="0.14"/>
      `;
    } else if (stageNum === 2) {
      // Small Plant (also what tree resets to when streak breaks!)
      art = `
        <g class="tree-sway">
          <path d="M120 192 Q119 168 120 148" stroke="#2d8a64" stroke-width="4.5" stroke-linecap="round" fill="none"/>
          <path d="M120 158 C100 158 92 140 94 128 C108 128 120 140 120 158 Z" fill="#10b981"/>
          <path d="M120 153 C140 152 148 134 146 122 C132 123 120 136 120 153 Z" fill="#34d399"/>
        </g>
      `;
    } else if (stageNum === 3) {
      // Young Sprout with 4 branching leaves
      art = `
        <g class="tree-sway">
          <path d="M120 192 Q117 154 120 116" stroke="#6b4f32" stroke-width="6" stroke-linecap="round" fill="none"/>
          <path d="M119 156 C94 156 84 136 86 122 C104 122 119 138 119 156 Z" fill="#059669"/>
          <path d="M121 150 C145 149 156 130 154 116 C136 116 121 132 121 150 Z" fill="#10b981"/>
          <path d="M119 124 C100 116 94 96 98 84 C112 88 122 106 119 124 Z" fill="#10b981"/>
          <path d="M121 122 C140 114 146 95 142 82 C128 87 118 104 121 122 Z" fill="#34d399"/>
        </g>
      `;
    } else if (stageNum === 4) {
      // Strong Sapling
      art = `
        <g class="tree-sway">
          <path d="M120 193 L116 126 Q116 112 120 96 Q124 112 124 126 L128 193 Z" fill="#6b4b2e"/>
          <path d="M120 132 Q98 118 86 106" stroke="#6b4b2e" stroke-width="5" stroke-linecap="round" fill="none"/>
          <path d="M122 128 Q144 114 156 104" stroke="#6b4b2e" stroke-width="5" stroke-linecap="round" fill="none"/>
          <circle cx="88" cy="100" r="24" fill="#059669"/>
          <circle cx="152" cy="98" r="25" fill="#059669"/>
          <circle cx="120" cy="84" r="34" fill="#10b981"/>
          <circle cx="108" cy="74" r="22" fill="#34d399" opacity="0.72"/>
        </g>
      `;
    } else if (stageNum === 5) {
      // Thriving Tree
      art = `
        <g class="tree-sway">
          <path d="M110 194 Q115 152 114 116 L126 116 Q125 152 132 194 Z" fill="#5c3f26"/>
          <path d="M116 130 Q90 118 76 102" stroke="#5c3f26" stroke-width="6" stroke-linecap="round" fill="none"/>
          <path d="M124 126 Q150 114 166 98" stroke="#5c3f26" stroke-width="6" stroke-linecap="round" fill="none"/>
          <circle cx="82" cy="96" r="30" fill="#047857"/>
          <circle cx="158" cy="96" r="31" fill="#047857"/>
          <circle cx="120" cy="76" r="44" fill="#059669"/>
          <circle cx="102" cy="72" r="28" fill="#10b981"/>
          <circle cx="138" cy="70" r="26" fill="#10b981"/>
          <circle cx="120" cy="56" r="22" fill="#34d399" opacity="0.8"/>
        </g>
      `;
    } else {
      // Ancient Canopy with subtle golden blossoms
      art = `
        <g class="tree-sway">
          <circle cx="120" cy="84" r="68" fill="#10b981" opacity="0.1"/>
          <path d="M104 195 Q113 152 112 110 L128 110 Q127 152 138 195 Z" fill="#4f3520"/>
          <path d="M114 128 Q84 114 68 96" stroke="#4f3520" stroke-width="7" stroke-linecap="round" fill="none"/>
          <path d="M126 124 Q156 110 172 94" stroke="#4f3520" stroke-width="7" stroke-linecap="round" fill="none"/>
          <circle cx="72" cy="94" r="34" fill="#047857"/>
          <circle cx="168" cy="92" r="34" fill="#047857"/>
          <circle cx="120" cy="68" r="48" fill="#059669"/>
          <circle cx="94" cy="72" r="30" fill="#10b981"/>
          <circle cx="146" cy="70" r="30" fill="#10b981"/>
          <circle cx="120" cy="48" r="24" fill="#34d399" opacity="0.85"/>
          <circle cx="88" cy="62" r="4" fill="#facc15"/>
          <circle cx="148" cy="58" r="4.5" fill="#facc15"/>
          <circle cx="122" cy="38" r="3.5" fill="#fde047"/>
          <circle cx="104" cy="88" r="3.5" fill="#fde047"/>
        </g>
      `;
    }
    const svg = $("treeSvg");
    svg.innerHTML = soil + art;
    if (witherNow) {
      svg.classList.remove("tree-wither");
      void svg.offsetWidth;
      svg.classList.add("tree-wither");
    }
  }

  function currentTreeStage() {
    const b = bucket();
    const hrs = Number(b.treePowerHours || 0);
    let stage = TREE_STAGES[0];
    for (const s of TREE_STAGES) {
      if (hrs >= s.minHours) stage = s;
    }
    return stage;
  }

  function calcXP() {
    const b = bucket();
    return b.history.reduce((sum, h) => sum + h.mins * 10 + (h.status === "completed" ? 60 : 0), 0) + (b.bonusXP || 0);
  }

  // Personal AI Study Coach Engine (adapts to user profile + absence + streak!)
  function buildAiInsights(kind) {
    const u = userObj() || { name: "Student", stage: "Senior Secondary", goal: "Top My Exams", dailyTarget: 4 };
    const b = bucket();
    const stage = currentTreeStage();
    const totalMins = b.history.reduce((s, h) => s + h.mins, 0);
    const target = Number(u.dailyTarget || 4);

    if (kind === "plan") {
      const blocks = Math.max(1, Math.min(4, target));
      return `<strong>AI Plan for ${esc(u.name)} (${esc(u.stage)}):</strong> Aim for <strong>${blocks} × 1-hour blocks</strong> today toward "<em>${esc(u.goal)}</em>". You earn ${blocks} break pass${blocks > 1 ? "es" : ""} automatically — pair block 1 with <strong>Lo-Fi Chords</strong> or <strong>Alpha 40Hz</strong>.`;
    }
    if (kind === "distracted") {
      return `<strong>Reset Protocol:</strong> Put your phone face down in another room. You already logged <strong>${totalMins} min</strong> toward "${esc(u.goal)}". Protecting your <strong>${stage.name}</strong> right now is worth more than 10 minutes of scrolling — and saves you ₹50.`;
    }
    if (kind === "tree") {
      const next = TREE_STAGES.find((s) => s.minHours > (b.treePowerHours || 0));
      return next
        ? `Your tree is currently <strong>Stage ${stage.id}: ${stage.name}</strong> (${b.treePowerHours || 0}h grown). Complete <strong>${(next.minHours - (b.treePowerHours || 0)).toFixed(1)} more hour(s)</strong> to evolve into <strong>${next.name}</strong>. Breaking a lock resets it to Small Plant.`
        : `Your tree reached the pinnacle — <strong>Ancient Canopy</strong>! Keep your streak alive every single day.`;
    }
    if (kind === "comeback") {
      triggerComebackBanner(u.name, 3);
      return `Sent a live animated comeback alert at the top of your screen! Enable <strong>Alerts</strong> in the header for real system reminders too.`;
    }
    return `Based on your profile (<strong>${esc(u.goal)}</strong>, ${target}h/day target), I recommend starting a <strong>${target >= 3 ? "3-hour" : "1-hour"}</strong> block right now with <strong>Alpha 40Hz</strong> audio. Finish on time to pay ₹0 and grow your tree.`;
  }

  function triggerComebackBanner(name, daysAbsent) {
    $("comebackTitle").textContent = `${name}, your tree missed you (${daysAbsent} days away)`;
    $("comebackText").textContent = "Start one focused hour today to keep your momentum alive before your target gets further away.";
    $("comebackBanner").classList.remove("hidden");
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("ReStart — Your Focus Tree Misses You", {
          body: `${name}, come back for 1 focused hour today to revive your streak!`,
          icon: "icons/icon-192.png",
        });
      } catch {}
    }
  }

  // Auth helpers
  function showErr(msg) {
    const el = $("authError");
    if (!msg) { el.classList.add("hidden"); return; }
    el.textContent = msg;
    el.classList.remove("hidden");
  }
  function showCodeBox(code, phone) {
    const el = $("otpBanner");
    if (!code) { el.classList.add("hidden"); return; }
    const liveSms = Boolean(window.RESTART_FIREBASE_CONFIG?.apiKey);
    el.innerHTML = liveSms
      ? `SMS verification code sent to +91 ${esc(phone)}.`
      : `Verification code for +91 ${esc(phone)}: <strong>${esc(code)}</strong>`;
    el.classList.remove("hidden");
  }

  async function hashPassword(pw, saltHex) {
    const enc = new TextEncoder();
    const salt = saltHex
      ? new Uint8Array(saltHex.match(/.{2}/g).map((b) => parseInt(b, 16)))
      : crypto.getRandomValues(new Uint8Array(16));
    const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (crypto.subtle) {
      const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 60000, hash: "SHA-256" }, key, 256);
      return { salt: toHex(salt), hash: toHex(bits) };
    }
    let h = 2166136261;
    const s = toHex(salt) + ":" + pw;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return { salt: toHex(salt), hash: (h >>> 0).toString(16) };
  }

  function findAccountKey(identifier) {
    const id = identifier.trim().toLowerCase();
    const digits = id.replace(/\D/g, "");
    if (store.accounts[id]) return id;
    return Object.keys(store.accounts).find((k) => {
      const a = store.accounts[k];
      return a.username === id || (digits.length === 10 && a.phone === digits);
    }) || null;
  }

  function setSignupStep(step) {
    [1, 2, 3].forEach((n) => {
      $(`suStep${n}`).classList.toggle("hidden", n !== step);
      $(`dot${n}`).classList.toggle("active", n <= step);
    });
    showErr("");
  }

  function showAuth(mode) {
    $("authScreen").classList.remove("hidden");
    $("appShell").classList.add("hidden");
    showErr(""); showCodeBox(null);
    $("tabSignIn").classList.toggle("active", mode === "in" || mode === "forgot");
    $("tabSignUp").classList.toggle("active", mode === "up");
    $("signInForm").classList.toggle("hidden", mode !== "in");
    $("forgotForm").classList.toggle("hidden", mode !== "forgot");
    $("signUpForm").classList.toggle("hidden", mode !== "up");
    if (mode === "up") setSignupStep(1);
  }

  function showApp() {
    $("authScreen").classList.add("hidden");
    $("appShell").classList.remove("hidden");
    const u = userObj();
    const b = bucket();
    // Auto-detect absence (2+ days away) & fire animated AI comeback banner
    const daysAway = Math.floor((Date.now() - (b.lastVisitMs || Date.now())) / 86400000);
    if (daysAway >= 2 && u) triggerComebackBanner(u.name, daysAway);
    b.lastVisitMs = Date.now();
    save();
    renderAll();
  }

  function initAuth() {
    $("authPlatformSub").textContent = IS_ANDROID ? "ReStart for Android" : "ReStart for Windows";
    $("tabSignIn").addEventListener("click", () => showAuth("in"));
    $("tabSignUp").addEventListener("click", () => showAuth("up"));
    $("openForgotBtn").addEventListener("click", () => showAuth("forgot"));
    $("backToSignInBtn").addEventListener("click", () => showAuth("in"));

    $("nextToStep2Btn").addEventListener("click", () => {
      const name = $("suName").value.trim();
      const email = $("suEmail").value.trim().toLowerCase();
      if (name.length < 2) return showErr("Enter your full name.");
      if (!email.includes("@") || !email.includes(".")) return showErr("Enter a valid email ID.");
      if (store.accounts[email]) return showErr("Email already registered. Sign In instead.");
      setSignupStep(2);
    });

    $("sendSignupOtpBtn").addEventListener("click", () => {
      const phone = $("suPhone").value.replace(/\D/g, "");
      if (phone.length !== 10) return showErr("Enter a valid 10-digit mobile number.");
      if (Object.values(store.accounts).some((a) => a.phone === phone)) return showErr("Phone already registered.");
      pendingSignupOtp = genCode();
      signupPhoneVerified = false;
      showErr(""); showCodeBox(pendingSignupOtp, phone);
    });

    $("backToStep1Btn").addEventListener("click", () => { showCodeBox(null); setSignupStep(1); });
    $("verifyOtpNextBtn").addEventListener("click", () => {
      if (!pendingSignupOtp) return showErr("Tap Send Code first.");
      if ($("suOtp").value.trim() !== pendingSignupOtp) return showErr("Incorrect code.");
      signupPhoneVerified = true; showCodeBox(null); setSignupStep(3);
      toast("Phone verified");
    });
    $("backToStep2Btn").addEventListener("click", () => setSignupStep(2));

    $("signUpForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!signupPhoneVerified) { setSignupStep(2); return showErr("Verify your phone first."); }
      const pw = $("suPass").value, pw2 = $("suPass2").value;
      const username = $("suUser").value.trim().toLowerCase().replace(/\s+/g, "");
      if (pw.length < 6 || pw !== pw2) return showErr("Password must be 6+ chars and match.");
      if (username.length < 3) return showErr("Username must be at least 3 chars.");
      if (Object.values(store.accounts).some((a) => a.username === username)) return showErr("Username already taken.");

      const name = $("suName").value.trim();
      const email = $("suEmail").value.trim().toLowerCase();
      const phone = $("suPhone").value.replace(/\D/g, "");
      const { salt, hash } = await hashPassword(pw);
      store.accounts[email] = {
        name, username, email, phone,
        dob: $("suDob").value,
        stage: $("suStage").value,
        goal: $("suGoal").value,
        dailyTarget: Number($("suDailyTarget").value || 4),
        salt, hash, data: defaultBucket(),
      };
      store.currentKey = email;
      pendingSignupOtp = null; signupPhoneVerified = false;
      save(); showApp();
      toast(`Welcome, ${name}`);
    });

    $("signInForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const key = findAccountKey($("siId").value);
      if (!key) return showErr("Account not found.");
      const acct = store.accounts[key];
      const { hash } = await hashPassword($("siPass").value, acct.salt);
      if (hash !== acct.hash) return showErr("Incorrect password.");
      store.currentKey = key;
      save(); showApp();
      toast(`Welcome back, ${acct.name}`);
    });

    $("sendForgotOtpBtn").addEventListener("click", () => {
      const phone = $("fgPhone").value.replace(/\D/g, "");
      if (phone.length !== 10) return showErr("Enter registered 10-digit phone.");
      const key = Object.keys(store.accounts).find((k) => store.accounts[k].phone === phone);
      if (!key) return showErr("No account found with that phone.");
      forgotAccountKey = key;
      pendingForgotOtp = genCode();
      showErr(""); showCodeBox(pendingForgotOtp, phone);
    });

    $("forgotForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!pendingForgotOtp || !forgotAccountKey) return showErr("Tap Send Code first.");
      if ($("fgOtp").value.trim() !== pendingForgotOtp) return showErr("Incorrect code.");
      const npw = $("fgNewPass").value;
      if (npw.length < 6 || npw !== $("fgNewPass2").value) return showErr("New password must be 6+ chars & match.");
      const { salt, hash } = await hashPassword(npw);
      store.accounts[forgotAccountKey].salt = salt;
      store.accounts[forgotAccountKey].hash = hash;
      store.currentKey = forgotAccountKey;
      pendingForgotOtp = null; forgotAccountKey = null; showCodeBox(null);
      save(); showApp();
      toast("Password reset complete");
    });

    $("signOutBtn").addEventListener("click", () => {
      clearInterval(tickTimer); stopAudio();
      store.currentKey = null; save(); showAuth("in");
    });
  }

  function initNav() {
    document.querySelectorAll(".bnav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = btn.dataset.view;
        document.querySelectorAll(".bnav-btn").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".view").forEach((p) => p.classList.toggle("active", p.id === `view-${v}`));
        if (v === "profile") renderStats();
      });
    });
    $("dismissComebackBtn").addEventListener("click", () => $("comebackBanner").classList.add("hidden"));
    $("notifBtn").addEventListener("click", async () => {
      if (!("Notification" in window)) return toast("Notifications not supported on this browser.");
      const perm = await Notification.requestPermission();
      toast(perm === "granted" ? "Comeback study alerts enabled!" : "Alerts blocked in browser settings.");
    });
  }

  function selectedTotalMins() {
    return Math.max(60, selectedHrs * 60 + selectedExtraMins);
  }

  function renderHUD() {
    const u = userObj(); if (!u) return;
    const b = bucket();
    $("hdrUserSub").textContent = `${u.name} · ${IS_ANDROID ? "Android" : "Windows"} · ${u.stage}`;
    $("hdrStreak").textContent = `${b.streak || 0}d Streak`;
    $("hdrXP").textContent = `${calcXP()} XP`;
    $("aiGreetingTitle").textContent = `Ready, ${u.name.split(" ")[0]}?`;
    $("aiGreetingSub").textContent = `Goal: ${u.goal} · Recommended: ${Math.min(3, Math.max(1, u.dailyTarget || 2))} hr block today.`;
    $("coachHeadline").textContent = `Hi ${u.name.split(" ")[0]} — I'm guiding your plan`;
    $("coachSummary").textContent = `Profile calibrated for ${u.stage} (${u.dailyTarget || 4}h/day target) · Primary goal: ${u.goal}.`;
  }

  function renderTimerView(witherNow) {
    const b = bucket();
    const sess = b.session;
    const stage = currentTreeStage();
    $("treeStagePill").textContent = `Stage ${stage.id} · ${stage.name}`;
    renderTreeSVG(stage.id, witherNow);

    if (!sess) {
      clearInterval(tickTimer);
      $("setupPanel").classList.remove("hidden");
      $("activePanel").classList.add("hidden");
      $("exitEarlyBtn").classList.add("hidden");
      const totalM = selectedTotalMins();
      const breaks = Math.floor(totalM / 60);
      $("liveClock").textContent = hms(totalM * 60000);
      $("timerSub").textContent = `Finish on time to grow your tree & pay ₹0`;
      $("sessProgressFill").style.width = "0%";
      $("breakPassLabel").textContent = `${breaks} Break Pass${breaks > 1 ? "es" : ""} Included`;
      $("breakPassSub").textContent = "1 chance per hour of study";
      $("useBreakBtn").disabled = true;
      return;
    }

    $("setupPanel").classList.add("hidden");
    $("activePanel").classList.remove("hidden");
    $("exitEarlyBtn").classList.remove("hidden");
    $("activeTitle").textContent = sess.title;
    $("activeEndInfo").textContent = `Ends at ${new Date(sess.end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    $("activeBlockedPreview").innerHTML = b.blocked
      .filter((x) => x.active)
      .map((x) => `<span class="toggle-chip blocked">✕ ${esc(x.label)}</span>`)
      .join("");

    clearInterval(tickTimer);
    const tick = () => {
      const now = Date.now();
      const rem = sess.end - now;
      if (rem <= 0) return finishSession("completed");
      const pct = Math.min(100, Math.max(0, (1 - rem / Math.max(1000, sess.end - sess.start)) * 100));
      $("liveClock").textContent = hms(rem);
      $("sessProgressFill").style.width = `${pct}%`;
      $("timerSub").textContent = `${Math.floor(pct)}% grown · protect your ${stage.name}`;
      const bp = sess.breaksLeft || 0;
      $("breakPassLabel").textContent = `${bp} Break Pass${bp === 1 ? "" : "es"} Left`;
      $("breakPassSub").textContent = bp > 0 ? "Tap to claim 1 free pause" : "All passes used this session";
      $("useBreakBtn").disabled = bp <= 0;
    };
    tick();
    tickTimer = setInterval(tick, 500);
  }

  function finishSession(status) {
    const b = bucket();
    const sess = b.session;
    if (!sess) return;
    clearInterval(tickTimer);

    const mins = status === "completed" ? sess.mins : Math.max(1, Math.round((Date.now() - sess.start) / 60000));
    b.history.unshift({ title: sess.title, mins, status, at: Date.now() });
    b.session = null;

    let withered = false;
    if (status === "completed") {
      b.treePowerHours = Number(((b.treePowerHours || 0) + mins / 60).toFixed(2));
      const today = new Date().toDateString();
      if (b.lastStudyDate !== today) {
        b.streak = (b.streak || 0) + 1;
        b.lastStudyDate = today;
      }
      toast(`Tree evolved! +${mins * 10 + 60} XP earned`);
    } else {
      // Streak breaks -> majestic tree resets back to a small plant!
      b.streak = 0;
      b.treePowerHours = 1; // Small Plant stage
      withered = true;
      toast("Streak broken — your tree returned to a small plant");
    }

    save();
    renderAll(withered);
  }

  function initPaymentUI() {
    const cfg = window.RESTART_PAYMENT_CONFIG || { amountINR: 50, payeeLabel: "ReStart App — Early Exit Fee" };
    $("payPayeeLabel").textContent = cfg.payeeLabel;
    const btn = $("openPayGatewayBtn");
    const note = $("payRouteNote");
    if (cfg.gatewayCheckoutUrl) {
      btn.href = cfg.gatewayCheckoutUrl; btn.classList.remove("hidden");
      note.textContent = "Routes to ReStart's verified merchant checkout.";
    } else if (cfg.upiId) {
      btn.href = `upi://pay?pa=${encodeURIComponent(cfg.upiId)}&pn=${encodeURIComponent("ReStart App")}&am=${cfg.amountINR}&cu=INR&tn=${encodeURIComponent("ReStart Early Exit")}`;
      btn.textContent = `Pay ₹${cfg.amountINR} via UPI`;
      btn.classList.remove("hidden");
      note.textContent = "Opens your UPI app for the ₹50 early-exit fee.";
    } else {
      btn.classList.add("hidden");
      note.textContent = "Connect your merchant UPI ID or Razorpay link in payment-config.js before live launch.";
    }
  }

  function initTimerControls() {
    document.querySelectorAll(".dur-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedHrs = Number(btn.dataset.hrs);
        selectedExtraMins = 0;
        $("custHrs").value = selectedHrs;
        $("custMins").value = 0;
        document.querySelectorAll(".dur-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderTimerView(false);
      });
    });

    const syncManual = () => {
      selectedHrs = Math.max(1, Math.min(12, Number($("custHrs").value || 1)));
      selectedExtraMins = Math.max(0, Math.min(59, Number($("custMins").value || 0)));
      document.querySelectorAll(".dur-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.hrs) === selectedHrs && selectedExtraMins === 0));
      renderTimerView(false);
    };
    $("custHrs").addEventListener("input", syncManual);
    $("custMins").addEventListener("input", syncManual);

    $("startSessionBtn").addEventListener("click", () => {
      const totalM = selectedTotalMins();
      const breaks = Math.floor(totalM / 60);
      const now = Date.now();
      bucket().session = {
        title: $("sessionName").value.trim() || "Deep Study Session",
        mins: totalM,
        breaksLeft: breaks,
        start: now,
        end: now + totalM * 60000,
      };
      save();
      renderTimerView(false);
      toast(`Focus started · ${breaks} break pass${breaks > 1 ? "es" : ""} loaded`);
    });

    $("useBreakBtn").addEventListener("click", () => {
      const b = bucket();
      const sess = b.session;
      if (!sess || (sess.breaksLeft || 0) <= 0) return;
      sess.breaksLeft -= 1;
      b.breaksUsed = (b.breaksUsed || 0) + 1;
      save();
      renderTimerView(false);
      toast("Break pass used — take a calm moment, then return!");
    });

    $("exitEarlyBtn").addEventListener("click", () => {
      initPaymentUI();
      $("exitAck").checked = false;
      $("confirmExitBtn").disabled = true;
      $("exitModal").classList.remove("hidden");
    });
    $("exitAck").addEventListener("change", (e) => { $("confirmExitBtn").disabled = !e.target.checked; });
    $("confirmExitBtn").addEventListener("click", () => { $("exitModal").classList.add("hidden"); finishSession("early_exit"); });
    $("cancelExitBtn").addEventListener("click", () => $("exitModal").classList.add("hidden"));
  }

  function initAiCoach() {
    const push = (html) => {
      const el = document.createElement("div");
      el.className = "ai-msg";
      el.innerHTML = html;
      $("aiFeed").prepend(el);
    };
    document.querySelectorAll(".ai-chip").forEach((btn) => {
      btn.addEventListener("click", () => push(buildAiInsights(btn.dataset.ai)));
    });
    $("aiChatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = $("aiChatInp").value.trim().toLowerCase();
      if (!q) return;
      $("aiChatInp").value = "";
      if (q.includes("plan") || q.includes("schedule")) push(buildAiInsights("plan"));
      else if (q.includes("distract") || q.includes("reel") || q.includes("game") || q.includes("bored")) push(buildAiInsights("distracted"));
      else if (q.includes("tree") || q.includes("streak") || q.includes("plant")) push(buildAiInsights("tree"));
      else if (q.includes("alert") || q.includes("comeback") || q.includes("notif")) push(buildAiInsights("comeback"));
      else push(buildAiInsights("default"));
    });
  }

  function renderTasks() {
    const b = bucket();
    const done = b.tasks.filter((t) => t.done).length;
    $("taskCountChip").textContent = `${done} / ${b.tasks.length}`;
    $("taskBar").style.width = `${b.tasks.length ? Math.round((done / b.tasks.length) * 100) : 0}%`;
    $("taskList").innerHTML = b.tasks.length
      ? b.tasks.map((t, i) => `<li class="task-item ${t.done ? "done" : ""}"><input type="checkbox" ${t.done ? "checked" : ""} data-ti="${i}" /><span class="t-txt">${esc(t.title)}</span><span class="t-subj">${esc(t.subject || "Core")}</span><button class="task-del" type="button" data-td="${i}">×</button></li>`).join("")
      : `<li style="color:var(--soft);text-align:center;padding:12px">Add your first study task.</li>`;
    $("taskList").querySelectorAll("[data-ti]").forEach((cb) => cb.addEventListener("change", () => {
      const i = Number(cb.dataset.ti);
      const prev = b.tasks[i].done;
      b.tasks[i].done = cb.checked;
      b.bonusXP = Math.max(0, (b.bonusXP || 0) + (!prev && cb.checked ? 50 : prev && !cb.checked ? -50 : 0));
      save();
      if (!prev && cb.checked) toast("+50 XP · Task complete");
      renderTasks(); renderHUD();
    }));
    $("taskList").querySelectorAll("[data-td]").forEach((btn) => btn.addEventListener("click", () => {
      b.tasks.splice(Number(btn.dataset.td), 1); save(); renderTasks();
    }));
  }
  function initTasks() {
    $("taskForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("taskInput");
      if (!inp.value.trim()) return;
      bucket().tasks.unshift({ title: inp.value.trim(), subject: $("taskSubject").value, done: false });
      inp.value = ""; save(); renderTasks();
    });
  }

  // Music & Focus Studio (Lo-Fi Chords, Alpha 40Hz, Rain, Brown Noise, Ocean + Local MP3!)
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = (Number($("volRange").value) / 100) * 0.42;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }
  function stopAudio() {
    audioStops.forEach((f) => { try { f(); } catch {} });
    audioStops = [];
    const customEl = $("customAudio");
    if (customEl) { customEl.pause(); }
  }
  function noiseBuf(type) {
    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "brown") { d[i] = (last + 0.02 * w) / 1.02; last = d[i]; d[i] *= 3; }
      else d[i] = w * 0.5;
    }
    return buf;
  }
  function playMusic(kind) {
    stopAudio();
    document.querySelectorAll(".snd-btn").forEach((b) => b.classList.toggle("active", b.dataset.snd === kind));
    const eq = $("eqBars"), badge = $("audioBadge");
    if (kind === "off") { eq.classList.remove("on"); badge.textContent = "IDLE"; return; }
    ensureAudio();
    eq.classList.add("on"); badge.textContent = "PLAYING";

    if (kind === "lofi") {
      // Gentle warm rotating study chord progression (offline Web Audio!)
      const chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 196, 246.94]];
      let ci = 0;
      const playChord = () => {
        const now = audioCtx.currentTime;
        chords[ci % chords.length].forEach((freq) => {
          const osc = audioCtx.createOscillator();
          const filt = audioCtx.createBiquadFilter();
          const g = audioCtx.createGain();
          osc.type = "triangle"; osc.frequency.value = freq;
          filt.type = "lowpass"; filt.frequency.value = 620;
          g.gain.setValueAtTime(0.001, now);
          g.gain.exponentialRampToValueAtTime(0.09, now + 0.45);
          g.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
          osc.connect(filt); filt.connect(g); g.connect(masterGain);
          osc.start(now); osc.stop(now + 3.5);
        });
        ci += 1;
      };
      playChord();
      const iv = setInterval(playChord, 3400);
      audioStops.push(() => clearInterval(iv));
    } else if (kind === "alpha") {
      const oL = audioCtx.createOscillator(), oR = audioCtx.createOscillator(), g = audioCtx.createGain();
      oL.frequency.value = 200; oR.frequency.value = 240; g.gain.value = 0.14;
      oL.connect(g); oR.connect(g); g.connect(masterGain);
      oL.start(); oR.start();
      audioStops.push(() => { oL.stop(); oR.stop(); g.disconnect(); });
    } else {
      const s = audioCtx.createBufferSource();
      s.buffer = noiseBuf(kind === "rain" ? "white" : "brown");
      s.loop = true;
      const f = audioCtx.createBiquadFilter();
      f.type = kind === "rain" ? "bandpass" : "lowpass";
      f.frequency.value = kind === "rain" ? 1100 : kind === "ocean" ? 310 : 380;
      s.connect(f); f.connect(masterGain); s.start();
      audioStops.push(() => { s.stop(); s.disconnect(); f.disconnect(); });
    }
  }
  function initStudio() {
    document.querySelectorAll(".snd-btn").forEach((b) => b.addEventListener("click", () => playMusic(b.dataset.snd)));
    $("volRange").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      $("volText").textContent = `${v}%`;
      if (masterGain) masterGain.gain.value = (v / 100) * 0.42;
      $("customAudio").volume = v / 100;
    });
    $("mp3Input").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      stopAudio();
      if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
      customAudioUrl = URL.createObjectURL(file);
      const a = $("customAudio");
      a.src = customAudioUrl;
      a.volume = Number($("volRange").value) / 100;
      a.play().catch(() => {});
      $("customTrackName").textContent = `Playing: ${file.name}`;
      $("eqBars").classList.add("on");
      $("audioBadge").textContent = "CUSTOM MP3";
      document.querySelectorAll(".snd-btn").forEach((b) => b.classList.remove("active"));
    });
  }

  function renderGuard() {
    const b = bucket();
    $("guardHeading").textContent = IS_ANDROID ? "Android Phone Shield" : "Windows PC Shield";
    $("guardDesc").textContent = IS_ANDROID
      ? "Distracting Android apps selected for protection during study sessions."
      : "Distracting Windows apps, games, and social websites selected for protection.";
    $("blockedChips").innerHTML = b.blocked
      .map((item, i) => `<button type="button" class="toggle-chip ${item.active ? "blocked" : ""}" data-bi="${i}">${item.active ? "✕ " : "+ "}${esc(item.label)}</button>`)
      .join("");
    $("blockedChips").querySelectorAll("[data-bi]").forEach((btn) => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.bi); b.blocked[i].active = !b.blocked[i].active; save(); renderGuard();
    }));
  }
  function initGuard() {
    $("addBlockBtn").addEventListener("click", () => {
      const inp = $("customBlockInp"); if (!inp.value.trim()) return;
      bucket().blocked.push({ label: inp.value.trim(), active: true });
      inp.value = ""; save(); renderGuard();
    });
    $("urlCheckForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = $("urlCheckInp").value.trim(), box = $("urlCheckRes");
      if (!raw) return;
      let parsed;
      try { parsed = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw); }
      catch { box.className = "url-res block"; box.textContent = "Enter a valid website address."; box.classList.remove("hidden"); return; }
      const host = parsed.hostname.toLowerCase().replace(/^(www|m|mobile|web|l)\./, "");
      const pq = (parsed.pathname + parsed.search).toLowerCase();
      bucket().guardChecks = (bucket().guardChecks || 0) + 1; save();
      const blocked = ["instagram.com", "whatsapp.com", "facebook.com", "snapchat.com", "reddit.com", "x.com", "twitter.com", "tiktok.com", "discord.com", "poki.com", "crazygames.com", "twitch.tv"];
      if (blocked.some((d) => host === d || host.endsWith("." + d)) || (host.includes("youtube.com") && pq.includes("/shorts"))) {
        box.className = "url-res block"; box.textContent = `BLOCKED: ${host} is restricted during study sessions.`;
      } else if (ALLOWED_DOMAINS.some((d) => host === d || host.endsWith("." + d)) || (host.includes("youtube.com") && STUDY_KEYWORDS.some((k) => pq.includes(k)))) {
        box.className = "url-res allow"; box.textContent = `ALLOWED: ${host} is approved for learning.`;
      } else {
        box.className = "url-res block"; box.textContent = `BLOCKED: ${host} is not on your Study-Only list.`;
      }
      box.classList.remove("hidden");
    });
  }

  function renderStats() {
    const u = userObj(); if (!u) return;
    const b = bucket();
    const xp = calcXP();
    const stage = currentTreeStage();
    const next = TREE_STAGES.find((s) => s.minHours > (b.treePowerHours || 0));
    const totalMins = b.history.reduce((s, h) => s + h.mins, 0);
    const completed = b.history.filter((h) => h.status === "completed");
    const pct = next ? Math.min(100, Math.round(((b.treePowerHours || 0) / next.minHours) * 100)) : 100;

    $("stMins").textContent = totalMins >= 60 ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}m` : `${totalMins}m`;
    $("stDone").textContent = String(completed.length);
    $("stStreak").textContent = `${b.streak || 0}d`;
    $("stBreaks").textContent = String(b.breaksUsed || 0);
    $("profRank").textContent = `Stage ${stage.id} · ${stage.name}`;
    $("profXP").textContent = `${xp} XP`;
    $("profBar").style.width = `${Math.max(4, pct)}%`;
    $("profMeta").textContent = `@${u.username} · +91 ${u.phone || "-"} · ${u.stage} · Goal: ${u.goal}`;

    const days = [], now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(now.getDate() - i);
      const mins = b.history.filter((h) => new Date(h.at).toDateString() === d.toDateString()).reduce((a, h) => a + h.mins, 0);
      days.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), mins });
    }
    const maxV = Math.max(60, ...days.map((d) => d.mins));
    const W = 520, H = 136, bw = 42, gap = (W - 7 * bw) / 8;
    const bars = days.map((d, i) => {
      const bh = Math.max(4, (d.mins / maxV) * 82), x = gap + i * (bw + gap), y = 104 - bh;
      return `<g><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${d.mins ? "#10b981" : "#1f2933"}"/><text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" fill="#9aa7b4" font-size="10">${d.mins}m</text><text x="${x + bw / 2}" y="124" text-anchor="middle" fill="#667584" font-size="11">${d.label}</text></g>`;
    }).join("");
    $("weekChart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block"><line x1="12" y1="104" x2="${W - 12}" y2="104" stroke="#1f2933"/>${bars}</svg>`;

    const badges = [
      ["🌱", "First Root", "1 session", completed.length >= 1],
      ["🌿", "Small Plant", "1h grown", (b.treePowerHours || 0) >= 1],
      ["🌳", "Thriving Tree", "10h grown", (b.treePowerHours || 0) >= 10],
      ["⚡", "Break Wise", "1 pass used", (b.breaksUsed || 0) >= 1],
      ["✅", "Task Finisher", "1 task done", b.tasks.some((t) => t.done)],
      ["🛡", "Shield Active", "2+ URL checks", (b.guardChecks || 0) >= 2],
    ];
    $("badgeCountTag").textContent = `${badges.filter((x) => x[3]).length} / 6`;
    $("badgesGrid").innerHTML = badges
      .map(([ic, n, d, ok]) => `<div class="badge-tile ${ok ? "on" : ""}"><div style="font-size:1.25rem">${ic}</div><b>${n}</b><small>${d}</small></div>`)
      .join("");

    $("histList").innerHTML = b.history.length
      ? b.history.slice(0, 12).map((h) => `<li class="hist-item"><span><strong>${esc(h.title)}</strong> · ${h.mins}m</span><span class="${h.status === "completed" ? "tag-green" : "tag-red"}">${h.status === "completed" ? "COMPLETED" : "RESET (−₹50)"}</span></li>`).join("")
      : `<li style="color:var(--soft);text-align:center;padding:10px">Start a 1-hour session to grow your tree.</li>`;
  }

  function initExport() {
    $("exportBtn").addEventListener("click", () => {
      const u = userObj(); if (!u) return;
      const b = bucket();
      const stage = currentTreeStage();
      const mins = b.history.reduce((s, h) => s + h.mins, 0);
      const txt = [
        "RESTART — STUDY PROGRESS REPORT",
        `Student: ${u.name} (@${u.username})`,
        `Platform: ${IS_ANDROID ? "Android" : "Windows"}`,
        `Tree Stage: Stage ${stage.id} — ${stage.name}`,
        `Streak: ${b.streak || 0} days | Total Focus: ${mins} min`,
        `XP: ${calcXP()} | Breaks Used: ${b.breaksUsed || 0}`,
      ].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
      a.download = "ReStart-Report.txt";
      a.click();
      toast("Report downloaded");
    });
  }

  function renderAll(witherNow) {
    renderHUD();
    renderTimerView(Boolean(witherNow));
    renderTasks();
    renderGuard();
    renderStats();
    if (!$("aiFeed").children.length) {
      $("aiFeed").innerHTML = `<div class="ai-msg">${buildAiInsights("default")}</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initAuth();
    initNav();
    initTimerControls();
    initAiCoach();
    initTasks();
    initStudio();
    initGuard();
    initExport();

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    setTimeout(() => {
      $("splashScreen").classList.add("done");
      if (userObj()) showApp();
      else showAuth(Object.keys(store.accounts).length ? "in" : "up");
    }, 1050);
  });
})();
