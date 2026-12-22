# Contributor & Agent Guidelines (`AGENTS.md`)

Keep this repository consistent, fast, offline-first, and zero-cost to operate. Follow these rules on every change.

## 1. Architecture & Repo Map
- `packages/engine` — Pure, deterministic TypeScript 29 game rules + non-cheating card-counting bot. **Never** import browser, DOM, network, or Capacitor APIs here.
- `packages/protocol` — Shared wire message types & strict validation (`parseWireMessage`).
- `packages/net` — Transports (`trysteroTransport.ts`, `lanTransport.ts`, `offlineQrTransport.ts`), `session.ts` controllers, `identity.ts`, and isolated `voice.ts`.
- `packages/themes` — Data-only theme/skin schema (`schema.ts`) and built-in themes (`builtin.ts`).
- `apps/web` — Preact + Vite PWA that **powers both Web and Android** (Capacitor wraps `apps/web/dist`).

## 2. Do & Don't
- **Mirror Web & Android:** Any feature or UI fix goes in `apps/web/src` or `packages/*` so Web and Android stay in sync. Always run `cd apps/web && npx cap sync android` after web changes affecting Android.
- **No paid servers or shipped secrets:** Keep multiplayer serverless (MQTT → Nostr → Torrent via Trystero) and never commit API keys, TURN credentials, or keystore passwords.
- **Optimize for 2G:** Keep payloads compact, voice constrained to mono 16kHz / 12 kbps Opus, and avoid heavy raster assets or blocking network calls.
- **Voice must never break gameplay:** Catch all `getUserMedia`, WebAudio, and `<audio>` errors inside `VoiceManager`.
- **Keep Portrait & Landscape isolated:** Put portrait-only rules in `@media (orientation: portrait)` and landscape-only rules in `@media (orientation: landscape) and (max-height: 540px)` so editing one never breaks the other.
- **Keep README screenshots & gameplay GIF fresh:** Whenever visual UI changes (home screen, lobby, cards, table layout), regenerate `docs/media/home.png`, `docs/media/bidding.png`, `docs/media/gameplay.png`, and `docs/media/gameplay.gif` (paced at natural human speed, not sped-up) before releasing.
- **UI craft consistency:** Use sleek `1px solid` borders (never dashed/dotted borders), proportional card corner indices (never overlapping `.fc-body`), clear distinct icons, and concise labels (avoid confusing "Offline" jargon for local Wi-Fi play).
- **Android specifics:** Keep immersive fullscreen (`BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE`), hardware back-button routing (`window.__twenty9HandleBack`), and dark `#090a0e` launch splash in `MainActivity.java` / `styles.xml`.

## 3. Testing Checklist (Before Commit / Release)
Run from repo root:
```bash
npm run typecheck
npx vitest run packages/engine/test/rules.test.ts packages/net/test/session.test.ts
npm run build
```
- When touching `packages/engine`: also run `npm run soak` (5,200+ bot matches).
- When touching Android/UI: run `cd apps/web && npx cap sync android`, build & test on a real device (both portrait and landscape), and clear WebView cache (`adb shell pm clear io.github.mehad605.twenty9`) when verifying PWA updates.

## 4. Release & Changelog Convention
1. Update `CHANGELOG.md` under `## [X.Y.Z] - YYYY-MM-DD` with `### Added` / `### Improved & Fixed` bullets.
2. Commit cleanly to `main` and push (`git push origin main`) — this automatically deploys the Web PWA via `.github/workflows/deploy-pages.yml`.
3. Create an annotated semver tag and push (`git tag -a vX.Y.Z -m "Release vX.Y.Z" && git push origin vX.Y.Z`) — this triggers `.github/workflows/release-apk.yml`.
4. Every GitHub Release **must** follow the standard template:
   - **Title:** `Twenty-Nine (29) vX.Y.Z — Web PWA & Android APK`
   - **Asset:** `twenty-nine-vX.Y.Z.apk`
   - **Body sections:** `## Play Now` (Web PWA URL + APK size), `### What's New`, and `### Fixes & Reliability`.
