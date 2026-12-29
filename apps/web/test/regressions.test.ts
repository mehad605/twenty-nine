import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILTIN_THEMES, CARD_STYLE_OPTIONS, CLEAN_CLASSIC_THEME, DEFAULT_THEME, sanitizeThemeManifest } from '@twenty9/themes';
import {
  RIFFLE_CARD_COUNT,
  RIFFLE_DURATION_MS,
  computeCardPose,
  getRifflePhase
} from '../src/components/ShuffleDeck.js';

const ROOT = resolve(__dirname, '../../..');
const read = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

describe('Web & Android Critical Regression Guards', () => {
  it('keeps CW/CCW left and right seat mapping geometrically accurate in TableView', () => {
    const src = read('apps/web/src/components/TableView.tsx');
    expect(src).toContain('const leftSeat = ((view.seat + 1) % 4) as Seat;');
    expect(src).toContain('const rightSeat = ((view.seat + 3) % 4) as Seat;');
    expect(src).toContain('seatOrderFrom(nextSeat(hand.dealer, view.rules.direction), view.rules.direction)');
  });

  it('keeps turn timer in its dedicated non-wrapping .k-timer-slot container', () => {
    const src = read('apps/web/src/components/TableView.tsx');
    const css = read('apps/web/src/styles.css');
    expect(src).toContain('class="k-timer-slot"');
    expect(css).toContain('.k-timer-slot {');
    expect(css).toContain('min-width: 34px;');
  });

  it('prevents stale Service Worker caching on Android APK & Web PWA updates', () => {
    const viteCfg = read('apps/web/vite.config.ts');
    const mainTsx = read('apps/web/src/main.tsx');
    const mainJava = read('apps/web/android/app/src/main/java/io/github/mehad605/twenty9/MainActivity.java');

    expect(viteCfg).toContain('injectRegister: false');
    expect(viteCfg).toContain('skipWaiting: true');
    expect(viteCfg).toContain('clientsClaim: true');
    expect(mainTsx).toContain('isNativeCapacitor');
    expect(mainTsx).toContain("addEventListener('controllerchange'");
    expect(mainJava).toContain('clearStaleWebViewCacheOnUpgrade');
  });

  it('supports Android Google OAuth deep-link callback (twenty9://auth/callback)', () => {
    const manifest = read('apps/web/android/app/src/main/AndroidManifest.xml');
    const mainJava = read('apps/web/android/app/src/main/java/io/github/mehad605/twenty9/MainActivity.java');
    const pluginJava = read('apps/web/android/app/src/main/java/io/github/mehad605/twenty9/LanTablePlugin.java');

    expect(manifest).toContain('android:scheme="twenty9"');
    expect(manifest).toContain('android:host="auth"');
    expect(mainJava).toContain('__twenty9HandleOAuthCallback');
    expect(pluginJava).toContain('public void openExternalUrl');
  });

  it('configures Android 13+ Material You monochrome themed launcher icon', () => {
    const ic = read('apps/web/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml');
    const icRound = read('apps/web/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml');
    const monoPath = resolve(ROOT, 'apps/web/android/app/src/main/res/drawable/ic_launcher_monochrome.xml');

    expect(ic).toContain('<monochrome android:drawable="@drawable/ic_launcher_monochrome"');
    expect(icRound).toContain('<monochrome android:drawable="@drawable/ic_launcher_monochrome"');
    expect(existsSync(monoPath)).toBe(true);
    const monoXml = readFileSync(monoPath, 'utf8');
    expect(monoXml).toContain('android:viewportWidth="108"');
    expect(monoXml).toContain('android:viewportHeight="108"');
  });

  it('supports deterministic Gradle versionName and versionCode injection for Obtainium', () => {
    const gradle = read('apps/web/android/app/build.gradle');
    expect(gradle).toContain("project.hasProperty('appVersionCode')");
    expect(gradle).toContain("project.hasProperty('appVersionName')");
  });

  it('keeps the Home screen clean without the removed P2P privacy footnote', () => {
    const app = read('apps/web/src/App.tsx');
    expect(app).not.toContain('class="privacy-footnote"');
  });

  it('uses full non-truncated friend topic IDs in trysteroTransport', () => {
    const net = read('packages/net/src/trysteroTransport.ts');
    expect(net).toContain('`friend-${pairSecret}`');
    expect(net).not.toContain('pairSecret.slice(0, 12)');
  });

  it('blocks CSS url() breakout injection in custom theme image URIs', () => {
    const malicious = {
      id: 'bad-skin',
      name: 'Malicious',
      assets: {
        tableBgImage: 'https://evil.example/bg.png"); background: red; /*',
        cardBackImage: 'javascript:alert(1)'
      }
    };
    const res = sanitizeThemeManifest(malicious, CLEAN_CLASSIC_THEME);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.theme.assets).toBeUndefined();
    }
  });

  it('restricts Android LanTablePlugin.openExternalUrl strictly to https:// URLs', () => {
    const pluginJava = read('apps/web/android/app/src/main/java/io/github/mehad605/twenty9/LanTablePlugin.java');
    expect(pluginJava).toContain('!url.startsWith("https://")');
  });

  it('preserves full hyphenated room codes and replayable peerJoined in Android Local Wi-Fi', () => {
    const pluginJava = read('apps/web/android/app/src/main/java/io/github/mehad605/twenty9/LanTablePlugin.java');
    const lanTs = read('packages/net/src/lanTransport.ts');
    expect(pluginJava).toContain('info.setAttribute("room", safeRoom)');
    expect(pluginJava).toContain('sock.setTcpNoDelay(true)');
    expect(pluginJava).toContain('new InetSocketAddress(hostIp, port), 5000');
    expect(lanTs).toContain('private connectedPeers = new Set<string>()');
    expect(lanTs).toContain('for (const peerId of this.connectedPeers)');
  });

  it('ships universal AI & contributor onboarding guardrails', () => {
    for (const rel of [
      'AGENTS.md',
      'CLAUDE.md',
      'CONTRIBUTING.md',
      '.github/PULL_REQUEST_TEMPLATE.md',
      '.github/copilot-instructions.md',
      '.cursor/rules/twenty-nine.mdc'
    ]) {
      expect(existsSync(resolve(ROOT, rel))).toBe(true);
    }
  });

  it('ships the 5 curated themes with Arcade Pop 29 as default and 5 mix-and-match card styles', () => {
    expect(DEFAULT_THEME.id).toBe('arcade-pop');
    expect(BUILTIN_THEMES.map((t) => t.id)).toEqual([
      'arcade-pop',
      'synthwave',
      'horology-brass',
      'monsoon',
      'risograph'
    ]);
    expect(CARD_STYLE_OPTIONS.map((c) => c.id)).toEqual([
      'arcade-pop',
      'synthwave',
      'horology-brass',
      'monsoon',
      'risograph'
    ]);

    const custom = sanitizeThemeManifest(
      {
        id: 'mix-match-test',
        name: 'Arcade Riso Mix',
        styleVariant: 'arcade-pop',
        cardStyle: 'risograph',
        colors: { accent: '#FF6B2C' }
      },
      DEFAULT_THEME
    );
    expect(custom.ok).toBe(true);
    if (custom.ok) {
      expect(custom.theme.styleVariant).toBe('arcade-pop');
      expect(custom.theme.cardStyle).toBe('risograph');
    }
  });

  it('includes the universal chronograph clock-table timer bezel, clean hero card fan, and foley SFX', () => {
    const tableSrc = read('apps/web/src/components/TableView.tsx');
    const cardSrc = read('apps/web/src/components/CardView.tsx');
    const audioSrc = read('apps/web/src/audioFx.ts');

    expect(tableSrc).toContain('AvatarTimerRing');
    expect(tableSrc).toContain('arena-table-oval');
    expect(tableSrc).toContain('requestAnimationFrame(frame)');
    expect(tableSrc).toContain('Math.ceil(totalSeconds * 0.25)');
    expect(cardSrc).toContain('HeroCardFan');
    expect(cardSrc).not.toContain('J=3');
    expect(audioSrc).toContain('export function playRiffleShuffle');
    expect(audioSrc).toContain('export function playCardDeal');
    for (const sfx of [
      'apps/web/public/sfx/card-shuffle.mp3',
      'apps/web/public/sfx/card-deal-1.mp3',
      'apps/web/public/sfx/card-place.mp3',
      'apps/web/public/sfx/card-sweep.mp3',
      'apps/web/public/sfx/card-fan.mp3'
    ]) {
      expect(existsSync(resolve(ROOT, sfx))).toBe(true);
    }
    const lobbySrc = read('apps/web/src/components/LobbyView.tsx');
    const appSrc = read('apps/web/src/App.tsx');
    const avatarsSrc = read('apps/web/src/components/Avatars.tsx');
    expect(lobbySrc).toContain('onToggleMic');
    expect(lobbySrc).toContain('onToggleMasterMute');
    expect(lobbySrc).toContain('lobby-av-audio');
    expect(appSrc).toContain('voiceState={voiceState}');
    expect(appSrc).toContain("window.addEventListener('popstate'");
    expect(appSrc).toContain('window.history.pushState');
    expect(avatarsSrc).toContain('const EMBLEMS');
  });

  it('keeps ProfileModal compact top-to-bottom with always-visible default symbols and Upload Photo / Capture', () => {
    const modalsSrc = read('apps/web/src/components/Modals.tsx');
    const cssSrc = read('apps/web/src/styles.css');

    // No hidden avatar sheet toggle — default symbols are always visible
    expect(modalsSrc).not.toContain('Symbols / Photo / GIF');
    expect(modalsSrc).not.toContain('Hide Avatars');
    expect(modalsSrc).toContain('profile-emblem-tray');
    expect(modalsSrc).toContain('Upload Photo');
    expect(modalsSrc).toContain('Capture');
    expect(modalsSrc).toContain('capture="user"');

    // Equal-height avatar + right controls, compact vertical layout, and clean .row-between alignment
    expect(cssSrc).toContain('.profile-avatar-frame');
    expect(cssSrc).toContain('.profile-identity-controls');
    expect(cssSrc).toContain('.row-between {');
    expect(cssSrc).not.toContain('border: 1px dashed var(--t-table-border)');
    // Friend code pill spans 100% width with consistent 10px inner radius matching QR & Copy/Share buttons
    expect(cssSrc).not.toContain('width: 178px;');
    expect(cssSrc).toContain('.home-qr-strip .profile-action-pair .btn {\n  border-radius: 10px;');
  });

  it('runs authentic 32-card 5-phase tabletop riffle shuffle with curved flex, bridge arch, and bottom-up waterfall', () => {
    expect(RIFFLE_CARD_COUNT).toBe(32);
    expect(RIFFLE_DURATION_MS).toBeGreaterThanOrEqual(1500);

    // Phase progression
    expect(getRifflePhase(0)).toBe('stack');
    expect(getRifflePhase(200)).toBe('split');
    expect(getRifflePhase(600)).toBe('riffle');
    expect(getRifflePhase(1050)).toBe('bridge');
    expect(getRifflePhase(1380)).toBe('waterfall');
    expect(getRifflePhase(1750)).toBe('square');

    // Stack: centered deck
    const stackBottom = computeCardPose(0, 20);
    const stackTop = computeCardPose(31, 20);
    expect(stackBottom.x).toBe(0);
    expect(stackTop.x).toBe(0);
    expect(stackTop.y).toBeGreaterThan(stackBottom.y);

    // Split: two cleanly separated left/right packets
    const splitLeft = computeCardPose(0, 355);
    const splitRight = computeCardPose(1, 355);
    expect(splitLeft.x).toBeLessThan(-50);
    expect(splitRight.x).toBeGreaterThan(50);

    // Riffle: waiting upper cards curl inward while bottom cards interleave
    const riffleBottom = computeCardPose(0, 620);
    const riffleTop = computeCardPose(31, 620);
    expect(Math.abs(riffleBottom.x)).toBeLessThan(Math.abs(riffleTop.x));
    expect(riffleTop.innerCurl).toBeGreaterThan(10);

    // Bridge: cards bow into convex rainbow arch
    const bridgeMid = computeCardPose(16, 1175);
    expect(bridgeMid.bridgeAmount).toBeGreaterThan(0.95);

    // Waterfall: bottom card snaps flat to center while top card stays arched above it
    const wfBottom = computeCardPose(0, 1340);
    const wfTop = computeCardPose(31, 1340);
    expect(wfBottom.x).toBe(0);
    expect(wfBottom.bridgeAmount).toBe(0);
    expect(wfTop.bridgeAmount).toBe(1);
    expect(Math.abs(wfTop.x)).toBeGreaterThan(15);

    // Square-up: all cards cleanly aligned at center with zero curvature
    for (let i = 0; i < RIFFLE_CARD_COUNT; i++) {
      const endPose = computeCardPose(i, RIFFLE_DURATION_MS);
      expect(endPose.x).toBe(0);
      expect(endPose.bridgeAmount).toBe(0);
      expect(endPose.innerCurl).toBe(0);
    }

    // Theme-aware wiring & zero-music foley integration
    const tableSrc = read('apps/web/src/components/TableView.tsx');
    const shuffleSrc = read('apps/web/src/components/ShuffleDeck.tsx');
    const cssSrc = read('apps/web/src/styles.css');
    expect(tableSrc).toContain('theme={theme}');
    expect(tableSrc).toContain('cardStyle={cardStyle}');
    expect(shuffleSrc).toContain('playRiffleShuffle(');
    expect(shuffleSrc).toContain('prefers-reduced-motion: reduce');
    expect(cssSrc).toContain('.riffle-canvas');
  });

  it('defaults SFX to off with in-game toggle, persists host rules, aligns toggles, and applies Android layout fixes', () => {
    const appSrc = read('apps/web/src/App.tsx');
    const mainSrc = read('apps/web/src/main.tsx');
    const tableSrc = read('apps/web/src/components/TableView.tsx');
    const lobbySrc = read('apps/web/src/components/LobbyView.tsx');
    const cssSrc = read('apps/web/src/styles.css');

    // Sound effects default to OFF until user toggles them on
    expect(appSrc).toContain('soundOn: false');
    expect(appSrc).toContain('soundUserSet');
    expect(tableSrc).toContain('is-sound-on');
    expect(tableSrc).toContain('is-sound-off');

    // Host rules persist across bot and online/local games
    expect(appSrc).toContain("const SAVED_RULES_KEY = 'twenty9.savedRules.v1'");
    expect(appSrc).toContain('loadSavedRules()');
    expect(appSrc).toContain('saveSavedRules(partial)');

    // Collapsible rules (expanded for host, collapsed for guests)
    expect(lobbySrc).toContain('useState<boolean>(isHost)');
    expect(lobbySrc).toContain('lobby-rules-toggle');

    // Centered toggle switch knob on every theme
    expect(cssSrc).toContain('transform: translate(0, -50%)');
    expect(cssSrc).toContain('transform: translate(20px, -50%)');

    // Android platform tag & Android-only header/lobby/table/landscape result-card fixes
    expect(mainSrc).toContain("dataset.platform = isNativeCapacitor ? 'android' : 'web'");
    expect(cssSrc).toContain(':root[data-platform="android"] .top-app-bar');
    expect(cssSrc).toContain(':root[data-platform="android"] .lobby-invite-banner');
    expect(cssSrc).toContain(':root[data-platform="android"] .lobby-teams-col');
    expect(cssSrc).toContain('max-height: calc(100dvh - 16px)');

    // Android-first compact Home hierarchy (Play CTAs front & center; Profile in top-right icon)
    expect(cssSrc).toContain(':root[data-platform="android"] .profile-hero-card');
    expect(cssSrc).toContain(':root[data-platform="android"] .home-hero-banner');

    // Searchable & scrollable Friends list (200+ friends support) + compact Add Friends modal + inline Home Friends with Active/In Game/Offline legend & fast BarcodeDetector QR scanner
    const modalsSrc = read('apps/web/src/components/Modals.tsx');
    const qrSrc = read('apps/web/src/components/QrScannerModal.tsx');
    expect(modalsSrc).toContain('Add Friends');
    expect(modalsSrc).toContain('modal-card-compact');
    expect(appSrc).toContain('home-friends-list');
    expect(appSrc).toContain('friends-search-toggle');
    expect(appSrc).toContain('friends-legend-bar');
    expect(appSrc).toContain('friend-status-pill');
    expect(appSrc).toContain('tile-lan-host');
    expect(appSrc).toContain('tile-lan-join');
    expect(appSrc).toContain('Join Local Table');
    expect(qrSrc).toContain('BarcodeDetector');
    expect(qrSrc).toContain("focusMode: 'continuous'");
    expect(lobbySrc).toContain('Search online friends');
    expect(lobbySrc).toContain('friends-search-toggle');
    expect(cssSrc).toContain('.home-friends-list');
    expect(cssSrc).toContain('.friends-search-toggle');

    // 4th (last) card played in a trick resolves synchronously during render so cards 1-3 never unmount/re-animate,
    // and dismissedTrickKey prevents the completed trick from re-appearing after the sweep ends
    expect(tableSrc).toContain('const justCompletedTrick =');
    expect(tableSrc).toContain('resolvingTrick ?? justCompletedTrick');
    expect(tableSrc).toContain('clearTrickTimers()');
    expect(tableSrc).toContain('lastCompletedKey !== dismissedTrickKey');
    expect(tableSrc).toContain('setDismissedTrickKey(trickKey)');

    // Mutual friend requests: scanning QR never bypasses acceptance (stale friendship links are blocked by pending requests)
    const cloudSrc = read('packages/net/src/cloud.ts');
    expect(cloudSrc).toContain("export const FRIEND_REQUEST_ROOM_CODE = '__FRIEND_REQ__'");
    expect(cloudSrc).toContain('async respondToFriendRequest(');
    expect(cloudSrc).toContain('async refreshFriendRequests(');
    expect(cloudSrc).toContain('const mutualLinks = outLinks.filter');
    expect(cloudSrc).toContain('!pendingPeerIds.has(String(l.friend_id))');
    expect(cloudSrc).toContain('if (hasIncomingPending)');
    expect(appSrc).toContain('top-notif-btn');
    expect(appSrc).toContain('notif-count-badge');
    expect(appSrc).toContain('<NotificationsModal');
    expect(modalsSrc).toContain('export function NotificationsModal(');
    expect(modalsSrc).toContain('Accept');
    expect(modalsSrc).toContain('Reject');

    // Same-room invite protection: seated players cannot be invited to their own room and accepting same-room invite never crashes
    expect(appSrc).toContain('is already in this room.');
    expect(appSrc).toContain('You are already in table');
    expect(lobbySrc).toContain('!seatedPlayerIds.has(f.playerId)');

    // Automatic host migration works both in-lobby and mid-game with instant synchronous in-place promotion
    const sessionSrc = read('packages/net/src/session.ts');
    expect(sessionSrc).toContain('this.assignedSeat = mySeatEntry.seat');
    expect(sessionSrc).toContain('restoredLobby?: LobbySnapshot | null');
    expect(sessionSrc).toContain('migrationGraceUntilMs');
    expect(sessionSrc).toContain('detach(): void');
    expect(appSrc).toContain('guestCtrlRef.current?.detach()');
    expect(appSrc).toContain('if (restoredCheckpoint) {\n        host.startMatch();\n      }');

    // Redesigned unified Lobby card: 3-column header (Open/Full | Centered Code | Leave), centered QR + Copy, online-only Friends with + Add & Search icon
    expect(lobbySrc).not.toContain('class="lobby-topbar"');
    expect(lobbySrc).not.toContain('+ Find Friends');
    expect(lobbySrc).not.toContain('Invite Friends');
    expect(lobbySrc).toContain('lobby-card-topbar');
    expect(lobbySrc).toContain('lobby-card-top-left');
    expect(lobbySrc).toContain('lobby-card-top-right');
    expect(lobbySrc).toContain('isRoomFull');

    // "Your turn" news bar stays cleanly visible above raised playable cards
    expect(cssSrc).toContain('padding-top: 22px;');

    // Invite toast uses theme surface contrast, joining shows spinner, side-by-side lobby QR actions, prominent rules chevron
    expect(appSrc).toContain('setCreatingTableMsg(`Joining ${code}...`)');
    expect(lobbySrc).toContain('lobby-rules-chevron-btn');
    expect(lobbySrc).toContain('lobby-qr-actions');
    expect(cssSrc).toContain('.invite-toast {\n  position: fixed;');
    expect(cssSrc).toContain('background: var(--t-surface);');

    // Never softlock on stale "Waiting for host..." overlay: Cancel button, 12s timeout, Back dismissal, and stale host-session cleanup
    expect(appSrc).toContain('loading-cancel-btn');
    expect(appSrc).toContain('joinTimeoutRef.current = setTimeout(');
    expect(appSrc).toContain('onJoinRejected: (detail) =>');
    expect(appSrc).toContain('if (creatingTableMsg) {\n        cleanupSession(true);\n        return true;');
    expect(cloudSrc).toContain("const isStaleHostRoom = data.mode === 'online' && data.role === 'host'");
    expect(sessionSrc).toContain('this.listener.onJoinRejected?.(msg.detail)');
  });

  it('uses unified vertical lobby layout (centered QR -> Friends below -> Teams -> Rules), unhurried trick pacing, three-dot friend menu, and prevents random kicks', () => {
    const cssSrc = read('apps/web/src/styles.css');
    const tableSrc = read('apps/web/src/components/TableView.tsx');
    const appSrc = read('apps/web/src/App.tsx');

    // Web lobby matches Android's clean vertical hierarchy: single-column centered QR + Friends below -> Teams -> Rules -> Start CTA
    expect(cssSrc).toContain('.lobby-two-col {\n  display: contents;\n}');
    expect(cssSrc).toContain('.lobby-invite-banner {\n  order: 1;\n  display: grid;\n  grid-template-columns: 1fr;');
    expect(cssSrc).toContain('.lobby-invite-friends-col {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  border-top: 1px solid var(--t-border);');
    expect(cssSrc).toContain('.lobby-teams-col {\n  order: 2;');
    expect(cssSrc).toContain('.lobby-rules-panel {\n  order: 3;');
    expect(cssSrc).toContain('.lobby-start-row {\n  order: 4;');
    expect(cssSrc).toContain('.lobby-rules-panel.is-collapsed {\n  gap: 0;\n  padding: 14px 18px;\n}');

    // Unhurried trick resolution + sweep animation completes before HAND_OVER / MATCH_OVER scorecard appears
    expect(tableSrc).toContain("(hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') &&\n        !isShowingResolved &&");
    expect(tableSrc).toContain('scheduleTrick(() => setSweeping(true), 1200);');
    expect(tableSrc).toContain('isEndingHand ? 2320 : 2180');

    // Friends list hides Unfriend behind a three-dot menu (never a direct ✕ remove button)
    expect(appSrc).toContain('friend-menu-trigger');
    expect(appSrc).toContain('friend-row-menu');
    expect(appSrc).toContain('Unfriend');
    expect(appSrc).not.toContain('friend-remove-btn');

    // Seated players are protected from stray join rejections, remote cloud-sync yanks, and accidental single back-swipes
    expect(appSrc).toContain('if (!lobbyRef.current) {\n        cleanupSession(true);\n      }');
    expect(appSrc).toContain('Press back again to leave table');

    // Side seats (#s1, #s3): vertically centered with consistent min-height on web & Android, and wider web table clearance
    expect(cssSrc).toContain('#s3 { left: max(24px, calc(50% - 525px)); }');
    expect(cssSrc).toContain('#s1 { right: max(24px, calc(50% - 525px)); }');
    expect(cssSrc).toContain('min-height: 102px;');
    expect(cssSrc).toContain('min-height: 118px;');
    expect(cssSrc).toContain('min-height: 76px;');

    // Android bottom hand (#H): bottom padding absorbs downward fan arc so cards never cover .self-center-bar
    expect(cssSrc).toContain(':root[data-platform="android"] #H {\n  padding-bottom: 18px;\n}');
    expect(cssSrc).toContain('padding-bottom: 16px;');

    // Settings modal exposes Sound Effects toggle synced with prefs.soundOn & soundUserSet, and ShuffleDeck plays synced 1.0x riffle+bridge SFX
    const modalsSrc = read('apps/web/src/components/Modals.tsx');
    const shuffleSrc = read('apps/web/src/components/ShuffleDeck.tsx');
    expect(modalsSrc).toContain('Sound Effects');
    expect(modalsSrc).toContain('onToggleSound');
    expect(appSrc).toContain('soundOn={prefs.soundOn}');
    expect(shuffleSrc).toContain('export const RIFFLE_SFX_OFFSET_MS = 360;');
    expect(shuffleSrc).toContain('playRiffleShuffle(soundOn, reducedMotion ? 1.5 : 1.0);');
  });
});
