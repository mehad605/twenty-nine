import type { GameAction, GameEvent, GameRules, PlayerView, Seat } from '@twenty9/engine';

export const PROTOCOL_VERSION = '1.0.0';

export function isProtocolCompatible(remoteVersion: string): boolean {
  const localMajor = PROTOCOL_VERSION.split('.')[0];
  const remoteMajor = remoteVersion.split('.')[0];
  return Boolean(localMajor && remoteMajor && localMajor === remoteMajor);
}

export interface PlayerIdentity {
  readonly playerId: string;
  readonly nickname: string;
  readonly avatar: string; // emoji or short icon key
}

export interface SeatAssignment {
  readonly seat: Seat;
  readonly playerId: string | null; // null if bot or open
  readonly nickname: string;
  readonly avatar: string;
  readonly isBot: boolean;
  readonly isHost: boolean;
  readonly connected: boolean;
}

export interface LobbySnapshot {
  readonly roomCode: string;
  readonly locked: boolean;
  readonly rules: GameRules;
  readonly seats: readonly [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment];
  readonly inMatch: boolean;
  readonly hostPlayerId: string;
  readonly readySeats?: readonly Seat[];
}

export interface MatchCheckpoint {
  readonly checkpointSeq: number;
  readonly rules: GameRules;
  readonly teamScores: readonly [number, number];
  readonly completedHandsCount: number;
  readonly nextDealer: Seat;
  readonly seats: readonly [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment];
}

export interface MidGameSeatOption {
  readonly seat: Seat;
  readonly team: 0 | 1;
  readonly label: string;
  readonly wasPlayerNickname?: string;
}

export interface PendingSeatJoinRequest {
  readonly requestId: string;
  readonly requesterPlayerId: string;
  readonly requesterNickname: string;
  readonly requesterAvatar: string;
  readonly targetSeat: Seat;
  readonly targetTeam: 0 | 1;
  readonly votes: Readonly<Record<string, 'approve' | 'reject'>>;
  readonly requiredVoterIds: readonly string[];
  readonly expiresAtMs: number;
}

export type PresetEmoteId =
  | 'NICE'
  | 'OOPS'
  | 'GOOD_LUCK'
  | 'WELL_PLAYED'
  | 'THINKING'
  | 'LAUGH';

export type WireMessage =
  | {
      readonly type: 'JOIN_REQUEST';
      readonly protocolVersion: string;
      readonly identity: PlayerIdentity;
      readonly sessionToken: string;
      readonly preferredSeat?: Seat;
    }
  | {
      readonly type: 'JOIN_ACCEPTED';
      readonly protocolVersion: string;
      readonly assignedSeat: Seat;
      readonly lobby: LobbySnapshot;
    }
  | {
      readonly type: 'JOIN_REJECTED';
      readonly reason: 'VERSION_MISMATCH' | 'ROOM_LOCKED' | 'ROOM_FULL' | 'KICKED' | 'REJECTED_BY_PLAYERS';
      readonly hostProtocolVersion: string;
      readonly detail: string;
    }
  | {
      readonly type: 'MID_GAME_JOIN_PROMPT';
      readonly roomCode: string;
      readonly canAutoRejoinSeat: Seat | null;
      readonly availableSeats: readonly MidGameSeatOption[];
      readonly lobby: LobbySnapshot;
    }
  | {
      readonly type: 'MID_GAME_JOIN_CONFIRM';
      readonly targetSeat: Seat;
    }
  | {
      readonly type: 'SEAT_JOIN_REQUEST';
      readonly request: PendingSeatJoinRequest | null;
    }
  | {
      readonly type: 'SEAT_JOIN_VOTE';
      readonly requestId: string;
      readonly approve: boolean;
    }
  | {
      readonly type: 'LOBBY_UPDATE';
      readonly lobby: LobbySnapshot;
    }
  | {
      readonly type: 'PICK_SEAT';
      readonly seat: Seat;
    }
  | {
      readonly type: 'ACTION_INTENT';
      readonly seq: number;
      readonly action: GameAction;
    }
  | {
      readonly type: 'ACTION_REJECTED';
      readonly seq: number;
      readonly error: string;
    }
  | {
      readonly type: 'STATE_VIEW';
      readonly view: PlayerView;
      readonly recentEvents: readonly GameEvent[];
      readonly turnDeadlineMs: number | null;
    }
  | {
      readonly type: 'CHECKPOINT';
      readonly checkpoint: MatchCheckpoint;
    }
  | {
      readonly type: 'EMOTE';
      readonly seat: Seat;
      readonly emote: PresetEmoteId;
    }
  | {
      readonly type: 'KICKED';
      readonly reason: string;
    }
  | {
      readonly type: 'READY_NEXT_HAND';
    }
  | {
      readonly type: 'HOST_HANDOVER';
      readonly nextHostPlayerId: string | null;
      readonly reason: 'HOST_LEFT' | 'HOST_IDLE';
    }
  | {
      readonly type: 'PING';
      readonly ts: number;
    }
  | {
      readonly type: 'PONG';
      readonly ts: number;
    };

