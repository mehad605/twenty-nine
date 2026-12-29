# Changelog

All notable changes to this project are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.4.7] - 2026-12-29

### Added
- **Sound Effects Toggle in Settings (Web & Android):** Added a **Sound Effects** switch inside the **Settings** modal, synced bidirectionally with the in-game sound toggle (with instant audio feedback when enabled).

### Improved & Fixed
- **Animation-Synced Riffle + Bridge Shuffle & Card Dealing SFX (CC0 Public Domain):** Replaced the old 3-second overhand shuffle clip with a council-selected, animation-synced 1.34s real **riffle + bridge + waterfall** recording (`card-shuffle.mp3`, 16.9 KB) aligned 1:1 at `1.0x` playback with `ShuffleDeck`'s 360–920ms interleave, 920–1180ms convex bridge, and 1180–1700ms waterfall cascade, plus two alternating warm-EQ'd crisp card-flick dealing samples (`card-deal-1.mp3` / `card-deal-2.mp3`, 2.8 KB each, 21ms onset) for tight, zero-lag card dealing waves.

## [1.4.6] - 2026-12-29

### Improved & Fixed
- **Centered Lobby QR & Friends Below (Web & Android):** Switched the top room card to a clean centered single-column layout on Web matching Android — centered Room Code, centered QR + Copy Code/Link, and the Friends section cleanly separated right below the QR.
- **Slower, Clearer Card & Trick Resolution Pacing (Web & Android):** Slowed bot turns to a unified `1250ms` across online/offline/solo, added `2600ms` post-trick / `2800ms` post-deal / `1900ms` post-Round-2-deal pauses so bots never cut off animations, and extended trick highlight (`1200ms`) + sweep (`920ms`) so every card played and every trick winner is easy to follow.
- **Reliable All-Ready Auto-Deal Across Reconnects:** Added automatic retry + reconnect re-dispatch on `GuestTableController.sendReadyNextHand()` until acknowledged by the host or the next hand deals, preventing dropped/missed Ready taps on flaky networks.
- **Prevented Random Kicks / Disconnects:** Same-session WebRTC flickers now auto-reseat silently without a mid-game popup, raised abrupt host-drop grace to `8s` to prevent split-brain takeovers on brief glitches, ignored stray non-host kicks/rejections, prevented cloud sync from yanking seated players out of active rooms, and added double-back confirmation during active matches.
- **Friends Three-Dot Menu (`⋮`) for Unfriend (Web & Android):** Replaced the direct `✕` unfriend button on the Home Friends list with a `⋮` menu containing **Unfriend** so you can't accidentally remove a friend.

## [1.4.5] - 2026-12-29

### Improved & Fixed
- **Unified Web Lobby Flow (Matching Android):** Reordered the web lobby to match Android's clean vertical hierarchy — **Room QR / Copy / Online Friends** card at the top, **Team A & Team B** seats directly below (side-by-side on desktop), collapsible **House Rules** below the table (2-column grid when expanded, sleek bar when collapsed), and **Start Match** CTA at the bottom.
- **Last Trick Sweep Animation Before End Screen (Web & Android):** Held back the Hand Over / Match Over scorecard overlay until the final trick's winner highlight, ribbon, and sweep-to-winner animation finish cleanly so players always see who took the last trick.
- **Fixed Next-Hand Ready Button & Auto-Start Across Hands:** Cleared and broadcast `lobby.readySeats = []` whenever a new hand starts (via all-ready auto-start, host **Deal Now**, `startMatch`, or `rematch`) and on mid-hand-over disconnects, fixing the bug where Ready stayed stuck/disabled after the first hand.

## [1.4.4] - 2026-12-27

### Improved & Fixed
- **Web Lobby Layout Polish:** Collapsed **House Rules** panel now fits its header tightly instead of stretching into a large empty card, and the room QR / Friends banner uses balanced `auto 1fr` proportions (Android lobby untouched).
- **Side Seat Vertical Alignment (Web & Android):** Centered `#s1` and `#s3` on the table's vertical axis with consistent `min-height` across desktop, portrait, and landscape so left and right opponent badges align even when one shows a `HOST` or `Bid` pill.
- **Web Table Clearance:** Moved desktop side seat badges (`#s1` / `#s3`) outward for generous breathing room from the oval table border.
- **Android Bottom Hand Clearance:** Added bottom padding and dock spacing under `:root[data-platform="android"]` so fanned hand cards no longer overlap the bottom self-bar (avatar, mic/speaker, and host/timer controls).

