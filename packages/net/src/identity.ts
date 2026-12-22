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
  const shortTag = randomHex(2).toUpperCase();
  return {
    identity: {
      playerId: `p_${randomHex(10)}`,
      nickname: nickname || `Player ${shortTag}`,
      avatar: 'p1'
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
        avatar:
          typeof id.avatar === 'string'
            ? id.avatar.startsWith('data:image/')
              ? id.avatar.slice(0, 650_000)
              : id.avatar.slice(0, 256)
            : 'p1'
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

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a short, human-speakable, deterministic 8-char friend code (XXXX-XXXX)
 * from the player's sessionToken so it's easy to tell a friend and produces a crisp,
 * low-density QR code readable by any scanner.
 */
export function createFriendCode(profile: StoredProfile): string {
  const seed = (profile.sessionToken || profile.identity.playerId || 'twenty9').toLowerCase();
  let out = '';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  for (let i = 0; i < 8; i++) {
    hash = Math.imul(hash ^ (i + 17), 16777619) >>> 0;
    out += FRIEND_CODE_ALPHABET[hash % FRIEND_CODE_ALPHABET.length];
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export function parseFriendCode(code: string): SavedFriend | null {
  const trimmed = code.trim();
  // Support new short XXXX-XXXX (or 8-char) friend codes
  const shortNorm = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^[A-Z0-9]{8}$/.test(shortNorm)) {
    const formatted = `${shortNorm.slice(0, 4)}-${shortNorm.slice(4, 8)}`;
    return {
      playerId: `fc_${shortNorm}`,
      nickname: `Friend ${shortNorm.slice(0, 4)}`,
      avatar: 'p2',
      pairSecret: `t29-friend-${shortNorm}`,
      addedAt: Date.now()
    };
  }
  // Backward compatibility for legacy base64 friend codes
  try {
    const json = decodeURIComponent(escape(atob(trimmed)));
    const obj = JSON.parse(json) as Record<string, unknown>;
    if (typeof obj.p !== 'string' || typeof obj.n !== 'string' || typeof obj.s !== 'string') {
      return null;
    }
    return {
      playerId: obj.p,
      nickname: obj.n.slice(0, 32),
      avatar: typeof obj.a === 'string' ? obj.a.slice(0, 16) : 'p2',
      pairSecret: obj.s,
      addedAt: Date.now()
    };
  } catch {
    return null;
  }
}
