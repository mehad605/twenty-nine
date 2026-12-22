import { parseWireMessage, type WireMessage } from '@twenty9/protocol';
import {
  buildIceServers,
  normalizeRoomCode,
  type GameTransport,
  type TransportConfig,
  type TransportDiagnostics
} from './transport.js';

export type SignalingStrategy = 'nostr' | 'mqtt' | 'torrent';

interface TrysteroRoomLike {
  makeAction<T>(namespace: string): [
    (data: T, targetPeers?: string | string[] | null) => Promise<void[]>,
    (cb: (data: T, peerId: string) => void) => void
  ];
  onPeerJoin(cb: (peerId: string) => void): void;
  onPeerLeave(cb: (peerId: string) => void): void;
  addStream?(stream: MediaStream, targetPeers?: string | string[] | null): void;
  removeStream?(stream: MediaStream, targetPeers?: string | string[] | null): void;
  onPeerStream?(cb: (stream: MediaStream, peerId: string) => void): void;
  leave(): void;
}

const APP_ID = 'io.github.twenty9.cardgame.v1';

async function loadStrategyJoinRoom(strategy: SignalingStrategy): Promise<
  (config: Record<string, unknown>, roomId: string) => TrysteroRoomLike
> {
  if (strategy === 'mqtt') {
    const mod = await import('trystero/mqtt');
    return mod.joinRoom as unknown as (config: Record<string, unknown>, roomId: string) => TrysteroRoomLike;
  }
  if (strategy === 'torrent') {
    const mod = await import('trystero/torrent');
    return mod.joinRoom as unknown as (config: Record<string, unknown>, roomId: string) => TrysteroRoomLike;
  }
  const mod = await import('trystero/nostr');
  return mod.joinRoom as unknown as (config: Record<string, unknown>, roomId: string) => TrysteroRoomLike;
}

/**
 * Online P2P transport backed by Trystero with multi-strategy fallback (Nostr -> MQTT -> Torrent).
 */
export class TrysteroTransport implements GameTransport {
  readonly kind = 'online-trystero' as const;
  readonly roomCode: string;

  private room: TrysteroRoomLike | null = null;
  private sendWire: ((data: WireMessage, target?: string | string[] | null) => Promise<void[]>) | null = null;
  private activeStrategy: SignalingStrategy = 'nostr';
  private failureHint: string | undefined;

  private messageCbs = new Set<(peerId: string, msg: WireMessage) => void>();
  private joinCbs = new Set<(peerId: string) => void>();
  private leaveCbs = new Set<(peerId: string) => void>();
  private streamCbs = new Set<(stream: MediaStream, peerId: string) => void>();
  private destroyed = false;

  private constructor(roomCode: string) {
    this.roomCode = roomCode;
  }

  static async connect(
    roomCode: string,
    config: TransportConfig = {},
    preferredOrder: SignalingStrategy[] = ['nostr', 'mqtt', 'torrent']
  ): Promise<TrysteroTransport> {
    const instance = new TrysteroTransport(roomCode);
    const normalized = normalizeRoomCode(roomCode);
    const iceServers = buildIceServers(config.turn);

    let lastError: unknown = null;
    for (const strategy of preferredOrder) {
      try {
        const joinRoom = await loadStrategyJoinRoom(strategy);
        const room = joinRoom(
          {
            appId: APP_ID,
            password: `t29-${normalized}`,
            rtcConfig: { iceServers }
          },
          `room-${normalized}`
        );

        instance.room = room;
        instance.activeStrategy = strategy;

        const [sendWire, getWire] = room.makeAction<WireMessage>('game');
        instance.sendWire = sendWire;

        getWire((raw, peerId) => {
          const parsed = parseWireMessage(raw);
          if (!parsed) return;
          for (const cb of instance.messageCbs) cb(peerId, parsed);
        });

        room.onPeerJoin((peerId) => {
          for (const cb of instance.joinCbs) cb(peerId);
        });

        room.onPeerLeave((peerId) => {
          for (const cb of instance.leaveCbs) cb(peerId);
        });

        room.onPeerStream?.((stream, peerId) => {
          for (const cb of instance.streamCbs) cb(stream, peerId);
        });

        return instance;
      } catch (err) {
        lastError = err;
      }
    }

    instance.failureHint =
      'Could not reach public signaling relays (Nostr/MQTT/Torrent). Check internet connection or switch to Offline Hotspot mode.';
    throw new Error(`All signaling strategies failed: ${String(lastError)}`);
  }

  addAudioStream(stream: MediaStream): void {
    this.room?.addStream?.(stream);
  }

  removeAudioStream(stream: MediaStream): void {
    this.room?.removeStream?.(stream);
  }

  onPeerStream(cb: (stream: MediaStream, peerId: string) => void): () => void {
    this.streamCbs.add(cb);
    return () => this.streamCbs.delete(cb);
  }

  sendToPeer(peerId: string, msg: WireMessage): void {
    if (this.destroyed || !this.sendWire) return;
    void this.sendWire(msg, peerId).catch(() => {});
  }

  broadcast(msg: WireMessage): void {
    if (this.destroyed || !this.sendWire) return;
    void this.sendWire(msg).catch(() => {});
  }

  onMessage(cb: (peerId: string, msg: WireMessage) => void): () => void {
    this.messageCbs.add(cb);
    return () => this.messageCbs.delete(cb);
  }

  onPeerJoin(cb: (peerId: string) => void): () => void {
    this.joinCbs.add(cb);
    return () => this.joinCbs.delete(cb);
  }

  onPeerLeave(cb: (peerId: string) => void): () => void {
    this.leaveCbs.add(cb);
    return () => this.leaveCbs.delete(cb);
  }

  getDiagnostics(): TransportDiagnostics {
    return {
      kind: 'online-trystero',
      activeStrategy: this.activeStrategy,
      failureHint: this.failureHint
    };
  }

  destroy(): void {
    this.destroyed = true;
    try {
      this.room?.leave();
    } catch {
      // Ignore
    }
    this.room = null;
    this.sendWire = null;
    this.messageCbs.clear();
    this.joinCbs.clear();
    this.leaveCbs.clear();
    this.streamCbs.clear();
  }
}

export interface FriendInvitePayload {
  readonly fromPlayerId: string;
  readonly fromNickname: string;
  readonly roomCode: string;
  readonly sentAt: number;
}

/**
 * Lightweight serverless friend invite channel: subscribes to a hashed encrypted room
 * shared between two saved friends while both apps are open online.
 */
export async function subscribeFriendChannel(
  pairSecret: string,
  onInvite: (invite: FriendInvitePayload) => void
): Promise<{ sendInvite: (invite: FriendInvitePayload) => void; leave: () => void }> {
  const joinRoom = await loadStrategyJoinRoom('nostr');
  const room = joinRoom(
    { appId: `${APP_ID}.friends`, password: pairSecret },
    `friend-${pairSecret.slice(0, 12)}`
  );
  const [send, recv] = room.makeAction<FriendInvitePayload>('invite');
  recv((payload) => {
    if (payload && typeof payload.roomCode === 'string' && typeof payload.fromNickname === 'string') {
      onInvite(payload);
    }
  });
  return {
    sendInvite: (invite) => {
      void send(invite).catch(() => {});
    },
    leave: () => {
      try {
        room.leave();
      } catch {
        // Ignore
      }
    }
  };
}