## [1.4.3] - 2026-12-27

### Added
- **Redesigned Unified Host Lobby Card (Web & Android):** Removed the redundant floating top bar and unified **Open / Locked** (auto-locking to **`Full`** at 4/4 players), centered **Room Name**, and **Leave** into one balanced 3-column header above the centered QR code, side-by-side **Copy Code / Copy Link**, and an internal-scrolling online-only **Friends** section with a **`🔍`** search toggle and **`+ Add`** button.
- **Compact `Add Friends` Modal & Searchable Friends Cards:** Streamlined the **`+ Add`** popup into a compact **`Add Friends`** modal (code + QR scanner with zero empty space below) and added a **`🔍`** search toggle on both the Home and Lobby Friends cards. Home Friends now sorts **Online & In Game** together alphabetically above **Offline** alphabetically.

### Improved & Fixed
- **Strict Friend Request Acceptance:** Scanning a friend QR or opening `#addfriend=` links now always requires explicit **Accept** — stale one-way friendship rows can no longer bypass friend requests.
- **Instant In-Place Host Migration (Lobby & Mid-Game):** Leaving a lobby or active match as host now immediately hands host authority to the next connected human player synchronously on the live transport (preserving rules, seats, and match scores) with zero disconnect flash.
- **Prevented Same-Room Invites & Self-Invite Crash:** Friends already seated in your room are hidden from lobby/in-game invite lists, and accepting an invite for your current room is safely ignored.
- **Fixed Trick Cards Re-Appearing After Sweep:** Completed 4-card tricks stay cleared after sweeping to the winner instead of popping back up until the next card is played.
- **Fixed `Your turn` Label Clearance:** Raised playable hand cards no longer cover the `"Your turn"` prompt at the start of a turn.
- **Automated Regression Suite:** Expanded `npm run test:ci` to **43/43** passing tests including behavioral lobby host-handover coverage.

## [1.4.2] - 2026-12-27

### Added
- **Mutual Friend Requests (Web & Android):** Adding a friend by code or QR now sends a real friend request — both players appear in each other's Friends list immediately once the request is accepted (and mutual requests auto-accept seamlessly).
- **Notification Bell & Notifications Center:** Added a Bell icon (`🔔`) with a live unread badge count in the top bar on both Web and Android. Incoming friend requests and game table invites persist even while you're offline or away, and tapping the bell opens the **Notifications** modal with 1-tap **Accept / Reject** controls.

### Improved & Fixed
- **Realtime Mutual Friend Sync:** Subscribed to both outgoing and incoming `friendships` changes in `CloudSyncClient` so both players see each other appear live the moment a request is accepted.
- **Automated Regression Tests:** Added coverage for mutual friend requests, `respondToFriendRequest`, `refreshFriendRequests`, notification badge, and `NotificationsModal` (**42/42** tests passing in `npm run test:ci`).

## [1.4.1] - 2026-12-27

### Added
- **Bespoke 3D Riffle Shuffle & Bridge Cascade:** Replaced the opening deck shuffle with a silky 60 FPS canvas-rendered riffle shuffle featuring real split, flex, interleave, convex rainbow bridge, and waterfall snap-back adapted to all 5 themes.
- **Native Android Home Experience & Split Local Wi-Fi Actions:** Dedicated compact Android Home screen with direct **`Host Local`** and **`Join Local`** tiles, unified dark-ink Play buttons, bespoke 4-suit/globe/QR/Wi-Fi/radar/friends geometric artworks shared across Web & Android, and an Arcade Twilight gradient canvas.
- **Live Inline Friends Card (Web & Android):** Replaced the extra modal click with a live, searchable, scrollable **Friends** card right on Home (scales smoothly to 200+ friends) featuring a single **`+ Add`** button and color-coded **`● Active` (green) · `● In Game` (blue) · `● Offline` (silver)** status legend.
- **In-Game Sound Effects Toggle (Default OFF) & Saved Room Rules:** Sound effects now default to OFF until toggled on via the clear in-game speaker icon, and your chosen House Rules automatically persist across Bot, Online, and Local matches.
- **Unified App Icon & Branded Splash Screen:** Unified the tilted Arcade Pop **`29`** badge across Android launcher icons, Material You monochrome icon, Android 12+ splash screen, Web boot splash, and PWA icons.
- **Hardware-Accelerated QR Scanner:** Upgraded `QrScannerModal` to use native `BarcodeDetector` (zero canvas readback, <5ms per frame) with continuous rear-camera autofocus and a throttled downscaled `jsQR` fallback.

