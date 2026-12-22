<div align="center">

<img src="apps/web/public/icon-192.png" alt="Twenty-Nine (29) App Icon" width="108" height="108" />

# Twenty-Nine (29)

**The classic 4-player South Asian card game — playable on Web and Android, online or offline.**

Free forever · No accounts · No ads · No tracking

<br />

[![Play in Browser](https://img.shields.io/badge/Play_in_Browser-Web_%26_PWA-f0c038?style=for-the-badge&logo=googlechrome&logoColor=111217)](https://mehad605.github.io/twenty-nine/)
&nbsp;&nbsp;
[![Download Android APK](https://img.shields.io/badge/Download_for_Android-APK_(1.2_MB)-1a1d28?style=for-the-badge&logo=android&logoColor=f0c038)](https://github.com/mehad605/twenty-nine/releases/latest)

[![Latest Release](https://img.shields.io/github/v/release/mehad605/twenty-nine?style=flat-square&color=f0c038&labelColor=11131b)](https://github.com/mehad605/twenty-nine/releases/latest)
&nbsp;
[![License: MIT](https://img.shields.io/badge/License-MIT-1a1d28?style=flat-square&labelColor=11131b)](LICENSE)
&nbsp;
[![Languages](https://img.shields.io/badge/Language-English_%7C_%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE-1a1d28?style=flat-square&labelColor=11131b)](#highlights)

<br />

<img src="docs/media/gameplay.gif" alt="Twenty-Nine (29) Gameplay Preview — 3D Riffle Shuffle, Bidding, and Trick Play" width="840" />

</div>

---

## Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/home.png" alt="Home Screen" />
      <br /><sub><b>Home &amp; Quick Join</b></sub>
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

- **Web & Android Play Together:** Join the exact same table from any browser or Android phone.
- **No Sign-Up Needed:** Open the app, pick a nickname and portrait, and play immediately as a guest.
- **Smart Bots Fill Any Empty Seat:** Play solo or with 2–3 friends—card-counting bots fill the open seats and never peek at hidden cards.
- **Works Completely Offline:** Practice vs. bots in Airplane Mode, or play with 4 friends on the same Wi-Fi / phone hotspot with mobile data **off**.
- **Built-In Voice Chat:** Microphone starts **off by default**. Mute everyone or mute individual players right beside their profile picture, or disable voice for the whole table.
- **Local Themes & 4-Color Suits:** Switch between **Royal Gold & Obsidian**, **Kantha Crimson**, and **Kantha Moss**, turn on colorblind-friendly **4-Color Suits**, or import your own theme.
- **English & বাংলা:** Instant one-tap language switch.

---

## Playing With Friends

### Online (Over the Internet)
1. Tap **Create Online Table** and share the **Room Code**, **Link**, or **QR Code**.
2. Friends join from the web app or Android APK, pick their seat and team, and review the table rules.
3. Tap **Start Match** — if someone locks their phone or drops briefly, their seat stays reserved so they can rejoin mid-hand.

### Offline on Same Wi-Fi or Hotspot (No Internet)

| Host | Guests | How to Connect |
| :--- | :--- | :--- |
| **Android APK** | **Android APK(s)** | Automatic discovery — open **Offline Wi-Fi / Hotspot → Scan Wi-Fi Rooms** |
| **Android or Web** | **Laptop / Web / Android** | Tap **Host Offline (QR / Text Code)** and share the QR code or copy-paste the `T29-...` code |

> **Tip:** To play offline in a browser, open the [Web App](https://mehad605.github.io/twenty-nine/) once while online so it caches itself (or tap **Install / Add to Home Screen**).

---

## Installing on Android

1. Tap **[Download for Android (APK)](https://github.com/mehad605/twenty-nine/releases/latest)** and download `twenty-nine-v1.0.0.apk`.
2. Open the downloaded file to install.
3. Because the APK is published directly on GitHub Releases (not Google Play), Android may prompt once to allow installing from your browser/files app. See [Android Installation & Verification Notes](docs/ANDROID_RELEASE.md) for details.

---

## Quick Rules (Pagat Reference)

- **32 Cards · 29 Points:** `J = 3`, `9 = 2`, `A = 1`, `10 = 1`, `K / Q / 8 / 7 = 0` (28 card points + **1 point for the last trick**).
- **Deal & Bidding:** 4 cards dealt first; players bid from **16+**. Highest bidder secretly chooses trump, then the remaining 4 cards are dealt.
- **Revealing Trump:** Follow suit if able. When void in the led suit, you may ask to **Reveal Trump** (if you ask, you must play a trump if you hold one).
- **Pair (`K + Q` of Trump):** After trump is revealed and your team wins a trick, declaring Pair shifts the target by **±4**.
- **Double & Redouble:** Defenders may Double (`×2` match points); bidders may Redouble (`×4`). First team to **+6** wins (or **−6** loses).
- **House Rules:** Direction, min bid, 7th-card trump, Single Hand, must-overtrump, redeals, turn timer, and voice are all configurable by the host before starting.

---

## Privacy & Safety

- **Zero ads, zero analytics, zero tracking, and no real-money betting.**
- **Peer-to-Peer Notice:** Online tables connect devices directly over WebRTC, which can reveal your IP address to other players at your table.
- **Local Identity Backup:** Export and import your profile & friends list anytime under **Profile & Friends**.
- **Strict Mobile Networks:** If carrier NAT blocks direct P2P, switch to Wi-Fi/hotspot or enter an optional TURN server in **Profile & Friends**.

---

<div align="center">
  <sub>
    <b>Developer Resources:</b>
    <a href="docs/DEVELOPMENT.md">Developer Guide</a> ·
    <a href="CONTRIBUTING.md">Contributing</a> ·
    <a href="docs/THEMES.md">Theme Guide</a> ·
    <a href="docs/ANDROID_RELEASE.md">Android Signing</a> ·
    <a href="CHANGELOG.md">Changelog</a> ·
    <a href="SECURITY.md">Security</a> ·
    <a href="LICENSES.md">Licenses</a>
  </sub>
</div>
