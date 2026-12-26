import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILTIN_THEMES, CARD_STYLE_OPTIONS, CLEAN_CLASSIC_THEME, DEFAULT_THEME, sanitizeThemeManifest } from '@twenty9/themes';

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
});