### Improved & Fixed
- **Android Lobby & Gameplay Ergonomics:** Ordered Android lobby cleanly (**Online QR → 2×2 4-Seat Grid → Collapsible House Rules [expanded for Host, collapsed for Guests] → Start Match**), fixed portrait & landscape oval table clearance so left/right players never clip into the table, centered the landscape table symmetrically, and made the landscape end-of-hand scorecard compact so nothing clips off screen.
- **Rule Toggle Alignment & Join Modal Polish:** Centered `.toggle-knob` across every theme, resized the **Join** button to match the room-code input height, and turned **Join Local Table** into a dedicated nearby-table scanner with QR/code fallback.
- **Automated Regression Suite:** Expanded `npm run test:ci` to **42/42** passing tests.

## [1.4.0] - 2026-12-26

### Added
- **Complete Visual Redesign & 5 Curated Themes:** Launched **Arcade Pop 29** as the new default look alongside **Synthwave**, **Horology Brass**, **Monsoon**, and **Risograph** themes (plus Custom Theme Studio), with self-hosted offline fonts and theme-matched card styles.
- **Redesigned Home, Lobby & Profile Experience:** Full-width animated hero banner with unobstructed 4-card point fan, equal-height profile + play modes workspace, full-width Friends bar, equal-height Team A / Team B lobby with clickable bot seats and emerald active controls, and a compact top-to-bottom **My Profile** modal with always-visible default symbols, **Upload Photo** (PNG/JPG/WebP/GIF), and **Capture** (device camera).
- **8 Non-Living Geometric Emblem Avatars:** Replaced default avatars with 8 bold geometric/heraldic emblems (Crown, Diamond, Bolt, Star, Shield, Compass, Trophy, Prism).
- **60 FPS Avatar Turn Timer & Directional Chat Bubbles:** Moved the smooth `requestAnimationFrame` countdown ring directly onto the active player's avatar (shifting to crimson in the final 25%), paired with larger directional speech bubbles and fun arcade banter in English & Bengali.
- **Real Playing-Card Foley SFX & 3D Riffle Shuffle:** Bundled studio-recorded CC0 playing-card sound effects (shuffle, deal, place, sweep, fan — zero music) with a 3D perspective riffle shuffle animation.
- **Per-Avatar Voice Controls in Lobby & In-App Back Navigation:** Added player-specific Mic & Speaker controls directly on lobby avatars and wired browser/hardware back navigation across modals, lobby, and table screens.

### Improved & Fixed
- **Consistent QR & Code Alignment Across All Themes:** Fixed `.friend-code-pill` width and concentric `16px → 10px` border radii across Home and Profile modals so the code box matches the exact width and corner radius of the QR frame and `Copy Code` / `Share` buttons.
- **Clean Arcade Backdrop & High-Contrast End Screen:** Removed stray bokeh artifacts from the Arcade Pop lounge backdrop and upgraded the end-of-hand scoreboard for crisp readability across every theme.
- **Automated Regression Tests:** Expanded `npm run test:ci` to **40/40** passing tests covering themes, avatar timer ring, foley SFX, lobby voice controls, ProfileModal layout, and QR alignment.

## [1.3.5] - 2026-12-25

### Improved & Fixed
- **Fixed Android Local Wi-Fi / Hotspot Join Handshake:** Fixed a race condition where `LanTablePlugin.connectToHost()` emitted `peerJoined` before `GuestTableController` subscribed, causing guests to stay on the Home screen after tapping a discovered table. `NativeLanTransport` now tracks and replays `connectedPeers` to late subscribers so `JOIN_REQUEST` always fires cleanly.
- **Preserved Full Room Codes & Hardened LAN Sockets:** Switched Android mDNS discovery to TXT attributes (`room`/`host`) + `|` delimiter so hyphenated `WORD-XXXX` room codes are never truncated, added 5s connect timeout, `TCP_NODELAY`, and safe error handling in `LanTablePlugin.java`.
- **Documentation & Automated Tests:** Documented the Android LAN handshake guarantee in `docs/ARCHITECTURE.md` and added end-to-end LAN join + regression tests (`37/37` passing in `npm run test:ci`).

