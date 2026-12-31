# LockIn — Strict Focus & Study-Only Blocker

A clean, startup-grade web prototype and working Google Chrome extension designed to help students block distractions, stay locked in during study sessions, and build real accountability with a **₹100 early-exit pledge**.

---

## What's Included

```
lockin-focus/
├── index.html              # Professional landing page & interactive Focus Studio
├── styles.css              # Modern responsive design system (Light + Dark mode)
├── app.js                  # Persistent timer, ₹100 demo exit flow, URL Guard & analytics
├── chrome-extension/       # Real working Manifest V3 Google Chrome Extension
│   ├── manifest.json       # Extension configuration
│   ├── rules.json          # Blocks Instagram, WhatsApp Web, FB, Snapchat, Reddit, X & Shorts
│   ├── background.js       # Toggles blocking rules on/off
│   ├── blocked.html        # Custom study-only shield screen
│   ├── popup.html          # Extension toolbar popup
│   ├── popup.css           # Popup styling
│   └── popup.js            # Toggle logic
└── README.md               # Setup, roadmap & presentation guide
```

---

## 1. How to Run the Website

1. Open `index.html` directly in Google Chrome, Edge, or any modern browser.
   *(Or host it for free on **GitHub Pages**, **Netlify**, or **Vercel** to get a real shareable link!)*
2. Go to **Try LockIn Studio Live**:
   - **Strict Focus Lock**: Try selecting **1m (Test)**, typing `I will stay focused`, and clicking **Activate Strict Lock**. Even if you refresh the page, the lock keeps running!
   - **Early Exit Gate**: Click **Unlock Early (₹100 Pledge / PIN)** to preview the simulated UPI checkout or enter the default Parent Override PIN (`1234`).
   - **Study-Only Guard**: Test URLs like `m.instagram.com`, `web.whatsapp.com`, `youtube.com/shorts`, `youtube.com/watch?v=physics-newton-laws`, and `ncert.nic.in`.
   - **Analytics & Report**: View your weekly bar chart and download `lockin-focus-report.txt` to share your study progress with parents.

---

## 2. How to Load the Real Chrome Extension

This **actually blocks** Instagram, WhatsApp Web, Facebook, Snapchat, Reddit, X, Threads, and YouTube Shorts inside Google Chrome:

1. Open Google Chrome and go to `chrome://extensions`.
2. Turn ON **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the `chrome-extension/` folder inside `lockin-focus/`.
5. Try visiting `instagram.com` or `web.whatsapp.com` — you'll see the **LockIn Blocked Screen** with direct links back to NCERT, Khan Academy, Physics Wallah, and Wikipedia!
6. Click the **LockIn Guard** icon in Chrome's toolbar to pause/resume anytime.

*(Tip: To add more blocked sites, edit `chrome-extension/rules.json` and click the reload icon on `chrome://extensions`.)*

---

## 3. Honest Technical Roadmap (Phase 2)

A website alone cannot control Windows apps or Android apps because browsers block that for security. Real production apps solve it in 3 layers:

| Layer | Status | How It Works |
| :--- | :--- | :--- |
| **Web Focus Studio** | Live Now | Browser-based strict lock, URL Guard tester, reports & demo ₹100 exit flow |
| **Chrome Extension (MV3)** | Included | Real distraction blocker inside Google Chrome (`declarativeNetRequest`) |
| **Windows / Android Native App** | Phase 2 | Windows app (Tauri/Electron + system hosts/process guard) & Android app (Kotlin Accessibility Service + Device Admin) |
| **Real ₹100 UPI Payments** | Phase 2 | Requires a verified payment gateway merchant account (e.g., Razorpay / Cashfree) with 18+ adult/parent KYC and a backend server to verify payment webhooks |

---

## 4. Free Ways to Promote It (No Ad Budget Needed)

Paid ads on Google Ads and Instagram Ads require money, so startups grow for **₹0** using:
- **Instagram Reels & YouTube Shorts** showing a live demo of `m.instagram.com` getting blocked!
- **GitHub Pages / Vercel** free link shared in school study groups and Discord servers.
- **Product Hunt** & student productivity communities on Reddit.
- **SEO**: Descriptive page title, clean headings, and helpful student content so Google indexes it for free.

---

## 5. How to Explain This Project to Your Parents

1. **The Problem**: Students lose hours on Instagram Reels, WhatsApp Web, and YouTube Shorts while studying.
2. **Your Solution**: A professional startup-style website **plus** a working Google Chrome extension that blocks distraction sites — even inside browser tabs — and uses a ₹100 accountability pledge concept (or Parent PIN) to discourage quitting early.
3. **Why It's Smart**: You clearly separated what runs safely in the browser today (Web Studio + Chrome Extension) from what belongs in Phase 2 (native Windows/Android apps + verified merchant UPI payments).
