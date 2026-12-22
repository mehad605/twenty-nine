import type { PlayerIdentity } from '@twenty9/protocol';
import type { TurnConfig } from './transport.js';

export interface SavedFriend {
  readonly playerId: string;
  readonly nickname: string;
  readonly avatar: string;
  readonly pairSecret: string; // shared secret for encrypted friend-invite topic
  readonly addedAt: number;
}

export interface StoredProfile {
  readonly identity: PlayerIdentity;
  readonly sessionToken: string;
  readonly friends: SavedFriend[];
  readonly customTurn: TurnConfig | null;
}

const STORAGE_KEY = 'twenty9.profile.v1';

export const AVATAR_CHOICES = ['🃏', '🦁', '🐯', '🦊', '🦉', '🐉', '🦅', '🐺', '🎭', '👑'] as const;

function randomHex(bytesLen: number): string {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createDefaultProfile(nickname = ''): StoredProfile {
  return {
    identity: {
      playerId: `p_${randomHex(10)}`,
      nickname,
      avatar: AVATAR_CHOICES[0]
    },
    sessionToken: randomHex(16),
    friends: [],
    customTurn: null
  };
}

export function loadProfile(): StoredProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultProfile();
      saveProfile(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<StoredProfile>;
    if (!parsed.identity?.playerId || !parsed.sessionToken) {
      const fresh = createDefaultProfile();
      saveProfile(fresh);
      return fresh;
    }
    return {
      identity: {
        playerId: String(parsed.identity.playerId),
        nickname: String(parsed.identity.nickname ?? ''),
        avatar: String(parsed.identity.avatar ?? AVATAR_CHOICES[0])
      },
      sessionToken: String(parsed.sessionToken),
      friends: Array.isArray(parsed.friends) ? parsed.friends : [],
      customTurn: parsed.customTurn ?? null
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: StoredProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportProfileJson(profile: StoredProfile): string {
  return JSON.stringify({ version: 1, ...profile }, null, 2);
}

export function importProfileJson(rawJson: string): { ok: true; profile: StoredProfile } | { ok: false; error: string } {
  try {
    const obj = JSON.parse(rawJson) as Record<string, unknown>;
    const id = obj.identity as Record<string, unknown> | undefined;
    if (!id || typeof id.playerId !== 'string' || id.playerId.length < 6) {
      return { ok: false, error: 'Invalid profile: missing playerId' };
    }
    if (typeof obj.sessionToken !== 'string' || obj.sessionToken.length < 8) {
      return { ok: false, error: 'Invalid profile: missing sessionToken' };
    }
    const profile: StoredProfile = {
      identity: {
        playerId: id.playerId.slice(0, 64),
        nickname: typeof id.nickname === 'string' ? id.nickname.slice(0, 32) : '',
        avatar: typeof id.avatar === 'string' ? id.avatar.slice(0, 16) : AVATAR_CHOICES[0]
      },
      sessionToken: obj.sessionToken.slice(0, 128),
      friends: Array.isArray(obj.friends) ? (obj.friends as SavedFriend[]) : [],
      customTurn: (obj.customTurn as TurnConfig | null) ?? null
    };
    saveProfile(profile);
    return { ok: true, profile };
  } catch {
    return { ok: false, error: 'Could not parse JSON file' };
  }
}

export function createFriendCode(profile: StoredProfile): string {
  const payload = {
    p: profile.identity.playerId,
    n: profile.identity.nickname || 'Player',
    a: profile.identity.avatar,
    s: randomHex(8)
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseFriendCode(code: string): SavedFriend | null {
  try {
    const json = decodeURIComponent(escape(atob(code.trim())));
    const obj = JSON.parse(json) as Record<string, unknown>;
    if (typeof obj.p !== 'string' || typeof obj.n !== 'string' || typeof obj.s !== 'string') {
      return null;
    }
    return {
      playerId: obj.p,
      nickname: obj.n.slice(0, 32),
      avatar: typeof obj.a === 'string' ? obj.a.slice(0, 16) : '🃏',
      pairSecret: obj.s,
      addedAt: Date.now()
    };
  } catch {
    return null;
  }
}
