# ReStart — Public Release Guide (Windows `.exe` + Web + Chrome Extension)
**Built by a Student, For Students • 100% Free to Use**

You now have **3 real, working parts** of **ReStart** in one folder:

1. **Native Windows Desktop App (`ReClaimDesktop/reclaim_desktop.py`)**
   - Built with **PyQt6** + custom Windows icon (`icons/reclaim.ico`).
   - Run instantly (no terminal window): double-click **`Launch-ReClaim-Native.bat`** (or `Win + R` → paste path).
   - **Real Windows App & Game Blocker**: while a Focus Session is active, automatically closes checked apps/games (`Instagram.exe`, `WhatsApp.exe`, `Discord.exe`, `Telegram.exe`, `steam.exe`, `EpicGamesLauncher.exe`, `RobloxPlayerBeta.exe`, `VALORANT-Win64-Shipping.exe`, plus custom `.exe` apps!).
   - Chrome and Windows system processes are **explicitly protected** so study channels stay open.

2. **Chrome Extension (`chrome-extension/` — v2.0.0)**
   - Blocks **all social media, Instagram Reels, WhatsApp Web, YouTube Shorts & browser games** inside Google Chrome.

3. **Website / Installable PC PWA (`index.html` + `manifest.webmanifest` + `sw.js`)**
   - Showcase landing page + web studio to attract students and share on Instagram/YouTube.

---

## How to Build One Shareable `ReStart.exe` for the Public

1. Make sure you have internet access.
2. Double-click **`Build-ReClaim-EXE.bat`** (installs PyInstaller if missing, compiles **`dist\ReStart.exe`** with your custom `reclaim.ico` icon).
3. Test `dist\ReStart.exe` on your PC.
4. Go to **github.com** → create a new repo named `reclaim-pc` → click **Releases → Draft a new release** → attach **`ReStart.exe`** and publish!
5. Share that free download link on Instagram Reels, YouTube Shorts, and WhatsApp groups!

---

## Important Note About Windows SmartScreen
When a student downloads a brand-new `.exe` without a paid EV Code-Signing Certificate, Windows Defender SmartScreen shows *"Windows protected your PC"* → users can click **More info → Run anyway** (or you can buy code signing later once the app grows).