## [1.3.4] - 2026-12-23

### Added
- **Host Crown Badge & In-Game Friend Invites:** The active room Host now displays a golden `Host` crown badge on their seat, and tapping the top-right QR icon during a match includes an **Invite Online Friends** list for 1-tap mid-game invites.
- **Mid-Game Seat Join Prompt & Unanimous Approval Vote:** New players joining an active match (or returning players whose old seat was taken) pick an available bot-played seat and send a join request to all connected humans (unanimous approval with 20s timeout). Returning players whose original seat is still bot-covered get a quick **Rejoin Seat** prompt with no vote required.
- **Turn Timer Pause & Resume During Votes:** The active turn timer automatically pauses while a mid-game seat-join vote is open (preserving exact remaining seconds) and resumes cleanly once the vote resolves.

### Improved & Fixed
- **Human-Only Deterministic Host Handover:** Fixed host-leave and abrupt-disconnect handover so bots and disconnected players can never become host, ready humans are prioritized immediately at `HAND_OVER` without split-brain, and remaining guests seamlessly reconnect to the newly promoted human host.
- **Automated Test Enforcement:** Added mandatory test-coverage rule to `AGENTS.md` and 6 new multiplayer session tests (35 total in `npm run test:ci`).

## [1.3.3] - 2026-12-23

### Added
- **Android 13+ Material You Themed Launcher Icon:** Added a crisp monochrome vector launcher icon (`ic_launcher_monochrome.xml`) wired into adaptive icons so Twenty-Nine matches your Android global theme.
- **Automated PR CI & Regression Test Suite:** Added `.github/workflows/ci.yml` (typecheck, 29 unit & regression tests, Web build, Android Gradle compile check, PR dependency review), `scripts/verify_release_apk.sh` (apksigner + size + SemVer checks), `SHA256SUMS.txt`, SLSA build provenance attestation, and release dry-run mode.
- **Universal AI & Contributor Onboarding:** Added `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/twenty-nine.mdc`, `CONTRIBUTING.md`, and `.github/PULL_REQUEST_TEMPLATE.md` so any human or AI contributor automatically follows repo rules and visual-proof standards.

### Improved & Fixed
- **Web PWA Auto-Updates:** Enabled `skipWaiting`, `clientsClaim`, and automatic `reg.update()` checks on tab focus so Web PWA updates apply immediately without stale Service Worker caches.
- **Cleaner Home Screen:** Removed the technical P2P privacy footnote from the Home screen.
- **Security Hardening:** Blocked CSS `url()` breakout injection in custom theme image URIs (`packages/themes`), restricted Android `openExternalUrl` strictly to `https://` URLs, and added payload/self-invite `CHECK` constraints to `supabase/schema.sql`.

## [1.3.2] - 2026-12-23

### Improved & Fixed
- **Fixed Stale Android APK Updates (Service Worker Cache):** Automatically clears stale WebView Service Worker caches when an Android APK is updated (e.g., via Obtainium) and disables Service Worker registration inside Capacitor Android so updates appear immediately without clearing app data.
- **Auto-Refresh Web PWA Updates:** Automatically reloads the Web PWA when a new Service Worker version takes control.
- **Direct Sign In / Sync Pill on Home Screen:** Added a visible **Sign In / Sync** (or green **Synced**) button right on the Home screen card so Google/Email login is immediately discoverable.

## [1.3.1] - 2026-12-23

### Improved & Fixed
- **Android Google Sign-In Support:** Opens Google OAuth in Android's system browser (bypassing Google's WebView `disallowed_useragent` block) and returns cleanly into Twenty-Nine via the `twenty9://auth/callback` deep link.

## [1.3.0] - 2026-12-23

