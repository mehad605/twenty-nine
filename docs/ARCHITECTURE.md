# Architecture & Technology Deep-Dive

This document explains **what** technologies power Twenty-Nine (29), **how** they fit together, **why** each was chosen, and **why** popular alternatives were intentionally rejected.

---

## 1. Design Constraints

Every architectural decision in this repository flows from four hard constraints:
1. **Zero-cost forever:** No paid backend servers, no managed databases, no metered TURN/SFU bills, and no shipped API keys.
2. **Works on 2G networks & offline:** South Asian mobile networks frequently drop to EDGE/2G (~30–64 kbps, 400–800 ms RTT). Payloads, bundle sizes, and voice bitrates must stay tiny.
3. **Single codebase for Web PWA & Android APK:** Every feature and UI polish must ship identically to both Web and Android without maintaining two separate apps.
4. **Anti-cheat & deterministic rules:** Hidden cards and unrevealed trump must never leak to guests or bots, and every rule must be 100% unit-testable without a browser.

---

## 2. Monorepo Package Architecture

```
packages/
  engine/    Pure TypeScript 29 rules engine + card-counting bot (zero DOM/network deps)
  protocol/  Shared WireMessage schema + strict untrusted payload validator
  net/       Serverless transports (Trystero, Android LAN), session controllers, identity, voice
  themes/    Data-only theme/skin schema, sanitizer, share-code encoder, built-in skins
apps/
  web/       Preact + Vite PWA + Capacitor 8 Android wrapper
```

- **Why a workspace monorepo?** Strict package boundaries prevent accidental coupling. `packages/engine` can run 5,200+ automated bot soak matches in Node via Vitest in seconds, guaranteeing zero illegal states or infinite loops before code ever reaches a phone.

---

## 3. Core Technology Choices & Why Not Alternatives

