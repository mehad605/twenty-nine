# Contributor & Agent Guidelines (`AGENTS.md`)

Keep this repository consistent, fast, offline-first, and zero-cost to operate. Follow these rules on every change.

## 1. Prerequisites & Setup
- **Required:** Node.js `20+` and `npm` (`npm ci` from repo root).
- **Android builds & testing:** JDK `17+`, Android SDK (`ANDROID_HOME`), and `adb` (with USB debugging enabled on a test device).
- **Media captures:** `scrcpy` and `ffmpeg` (for recording smooth gameplay MP4s and generating high-quality GIFs).

## 2. Architecture & Repo Map
- `packages/engine` — Pure, deterministic TypeScript 29 game rules + non-cheating card-counting bot. **Never** import browser, DOM, network, or Capacitor APIs here.
- `packages/protocol` — Shared wire message types & strict validation (`parseWireMessage`).
- `packages/net` — Transports (`trysteroTransport.ts`, `lanTransport.ts`, `offlineQrTransport.ts`), `session.ts` controllers, `identity.ts`, and isolated `voice.ts`.
- `packages/themes` — Data-only theme/skin schema (`schema.ts`) and built-in themes (`builtin.ts`).
- `apps/web` — Preact + Vite PWA that **powers both Web and Android** (Capacitor wraps `apps/web/dist`).

## 3. Do & Don't
- **Mirror Web & Android:** Put features and UI fixes in `apps/web/src` or `packages/*` so Web and Android stay in sync. Run `cd apps/web && npx cap sync android` after web changes affecting Android.
- **Test every bug fix and feature:** Every bug fix or new feature MUST include an automated test in `npm run test:ci` verifying the behavior so regressions are caught automatically before shipping.
- **No paid servers or shipped secrets:** Keep multiplayer serverless (MQTT → Nostr → Torrent via Trystero) and never commit API keys, TURN credentials, or keystore passwords.
- **Optimize for 2G:** Keep payloads compact, voice constrained to mono 16kHz / 12 kbps Opus, and avoid heavy raster assets or blocking network calls.
- **Voice must never break gameplay:** Catch all `getUserMedia`, WebAudio, and `<audio>` errors inside `VoiceManager`.
- **Keep Portrait & Landscape isolated:** Put portrait-only rules in `@media (orientation: portrait)` and landscape-only rules in `@media (orientation: landscape) and (max-height: 540px)` so editing one never breaks the other.
- **README media:** Update `docs/media/*` screenshots/videos only on major visual overhauls or when explicitly requested (not on every patch tweak).
- **UI craft consistency:** Use sleek `1px solid` borders (never dashed/dotted borders), proportional card corner indices (never overlapping `.fc-body`), clear distinct icons, and concise labels (avoid confusing "Offline" jargon for local Wi-Fi play).
- **Multiplayer & social invariants:** Friend QR/code scans must always require explicit acceptance (never auto-accept stale one-way rows); seated room players must never be inviteable to their own room; host leave/drop must hand over to the next connected human (never a bot) in both lobby and mid-game; and every async join/connect overlay must have a Cancel button, Back-button dismissal, and a timeout so users can never softlock.
- **Android specifics:** Keep immersive fullscreen (`BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE`), hardware back-button routing (`window.__twenty9HandleBack`), dark `#090a0e` launch splash in `MainActivity.java` / `styles.xml`, and `-bin.zip` (not `-all.zip`) in `gradle-wrapper.properties` for faster CI/local Gradle downloads.

## 4. Pull Requests & Contributions
- **PRs required:** Contributors must branch off `main` and open a Pull Request—never push directly to `main` (repo owner only).
- **Visual proof required:** Every bug fix or UI PR must include **before & after proof** in the PR description:
  - **Video (MP4/GIF)** for animations, layout jumps, interactions, or gameplay bugs.
  - **Before/After screenshots** when static photos clearly demonstrate the fix.

## 5. Testing Checklist (Before PR / Release)
Run from repo root:
```bash
npm run typecheck
npm run test:ci
npm run build
```
- When touching `packages/engine`: also run `npm run soak` (5,200+ bot matches).
- When touching Android/UI: run `cd apps/web && npx cap sync android`, test on a real device (portrait & landscape), and clear WebView cache (`adb shell pm clear io.github.mehad605.twenty9`) when verifying PWA updates.

## 6. Release & Local Android Skills
- **Immutable SemVer tags:** Never overwrite or re-tag an already-published version (`vX.Y.Z`) — always bump the patch number so Obtainium `versionCode` and `SHA256SUMS.txt` remain valid. Keep `package.json`, `apps/web/package.json`, `CHANGELOG.md`, and the Git tag in sync.
- **On-demand playbooks:** Follow `.agents/skills/release/SKILL.md` for releases and `.agents/skills/android-test/SKILL.md` for local USB device installs.