### Added
- **Synced Cloud Accounts (Email & Google Sign-In):** Create or sign into an account inside **My Profile** to sync your nickname, avatar, themes, friends list, and active games across Web and Android in real time via Supabase.
- **Cross-Device Active Game Sync (Phone ↔ Web):** Playing a Bot match on one device and opening another seamlessly restores your exact hand, cards, trick, and score and mirrors moves live; active Online rooms automatically rejoin your locked seat on the other device.
- **Dedicated Invite Friends Card in Online Lobby:** View online friends with live avatars and status (`Online`, `In Lobby`, `In Game`, `Offline`) right inside the Create Online Room screen with one-tap **Invite → Invited ✓** and a **+ Find Friends** shortcut.
- **Global Accept / Decline Invite Popup:** Incoming room invitations appear on any screen (Home, Lobby, or in-game) with the sender's avatar, live name, and **Accept & Join** / **Decline** actions.

### Improved & Fixed
- **Live Friend Lookup & Automatic Profile Reflection:** Adding friends by QR or `XXXX-XXXX` code resolves their real live profile, and nickname/avatar updates reflect automatically in both Cloud mode and Guest P2P mode.
- **Fixed Guest P2P Presence & Topic Collision:** Fixed truncated friend topic IDs in `trysteroTransport.ts`, added self-code listening, and added live `hello` profile broadcasts so guest players also see accurate online status and real friend names.

## [1.2.3] - 2026-12-23

### Improved & Fixed
- **Android APK Versioning (Obtainium Fix):** Automatically inject `versionName` (e.g., `1.2.3`) and monotonically increasing `versionCode` (`MAJOR*10000 + MINOR*100 + PATCH`) from the release git tag into `build.gradle` during CI builds so Obtainium and Android package installers accurately detect installed versions and stop showing stale update prompts.

## [1.2.2] - 2026-12-23

### Improved & Fixed
- **Clockwise (CW) vs Counter-Clockwise (CCW) Play & Dealing:** Fixed inverted left/right seat mapping around the table so `CW` (`Bottom → Left → Top → Right`) and `CCW` (`Bottom → Right → Top → Left`) accurately match the selected rule, updated the card-dealing animation (`deal-burst`) to sweep around all 4 seats in the active direction, and aligned Auction Board rows with the live turn order.
- **Right-to-Left Card Sorting:** Sorted player hands so reading right-to-left orders suits **Hearts → Spades → Diamonds → Clubs** and ranks within each suit **J → 9 → A → 10 → K → Q → 8 → 7**.

## [1.2.1] - 2026-12-22

### Improved & Fixed
- **Stabilized Turn Timer Position:** Moved the turn timer into a dedicated centered slot with fixed dimensions so it never jumps between rows when contract labels or timer digits change in portrait or landscape.
- **Landscape HUD Polish:** Tightened top-left score HUD spacing in landscape for extra breathing room above the left player seat.
- **HD Landscape Media & Contributor Rules:** Added 30fps `docs/media/gameplay.mp4` and a high-quality 15fps `docs/media/gameplay.gif` derived from it, plus concise prerequisites and PR visual-proof guidelines in `AGENTS.md`.

## [1.2.0] - 2026-12-22