### UI & Bundler: **Preact + Vite + `vite-plugin-pwa`**
- **How it's used:** `apps/web` renders the entire game UI, SVG playing cards, GPU-composited shuffle animation, and modals, then compiles into a ~110 KB gzipped offline-first PWA (`dist/`).
- **Why chosen:** Preact gives the full React hooks mental model at **~3 KB** runtime overhead (compared to React's ~45 KB), keeping initial load instantaneous on 2G. Vite builds in ~2 seconds with automatic code-splitting (e.g. `mqtt`, `nostr`, and `torrent` signaling bundles only load when needed).
- **Why not React / Next.js / Angular?** Next.js assumes a server/SSR model and bloats client bundles; React adds ~40 KB for zero benefit here; Angular is far heavier than a sub-2 MB card game needs.

### Mobile Packaging: **Capacitor 8 (Android)**
- **How it's used:** Capacitor wraps `apps/web/dist` inside an immersive fullscreen Android WebView (`MainActivity.java`) and bridges native Android APIs via a custom `LanTablePlugin.java` (local Wi-Fi `NsdManager` + TCP socket server) and native hardware back-button routing (`OnBackPressedCallback`).
- **Why chosen:** Mirrors Web and Android 100% automatically while producing a tiny **~1.8 MB** signed APK and still allowing native Java/Kotlin plugins where browsers are sandboxed (like local Wi-Fi discovery).
- **Why not Flutter or React Native?**
  - **Flutter:** Great native rendering, but Flutter Web ships a ~2–4 MB CanvasKit/Wasm runtime that is sluggish on 2G and produces ~15–20 MB APKs.
  - **React Native:** Requires maintaining separate web (`react-native-web`) shims and native build pipelines, with a much heavier APK (~12–25 MB).

### Online Multiplayer: **Serverless WebRTC via Trystero (MQTT → Nostr → BitTorrent)**
- **How it's used:** `TrysteroTransport` joins an encrypted room derived from a collision-proof `WORD-XXXX` room code (`10.4M+` combinations). Once peers exchange SDP/ICE over public signaling relays, all gameplay messages flow directly peer-to-peer over WebRTC DataChannels.
- **Why MQTT first?** MQTT over WebSocket uses ultra-compact binary framing (~20 bytes/frame) and establishes a room in 1 RTT on 2G—much lighter than Nostr's JSON event signatures or WebTorrent's tracker announces. If MQTT is blocked, it automatically falls back to Nostr, then BitTorrent.
- **Host-authoritative state redaction:** One player's device runs `HostTableController`, owns the RNG deck, validates every `ACTION_INTENT`, and sends each guest a **redacted `PlayerView`** containing only their own hand and public tricks. Guests can never inspect hidden hands or unrevealed trump. If the host leaves or goes idle for 30s after everyone is ready, a `HOST_HANDOVER` + `MatchCheckpoint` transfers host control to another player while keeping the same room code and seat reservations.
- **Why not Socket.IO / Node.js / Firebase / Supabase?**
  - Dedicated WebSocket servers (Socket.IO, Colyseus, Nakama) require paid hosting, scaling, and maintenance—violating the **zero-cost forever** goal.
  - Firebase / Supabase free tiers have connection/bandwidth caps and require shipping project credentials in the client.

### Local Wi-Fi Play (Android): **Native `NsdManager` + TCP (`LanTablePlugin.java`)**
- **How it's used:** On Android, **Local Wi-Fi Table** starts an embedded local TCP server (`TCP_NODELAY`, 5s connect timeout) and advertises it via Android's `NsdManager` (mDNS/DNS-SD `_twenty9._tcp.` with TXT attributes `room` and `host`) so other Android phones on the same Wi-Fi or mobile hotspot discover and join in 1 tap—with zero internet.
- **Handshake Reliability:** Because `LanTablePlugin.connectToHost()` emits `peerJoined` as soon as the TCP socket connects (before `NativeLanTransport.joinHost()` resolves and `GuestTableController` subscribes), `NativeLanTransport` tracks `connectedPeers` and replays already-connected peers to late `onPeerJoin` subscribers so `JOIN_REQUEST` is guaranteed to fire.
- **Why Android-only?** Web browsers loaded over `https://` are strictly sandboxed: they cannot send UDP/mDNS discovery packets or connect to unencrypted `ws://192.168.x.x` local IPs (blocked as HTTPS Mixed Content). Keeping Local Wi-Fi Android-only keeps Web clean and honest.

### Voice Chat: **Isolated WebRTC Audio (Mono 16 kHz / 12 kbps Opus)**
- **How it's used:** `VoiceManager` stays completely isolated from gameplay (every `getUserMedia`, `AudioContext`, and `<audio>` error is caught). When enabled, it requests mono 16 kHz audio with echo cancellation + noise suppression, caps outgoing WebRTC audio senders to **12 kbps Opus** (~1.5 KB/s when speaking, ~0 KB/s silent), auto-reattaches streams when new peers join, and unlocks WebView playback on user gesture.
- **Why not LiveKit / Agora / Daily?** All require paid API keys and metered per-minute billing. Pure peer-to-peer WebRTC audio for a 4-player table costs $0 and runs smoothly even on 2G.

### QR Scanning & Generation: **`qrcode` + `jsqr`**
- **How it's used:** `qrcode` renders room & friend QR codes client-side; `jsqr` decodes both live rear-camera frames (`getUserMedia` → `<canvas>`) and static QR pictures chosen from device storage—working identically on Android WebView and desktop/mobile browsers.
- **Why not native ML Kit / ZXing plugins?** Native barcode plugins add 5–15 MB to the APK and don't work on Web. `jsqr` is ~45 KB, 100% offline, and works identically on both platforms.

### Shareable Custom Skins: **Data-Only JSON + `T29SKIN-...` Codes**
- **How it's used:** `@twenty9/themes` defines a strictly sanitized `ThemeManifest` supporting colors, custom table backgrounds, card backs, and `K/Q/J/A` character artwork (`data:image/` URIs). `sanitizeThemeManifest` validates every color, font, and image URI so untrusted community skins can never execute scripts or break the layout.
- **Why data-only (no user CSS/JS)?** Allowing arbitrary CSS/JS in shared skins creates XSS and layout-breaking risks. Data-only manifests are 100% safe to share via `.json` files or `T29SKIN-...` codes.

---

## 4. Verification & Testing Strategy

- **Rules Unit Tests (`packages/engine/test/rules.test.ts`):** Verifies bidding, hidden trump, must-follow-suit, trump reveal & must-play-trump, Pair (`K+Q`), Double/Redouble, last-trick bonus, redeals, and match scoring.
- **5,200+ Match Bot Soak Test (`packages/engine/test/soak.test.ts`):** Plays thousands of complete matches across default and house-rule variations to prove zero deadlocks, crashes, or illegal actions.
- **Multiplayer Session & E2E Tests (`packages/net/test/session.test.ts`, `multiplayer-e2e.test.ts`):** Verifies state redaction, seat reservation, rejoin, and bot-vs-naive win rates.
