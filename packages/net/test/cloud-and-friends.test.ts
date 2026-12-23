import { describe, expect, it } from 'vitest';
import {
  HostTableController,
  LocalBotsTransport,
  createDefaultProfile,
  createFriendCode,
  exportProfileJson,
  importProfileJson,
  normalizeFriendCodeInput,
  parseFriendCode,
  type TableControllerListener
} from '../src/index.js';

function createNoopListener(): TableControllerListener {
  return {
    onLobbyChange: () => {},
    onViewChange: () => {},
    onEmote: () => {},
    onNotice: () => {}
  };
}

describe('Friends, Profile & Cloud Code Parsing', () => {
  it('normalizes 8-char friend codes, hyphenated codes, and #addfriend= URLs', () => {
    expect(normalizeFriendCodeInput('abcd-efgh')).toBe('ABCD-EFGH');
    expect(normalizeFriendCodeInput('abcdefgh')).toBe('ABCD-EFGH');
    expect(normalizeFriendCodeInput('  ab23 9x7k ')).toBe('AB23-9X7K');
    expect(
      normalizeFriendCodeInput('https://mehad605.github.io/twenty-nine/#addfriend=PQ7R-8M2N')
    ).toBe('PQ7R-8M2N');
    expect(normalizeFriendCodeInput('short')).toBeNull();
    expect(normalizeFriendCodeInput('1234567890')).toBeNull();
  });

  it('generates deterministic XXXX-XXXX friend codes from a profile', () => {
    const profile = createDefaultProfile('Maruf');
    const c1 = createFriendCode(profile);
    const c2 = createFriendCode(profile);
    expect(c1).toBe(c2);
    expect(c1).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  it('parses short friend codes with full non-truncated pairSecret', () => {
    const parsed = parseFriendCode('ABCD-2345');
    expect(parsed).not.toBeNull();
    expect(parsed?.pairSecret).toBe('t29-friend-ABCD2345');
    expect(parseFriendCode('invalid!')).toBeNull();
  });

  it('round-trips profile backup & restore JSON cleanly', () => {
    const original = createDefaultProfile('TestPlayer');
    const json = exportProfileJson(original);
    const restored = importProfileJson(json);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.profile.identity.playerId).toBe(original.identity.playerId);
      expect(restored.profile.identity.nickname).toBe('TestPlayer');
      expect(restored.profile.sessionToken).toBe(original.sessionToken);
    }
    expect(importProfileJson('{bad json').ok).toBe(false);
  });
});

describe('Cross-Device Session Snapshot Handoff', () => {
  it('exports and restores an active bot match snapshot with identical state', () => {
    const p = createDefaultProfile('Host');
    const t1 = new LocalBotsTransport();
    const host1 = new HostTableController(t1, p.identity, createNoopListener(), { direction: 'CW' }, null, 5000);
    host1.startMatch();

    const snap = host1.exportSnapshot();
    expect(snap.match).not.toBeNull();
    expect(snap.rules.direction).toBe('CW');
    const originalCards = snap.match?.hand?.hands[0].map((c) => c.id);

    const t2 = new LocalBotsTransport();
    let restoredViewCards: string[] | undefined;
    const host2 = new HostTableController(
      t2,
      p.identity,
      {
        ...createNoopListener(),
        onViewChange: (v) => {
          restoredViewCards = v?.hand?.myCards.map((c) => c.id);
        }
      },
      {},
      null,
      5000
    );
    host2.restoreSnapshot(snap);

    expect(restoredViewCards).toEqual(originalCards);
    expect(host2.exportSnapshot().rules.direction).toBe('CW');

    host1.destroy();
    host2.destroy();
  });
});
