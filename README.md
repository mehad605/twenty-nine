# Twenty-Nine (29) — Card Game

Play the classic 4-player South Asian trick-taking card game **Twenty-Nine (29)** with friends on **Web** and **Android**—completely free, with **no accounts, no ads, and no tracking**.

**[Play Now in Your Browser (Web & Installable PWA)](https://mehad605.github.io/twenty-nine/)** · **[Download Android APK (Latest Release)](https://github.com/mehad605/twenty-nine/releases/latest)**

---

## Why You'll Enjoy It

- **Play Anywhere, Together:** Web browsers and Android phones join the exact same table.
- **No Sign-Up Required:** Open the app, pick a nickname and profile picture, and start playing immediately as a guest.
- **Smart Bots Fill Empty Seats:** Don't have 4 people right now? Play with 1, 2, or 3 friends and smart, non-cheating bots automatically fill the remaining seats (and cover disconnected players while holding their seat for rejoin).
- **Works Offline (No Internet Needed):**
  - Practice solo against bots anytime—even in Airplane Mode.
  - Play with 4 friends on the same Wi-Fi or phone hotspot with mobile data **off**.
- **Built-In Voice Chat:** Microphone is **off by default**. Mute everyone with one tap, mute individual players right beside their profile picture, or let the host disable voice for the entire table.
- **Local Themes & 4-Color Deck:** Switch between **Royal Gold & Obsidian**, **Kantha Crimson**, and **Kantha Moss**, or import your own data-only theme. Turn on **4-Color Suits** for colorblind-friendly play.
- **English & বাংলা:** Switch languages with one tap.

---

## How to Play With Friends

### 1. Online (Over the Internet)
1. One player taps **Create Online Table** and shares the **Room Code**, **Invite Link**, or **QR Code**.
2. Friends open the web app or Android APK, enter the room code (or open the link), pick their seat/team, and review the table rules.
3. The host taps **Start Match**.

### 2. Offline on Same Wi-Fi or Phone Hotspot (No Internet)
| Host Device | Guest Device(s) | How to Connect |
| :--- | :--- | :--- |
| **Android APK** | **Android APK(s)** | Automatic discovery — tap **Offline Wi-Fi / Hotspot → Scan Wi-Fi Rooms** |
| **Android APK or Web** | **Web Browser / Laptop / Android** | Tap **Host Offline (QR / Text Code)** and share the QR code or copy-paste the `T29-...` text code |

> **Tip for Web players offline:** Open the web link once while online so your browser caches the app (or tap **Install / Add to Home Screen**). On a hotspot, make sure AP/Client Isolation is off.

---

## Installing on Android

1. Download `twenty-nine-release.apk` from the **[Latest GitHub Release](https://github.com/mehad605/twenty-nine/releases/latest)**.
2. Tap the downloaded APK to install.
3. Because this app is distributed directly via GitHub Releases (not Google Play), Android may ask you to allow installing apps from your browser/files app once. See [Android Installation & Verification Notes](docs/ANDROID_RELEASE.md) for details on Google's 2026–2027 Android Developer Verification.

---

## Quick Game Rules (Pagat Reference)

- **Deck & Points:** 32 cards (`J=3`, `9=2`, `A=1`, `10=1`, `K/Q/8/7=0`) = 28 card points + **1 point for the last trick** = **29 total**.
- **Bidding & Hidden Trump:** 4 cards are dealt first. Players bid from **16+**. The highest bidder secretly chooses the trump suit, then the remaining 4 cards are dealt.
- **Revealing Trump:** You must follow suit. If you have no cards of the led suit, you may ask to **Reveal Trump**—and if you ask, you must play a trump if you hold one.
- **Pair (`K + Q` of Trump):** After trump is revealed and your team has won a trick, declaring Pair lowers bidders' target by 4 (or raises it by 4 if defenders hold it).
- **Double & Redouble:** Defenders can Double (`×2` match points); bidders can Redouble (`×4`).
- **Winning the Match:** First team to **+6** wins (or first to **−6** loses). All common house rules (direction, min bid, 7th-card trump, Single Hand, must-overtrump, redeals, turn timer) are configurable by the host before starting.

---

## Privacy & Safety

- **Zero ads, zero analytics, zero tracking, no real-money betting.**
- **Peer-to-Peer Notice:** Online tables connect devices directly using WebRTC, which can reveal your IP address to other players at your table.
- **Your Identity Stays on Your Device:** Clearing browser/app data resets your local ID and friends list—use **Profile & Friends → Backup / Restore Identity** to export a backup anytime.
- **Strict Mobile Networks:** If your mobile carrier blocks direct P2P connections, switch to Wi-Fi, use a shared hotspot, or add your own optional TURN relay under **Profile & Friends**.

---

## For Developers

Want to build from source, run the 5,200-match bot soak tests, create a custom theme, or contribute?
- [Developer Guide & Architecture](docs/DEVELOPMENT.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Theme Authoring Guide](docs/THEMES.md)
- [Android Signing & Verification Guide](docs/ANDROID_RELEASE.md)
- [Changelog](CHANGELOG.md) · [Security Policy](SECURITY.md) · [Licenses](LICENSES.md)
