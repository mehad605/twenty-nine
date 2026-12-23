<div align="center">

<img src="apps/web/public/icon-192.png" alt="Twenty-Nine (29) App Icon" width="108" height="108" />

# Twenty-Nine (29)

**The classic 4-player South Asian card game — playable on Web and Android, online (even on 2G) or local Wi-Fi.**

Free forever · Optional synced accounts · No ads · No tracking

<br />

[![Play in Browser](https://img.shields.io/badge/Play_in_Browser-Web_%26_PWA-f0c038?style=for-the-badge&logo=googlechrome&logoColor=111217)](https://mehad605.github.io/twenty-nine/)
&nbsp;&nbsp;
[![Download Android APK](https://img.shields.io/badge/Download_for_Android-APK_(1.9_MB)-1a1d28?style=for-the-badge&logo=android&logoColor=f0c038)](https://github.com/mehad605/twenty-nine/releases/latest)

[![Latest Release](https://img.shields.io/github/v/release/mehad605/twenty-nine?style=flat-square&color=f0c038&labelColor=11131b)](https://github.com/mehad605/twenty-nine/releases/latest)
&nbsp;
[![License: MIT](https://img.shields.io/badge/License-MIT-1a1d28?style=flat-square&labelColor=11131b)](LICENSE)
&nbsp;
[![Languages](https://img.shields.io/badge/Language-English_%7C_%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE-1a1d28?style=flat-square&labelColor=11131b)](#highlights)

<br />

<img src="docs/media/gameplay.gif" alt="Twenty-Nine (29) Gameplay Preview — Riffle Shuffle, Bidding, and Trick Play" width="760" />
<br />
<sub>Recorded in landscape on Android · <a href="docs/media/gameplay.mp4">Watch full 30fps HD MP4</a></sub>

</div>

---

## Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/home.png" alt="Home Screen" />
      <br /><sub><b>Redesigned Home &amp; Quick Join</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/bidding.png" alt="Live Auction Board" />
      <br /><sub><b>Live Bidding &amp; Auction Board</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/gameplay.png" alt="Active Trick Play" />
      <br /><sub><b>Trick Play &amp; Matte-Black Cards</b></sub>
    </td>
  </tr>
</table>

---

## Highlights

- **Web & Android Play Together:** Join the exact same online table from any browser or Android phone—even across continents and on **2G mobile networks**.
- **Play Instantly or Sync Across Devices:** Jump straight in as a guest (photo, animated GIF, or camera avatar), or sign in with **Google or Email** to keep your profile, friends, themes, and active games synced live between Android and Web.
- **Friends with Live Online Presence & Lobby Invites:** Add friends via a short 8-character Friend Code (`XXXX-XXXX`), QR scan, or `#addfriend=` link—see live **Online / In Lobby / In Game** status, invite online friends directly from the Online Room lobby, and accept or decline invites in one tap.
- **Integrated QR Scanner:** Scan room or friend QR codes with your live camera **or** pick a QR screenshot from your files on both Android and Web.
- **Smart Bots & Seamless Rejoin:** Card-counting bots fill empty seats (and immediately cover any player who disconnects), while every human player's seat/team stays strictly reserved so they can rejoin mid-hand with the room code.
- **Ready-Up & Automatic Host Handover:** All players ready up for the next hand (or Host taps **Deal Now**). If the host leaves or goes idle for 30s, host control transfers smoothly without losing the match score.
- **2G-Optimized Voice Chat:** Mono 16 kHz / 12 kbps Opus voice—mic starts **off** by default, with live mic status & per-player mute controls on every seat.
- **Shareable Custom Skins & Themes:** Includes **Royal Gold & Obsidian**, **Kantha Crimson**, **Kantha Moss**, and **Slayer Corps (Anime)**—plus a Custom Skin Studio to upload your own card backs, table backgrounds, and `K/Q/J/A` character art and share them via `T29SKIN-...` codes or `.json` files.
- **Portrait & Landscape + English & বাংলা:** Dedicated isolated layouts for both orientations, immersive fullscreen on Android, and instant language switching in **Settings**.

---

## Playing With Friends

### Online (Anywhere in the World)
1. Tap **Host Table → Online Table (Anywhere)** to generate a collision-proof Room Code (e.g. `ROYAL-7K9M`), link, and QR code.
2. Friends on **Android or Web** tap **Join Table**, enter the code or tap **Scan Room QR** (camera or picture), and pick their seat/team.
3. Tap the **QR icon** in the top-right during a match anytime to view or copy the room code again.

### Local Wi-Fi / Hotspot (Android — No Internet Needed)
1. Connect all Android phones to the same Wi-Fi or one phone's mobile hotspot.
2. Host taps **Host Table → Local Wi-Fi Table (Same Room)**.
3. Friends tap **Join Table → Scan Nearby Tables** and join in 1 tap.

---

## Frequently Asked Questions (FAQ)

<details>
<summary><b>Can friends in different countries (e.g., Bangladesh, USA, Malaysia, Nepal) play together?</b></summary>
<br />
Yes! Online tables use global serverless relays (MQTT → Nostr → BitTorrent) and work worldwide—even across continents (~250 ms latency is completely unnoticeable in a turn-based card game) and on 2G networks.
</details>

<details>
<summary><b>Why can't one of my friends connect on mobile data? How do we fix it?</b></summary>
<br />
Because Twenty-Nine is 100% free and serverless, it uses free public STUN servers by default. Roughly 80–85% of networks connect directly, but some strict carrier CGNAT mobile networks or office/university firewalls block direct P2P hole-punching.<br /><br />
<b>How to fix it:</b>
<ul>
  <li>Have the blocked player switch to Wi-Fi (or a different carrier/hotspot), <b>or</b></li>
  <li>Add a free/custom TURN relay (e.g. Metered.ca or Cloudflare Calls free tier) in <b>⚙ Settings → Network Relay (TURN)</b>.</li>
</ul>
</details>

<details>
<summary><b>Why is Local Wi-Fi (no internet) only available on Android and not the Web version?</b></summary>
<br />
Web browsers loaded over HTTPS are blocked by browser security rules from scanning local Wi-Fi networks (no UDP/mDNS) and from connecting to unencrypted local IPs. The Android APK uses a native Wi-Fi plugin for 1-tap offline play. To play Android ↔ Web together, simply use <b>Online Table</b>.
</details>

<details>
<summary><b>Can two tables accidentally get the same Room Code?</b></summary>
<br />
No—online room codes use a collision-proof <code>WORD-XXXX</code> format with over <b>10.4 million</b> combinations (plus optional room locking), so simultaneous games won't collide.
</details>

<details>
<summary><b>What happens if a player or the Host disconnects mid-game?</b></summary>
<br />
<ul>
  <li><b>Any player disconnects:</b> A smart bot immediately takes over their turns so the game never stalls, while their exact seat and team stay reserved. They can rejoin anytime by entering the Room Code.</li>
  <li><b>Host leaves or goes idle (30s):</b> Host control hands over to another connected player on the same Room Code so the match continues seamlessly with the same score.</li>
</ul>
</details>

<details>
<summary><b>Why did the game suddenly reshuffle right after dealing?</b></summary>
<br />
That's an authentic 29 auto-redeal rule! A prominent <b>Redeal</b> banner explains why—such as a 0-point initial 4-card hand, all 4 Jacks in one hand, the bidder having zero trump cards, or everyone passing. Hosts can toggle these house rules in the Lobby before starting.
</details>

<details>
<summary><b>How do I backup my profile, avatar, and friends list?</b></summary>
<br />
Open <b>⚙ Settings → Backup &amp; Restore</b> to download a <code>twenty9-backup-YYYY-MM-DD.json</code> file, and pick that file anytime to restore on a new phone or browser.
</details>

---

## Quick Rules (Pagat Reference)

- **32 Cards · 29 Points:** `J = 3`, `9 = 2`, `A = 1`, `10 = 1`, `K / Q / 8 / 7 = 0` (28 card points + **1 point for the last trick**).
- **Deal & Bidding:** 4 cards dealt first; players bid from **16+**. Highest bidder secretly chooses trump, then the remaining 4 cards are dealt.
- **Revealing Trump:** Follow suit if able. When void in the led suit, you may ask to **Reveal Trump** (if you ask, you must play a trump if you hold one).
- **Pair (`K + Q` of Trump):** After trump is revealed and your team wins a trick, declaring Pair shifts the target by **±4**.
- **Double & Redouble:** Defenders may Double (`×2` match points); bidders may Redouble (`×4`). First team to **+6** wins (or **−6** loses).

---

## Privacy & Safety

- **Zero ads, zero analytics, zero tracking, and no real-money betting.**
- **Peer-to-Peer Notice:** Online tables connect devices directly over WebRTC, which can reveal your IP address to other players at your table.

---

<div align="center">
  <sub>
    <b>Developer Resources:</b>
    <a href="docs/ARCHITECTURE.md">Architecture &amp; Tech Stack</a> ·
    <a href="AGENTS.md">Contributor &amp; Agent Guidelines</a> ·
    <a href="docs/DEVELOPMENT.md">Developer Guide</a> ·
    <a href="docs/THEMES.md">Theme Guide</a> ·
    <a href="docs/ANDROID_RELEASE.md">Android Signing</a> ·
    <a href="CHANGELOG.md">Changelog</a> ·
    <a href="SECURITY.md">Security</a> ·
    <a href="LICENSES.md">Licenses</a>
  </sub>
</div>
