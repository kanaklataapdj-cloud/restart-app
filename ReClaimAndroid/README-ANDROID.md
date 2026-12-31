# ReStart Android (Kotlin) — Android Studio & Google Play Guide

This is the native Android companion project for **ReStart** (paired with the Windows desktop app in `ReClaimDesktop/` and the Chrome Guard in `chrome-extension/`).

## Included Features
- **Full Student Sign Up & Returning Login** (`AuthActivity.kt` + `AccountStore.kt`)
  - Sign Up: Full Name, Username, Email, DOB, Class/Stream, Goal, Password + Confirm Password (`PBKDF2WithHmacSHA256` hashed)
  - Sign In: Restores each student's own XP, urges resisted, and blocked count
- **Real Foreground App Blocker** (`FocusGuardService.kt` — `AccessibilityService`)
  - Strictly active only during a Focus Session
  - Blocks Instagram, WhatsApp, Facebook, Snapchat, Reddit, X, Discord, TikTok, BGMI/PUBG, Free Fire
  - Keeps educational apps (Khan Academy, Physics Wallah, NCERT, Google Docs) and Chrome open
  - Never reads screen content (`canRetrieveWindowContent="false"`)
- **Smart Break Rewards**: `1 hr study → 10 min break` (`3 hrs = 3 × 10 min breaks`)
- **App-Branded ₹100 Early-Unlock Screen**: Payable to `ReStart App — Unlock Fee` (safe test mode; no personal UPI ID)

## How to Build `.apk` / `.aab` in Android Studio
1. Install **Android Studio** (JDK 17 + Android SDK 34).
2. Open the folder `ReClaimAndroid/` in Android Studio and let Gradle sync.
3. Click **Build → Generate Signed Bundle / APK…** → choose **Android App Bundle (`.aab`)** for Google Play.
4. Create a Google Play Console account (\$25 one-time fee, 18+/parent verified).
5. Host `privacy-policy.html` publicly (GitHub Pages / Netlify) and paste its URL into Play Console.
6. Upload your `.aab`, `icons/icon-512.png`, screenshots, and complete the Accessibility permission declaration.

> Note: Production ₹100 unlock payments on Google Play must comply with Google Play Billing policies before enabling real charges.
