# Changelog

All notable changes to this project are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