### Added
- **Ready-Up & Host Handover Resilience:** Every connected human player can press **Ready** for the next hand (auto-deals when all are ready, or Host taps **Deal Now**), 30s idle-host automatic handover, immediate host handover when Host leaves, immediate bot takeover on disconnect, and strict original seat/team reservation on rejoin.
- **In-Game Room Code & QR Viewer:** Accessible anytime during a match from the top-right table toolbar so Host and guests can always view or share the room code.
- **Collision-Proof Online Room Codes:** Upgraded online room codes to `WORD-XXXX` (10.4M+ combinations) to eliminate room collisions at scale.
- **Developer Architecture Deep-Dive & User FAQ:** Added [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [AGENTS.md](AGENTS.md), and an expanded FAQ + fresh human-paced visuals in [README.md](README.md).

### Improved & Fixed
- **Android-Only Local Wi-Fi:** Removed the browser-incompatible Local Wi-Fi option from the Web version so Web focuses cleanly on **Practice vs Bots** and **Online Table**.
- **Updated Release Template:** Standardized GitHub Release notes across versions and fixed CI Android SDK/Maven mirror reliability.

## [1.1.0] - 2026-12-22

### Added
- **2G-Resilient Multiplayer & Voice Stack:** Prioritized compact MQTT signaling with Nostr/Torrent fallback, low-overhead WebRTC ICE config, automatic voice stream reattachment for newly joined peers, 12 kbps mono Opus voice cap, and Android WebView audio unlock.
- **Friends with Live Online Presence & Invites:** Separate modern social **Friends** modal with live Online/Offline status cards, short speakable 8-character Friend Codes (`XXXX-XXXX`), `#addfriend=` shareable invite links, and one-tap table invites.
- **Integrated QR Scanner (Camera + Image Picker):** Built-in `jsqr` scanner supporting live rear camera and choosing QR pictures from files on both Android and Web.
- **Custom Profile Avatars (Photos, Animated GIFs & Camera Capture):** Default player names, tap-to-edit avatar popover, animated GIF preservation, and resized camera/file photo uploads.
- **Shareable Custom Skins & Themes Studio:** Upload custom card backs, table backgrounds, and K/Q/J/A character art, export/share via `T29SKIN-...` codes or `.json` files, plus a built-in **Slayer Corps (Anime)** theme.
- **Immersive Fullscreen & Android Back Button Handling:** Edge-to-edge immersive mode (`BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE`), dark obsidian launch splash, and clean back-stack navigation with double-back-to-exit.
- **Dedicated Settings Modal:** File-based **Backup & Restore (.json)**, inline **Language** dropdown (`English` / `বাংলা`), and **Network Relay (TURN)** configuration.

### Improved & Fixed
- **Portrait & Landscape Table Layouts:** Dedicated isolated layouts for portrait and landscape with unified score HUDs, symmetric 4-seat alignment, proportional playing-card indices, and a dedicated bottom-right Quick Emote dock.
- **Android Shuffle Animation:** Rewrote `ShuffleDeck` with double-`requestAnimationFrame` and GPU-composited 2D transforms for smooth 60fps animation on Android WebView.
- **Redesigned Home & Lobby Flows:** Single-row top app bar, clean **Practice vs Bots** / **Host Table** / **Join Table** split, fun auto-generated table names with inline editing, modernized toggle/pill Table Rules, and prominent 2.5s auto-redeal banners.

## [1.0.0] - 2026-12-22

### Features
- **Complete Twenty-Nine (29) Rules Engine:** 32-card Pagat ruleset with 2-round dealing, bidding from 16 (or 15), hidden trump, trump reveal & must-play-trump rule, Pair (`K+Q`), Double & Redouble, last-trick bonus (+1), match scoring to ±6, and 16 configurable host house rules (direction, redeals, 7th-card trump, Single Hand, must-overtrump, auto-double ≥21, turn timer, voice toggle).
- **Card-Counting Non-Cheating Bots:** Automatically fill any empty seat when fewer than 4 players are available; verified across 5,200+ automated soak matches.
- **Cross-Platform Online Multiplayer (Web + Android):** Serverless P2P via Trystero with multi-relay fallback (Nostr → MQTT → BitTorrent), high-entropy room codes, shareable links & QR codes, room lock, kick, protocol version check, guest seat rejoin, and host-loss checkpoint migration.
- **Offline Local Play (No Internet):**
  - Android automatic Wi-Fi/hotspot discovery (`NsdManager` + local TCP plugin).
  - Universal offline QR + copy/paste `T29-...` text code WebRTC pairing for laptops, web PWAs, and Android.
- **Isolated WebRTC Voice Chat:** Mic off by default, lazy permission prompt, master speaker mute, per-player avatar mute, speaking indicators, echo cancellation, auto-mute on backgrounding, and host disable toggle.
- **Luxury Matte-Black Cards & Royal Gold Theme:** Custom vector court/pip cards, 3D perspective riffle shuffle, directional card toss & trick-sweep animations, live Auction Board, per-card point badges (`+3`, `+2`, `+1`, `0`), and regal Hand Over / Match Over scorecard.
- **Themes, Profile & Bilingual UI:** 3 built-in themes + 4-Color Suits mode + safe data-only JSON theme importer, local profile export/import & friend invites, English & Bangla (`বাংলা`), and installable offline PWA.

### Fixes & Reliability
- Prevented cards and turn indicators from appearing before the 3D riffle shuffle completes.
- Replaced blocking full-screen Redeal modals with smooth non-blocking auto-redeal toasts.
- Increased post-trick bot pause so trick-sweep animations play smoothly without being cut off.
- Verified strict state redaction so guests and bots never receive hidden hands or unrevealed trump.