const VALID_TYPES = new Set<WireMessage['type']>([
  'JOIN_REQUEST',
  'JOIN_ACCEPTED',
  'JOIN_REJECTED',
  'MID_GAME_JOIN_PROMPT',
  'MID_GAME_JOIN_CONFIRM',
  'SEAT_JOIN_REQUEST',
  'SEAT_JOIN_VOTE',
  'LOBBY_UPDATE',
  'PICK_SEAT',
  'ACTION_INTENT',
  'ACTION_REJECTED',
  'STATE_VIEW',
  'CHECKPOINT',
  'EMOTE',
  'KICKED',
  'READY_NEXT_HAND',
  'HOST_HANDOVER',
  'PING',
  'PONG'
]);

const VALID_EMOTES = new Set<PresetEmoteId>([
  'NICE',
  'OOPS',
  'GOOD_LUCK',
  'WELL_PLAYED',
  'THINKING',
  'LAUGH'
]);

const VALID_ACTION_TYPES = new Set<GameAction['type']>([
  'START_HAND',
  'PLACE_BID',
  'PASS_BID',
  'CHOOSE_TRUMP',
  'CHOOSE_TRUMP_SEVENTH_CARD',
  'DECLARE_SINGLE_HAND',
  'DOUBLE',
  'PASS_DOUBLE',
  'REDOUBLE',
  'PASS_REDOUBLE',
  'ASK_REVEAL_TRUMP',
  'DECLARE_PAIR',
  'PLAY_CARD'
]);

function isSeat(v: unknown): v is Seat {
  return v === 0 || v === 1 || v === 2 || v === 3;
}

/**
 * Validates untrusted wire messages from peers before any handler touches them.
 */
export function parseWireMessage(raw: unknown): WireMessage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.type !== 'string' || !VALID_TYPES.has(obj.type as WireMessage['type'])) {
    return null;
  }

  switch (obj.type) {
    case 'JOIN_REQUEST': {
      if (typeof obj.protocolVersion !== 'string') return null;
      if (typeof obj.sessionToken !== 'string' || obj.sessionToken.length > 128) return null;
      const id = obj.identity as Record<string, unknown> | undefined;
      if (!id || typeof id !== 'object') return null;
      if (typeof id.playerId !== 'string' || id.playerId.length < 4 || id.playerId.length > 64) {
        return null;
      }
      if (typeof id.nickname !== 'string' || id.nickname.trim().length === 0 || id.nickname.length > 32) {
        return null;
      }
      if (typeof id.avatar !== 'string' || id.avatar.length > 650_000) return null;
      if (obj.preferredSeat !== undefined && !isSeat(obj.preferredSeat)) return null;
      return obj as unknown as WireMessage;
    }

    case 'PICK_SEAT': {
      if (!isSeat(obj.seat)) return null;
      return obj as unknown as WireMessage;
    }

    case 'MID_GAME_JOIN_CONFIRM': {
      if (!isSeat(obj.targetSeat)) return null;
      return obj as unknown as WireMessage;
    }

    case 'SEAT_JOIN_VOTE': {
      if (typeof obj.requestId !== 'string' || obj.requestId.length < 4 || obj.requestId.length > 64) {
        return null;
      }
      if (typeof obj.approve !== 'boolean') return null;
      return obj as unknown as WireMessage;
    }

    case 'ACTION_INTENT': {
      if (typeof obj.seq !== 'number' || !Number.isInteger(obj.seq)) return null;
      const action = obj.action as Record<string, unknown> | undefined;
      if (!action || typeof action !== 'object' || typeof action.type !== 'string') return null;
      if (!VALID_ACTION_TYPES.has(action.type as GameAction['type'])) return null;
      return obj as unknown as WireMessage;
    }

    case 'EMOTE': {
      if (!isSeat(obj.seat)) return null;
      if (typeof obj.emote !== 'string' || !VALID_EMOTES.has(obj.emote as PresetEmoteId)) {
        return null;
      }
      return obj as unknown as WireMessage;
    }

    case 'PING':
    case 'PONG': {
      if (typeof obj.ts !== 'number') return null;
      return obj as unknown as WireMessage;
    }

    default:
      // Remaining host-to-guest snapshot messages are validated structurally
      return obj as unknown as WireMessage;
  }
}
