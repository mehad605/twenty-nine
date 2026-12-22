# Developer Guide & Architecture

## Monorepo Layout

```text
packages/
  engine/       # Pure, deterministic 29 rules engine + card-counting non-cheating bots
  protocol/     # Versioned wire messages (v1.0.0) & untrusted-payload validation
  net/          # Unified GameTransport + Host/Guest sessions + Trystero + Offline QR/LAN + Voice
  themes/       # Data-only ThemeManifest schema, sanitizer & 3 built-in themes
apps/
  web/          # Preact + Vite + PWA + Capacitor 8 Android wrapper
android-plugin/
  LanTablePlugin.kt  # Custom Android NsdManager + local TCP framing plugin
```

## Local Development

Requirements: Node.js 22+, Java 21 (for Android builds), Android SDK (`android-36`).

```bash
npm install
npm run dev          # Start Vite dev server (http://localhost:5173)
npm run typecheck    # Strict TypeScript check across all workspaces
npm test             # Unit tests + 5,200-match bot soak tests
npm run build        # Production offline PWA build (apps/web/dist)
```

## Key Architectural Invariants

1. **Zero Hidden-State Leakage:** `redactStateForSeat(state, seat)` strips all other players' hands, the undealt deck, and unrevealed trump (except for the bidder). Both remote guests and AI bots only ever receive `PlayerView`.
2. **Untrusted Boundaries:** All peer wire messages go through `parseWireMessage()`; all imported theme manifests go through `sanitizeThemeManifest()`.
3. **Isolated Voice:** `VoiceManager` runs independently of game DataChannels so mic/audio/permission failures never interrupt gameplay.
4. **APK Size Discipline:** Vector SVG cards/icons, self-hosted Latin variable woff2 fonts (~75 KB total), R8 `minifyEnabled = true` & `shrinkResources = true`, and downloadable/importable extra themes keep the release APK well under 10 MB.

## Building the Android APK Locally

```bash
npm run build
cd apps/web
npx cap sync android
cd android
./gradlew assembleRelease
```

See [docs/ANDROID_RELEASE.md](ANDROID_RELEASE.md) for keystore generation, GitHub Actions signing secrets, and Google's 2026–2027 Android Developer Verification requirements.
