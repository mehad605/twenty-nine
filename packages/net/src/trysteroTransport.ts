import { parseWireMessage, type WireMessage } from '@twenty9/protocol';
import {
  buildIceServers,
  normalizeRoomCode,
  type GameTransport,
  type TransportConfig,
  type TransportDiagnostics
} from './transport.js';

export type SignalingStrategy = 'mqtt' | 'nostr' | 'torrent';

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
  getPeers?(): Record<string, RTCPeerConnection>;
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
 * Constrain WebRTC audio senders to ultra-low-bitrate mono Opus (12 kbps) so voice works cleanly even on 2G.
 */
function applyLowBitrateAudio(pc: RTCPeerConnection, maxBitrate = 12_000): void {
  try {
    for (const sender of pc.getSenders()) {
      if (sender.track?.kind === 'audio') {
        const params = sender.getParameters();
        if (!params.encodings || params.encodings.length === 0) {
          params.encodings = [{}];
        }
        params.encodings[0]!.maxBitrate = maxBitrate;
        void sender.setParameters(params).catch(() => {});
      }
    }
  } catch {
    // Ignore on browsers that don't support setParameters
  }
}

/**
 * Online P2P transport backed by Trystero with 2G-optimized multi-strategy fallback:
 * MQTT (ultra-compact binary framing, 1-RTT) -> Nostr -> Torrent.
 * Also auto-reattaches active voice streams to newly joined peers and caps audio bitrate for 2G.
 */
export class TrysteroTransport implements GameTransport {
  readonly kind = 'online-trystero' as const;
  readonly roomCode: string;

  private room: TrysteroRoomLike | null = null;
  private sendWire: ((data: WireMessage, target?: string | string[] | null) => Promise<void[]>) | null = null;
  private activeStrategy: SignalingStrategy = 'mqtt';
  private failureHint: string | undefined;
  private activeAudioStream: MediaStream | null = null;
  private lowBandwidthVoice = true;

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
    preferredOrder: SignalingStrategy[] = ['mqtt', 'nostr', 'torrent']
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
            rtcConfig: {
              iceServers,
              iceCandidatePoolSize: 2,
              bundlePolicy: 'max-bundle',
              rtcpMuxPolicy: 'require'
            }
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
          // Automatically share our active voice stream with newly joined peers
          if (instance.activeAudioStream) {
            try {
              room.addStream?.(instance.activeAudioStream, peerId);
              const peers = room.getPeers?.();
              const pc = peers?.[peerId];
              if (pc && instance.lowBandwidthVoice) {
                setTimeout(() => applyLowBitrateAudio(pc, 12_000), 400);
              }
            } catch {
              // Never interrupt gameplay
            }
          }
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
      'Could not reach public signaling relays (MQTT/Nostr/Torrent). Check internet connection or switch to Offline Hotspot mode.';
    throw new Error(`All signaling strategies failed: ${String(lastError)}`);
  }

  addAudioStream(stream: MediaStream): void {
    this.activeAudioStream = stream;
    try {
      this.room?.addStream?.(stream);
      if (this.lowBandwidthVoice) {
        const peers = this.room?.getPeers?.();
        if (peers) {
          setTimeout(() => {
            for (const pc of Object.values(peers)) {
              applyLowBitrateAudio(pc, 12_000);
            }
          }, 400);
        }
      }
    } catch {
      // Ignore
    }
  }

  removeAudioStream(stream: MediaStream): void {
    this.activeAudioStream = null;
    try {
      this.room?.removeStream?.(stream);
    } catch {
      // Ignore
    }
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
    this.activeAudioStream = null;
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
  readonly fromAvatar?: string;
  readonly roomCode: string;
  readonly roomName?: string;
  readonly sentAt: number;
}

export interface FriendHelloPayload {
  readonly playerId: string;
  readonly nickname: string;
  readonly avatar: string;
  readonly status: 'online' | 'in_lobby' | 'in_game';
  readonly roomCode?: string;
  readonly updatedAt: number;
}

export interface FriendPresenceState {
  readonly online: boolean;
  readonly lastSeen: number;
  readonly status?: 'online' | 'in_lobby' | 'in_game';
  readonly roomCode?: string;
  readonly profile?: {
    readonly playerId: string;
    readonly nickname: string;
    readonly avatar: string;
  };
}

export interface FriendChannelHandle {
  sendInvite: (invite: FriendInvitePayload) => void;
  announceProfile: (hello: FriendHelloPayload) => void;
  leave: () => void;
}

/**
 * Lightweight 2G-friendly serverless friend presence & invite channel.
 * Uses MQTT-first with Nostr fallback so even guest players see live Online status,
 * synced nicknames/avatars, and instant table invites.
 */
export async function subscribeFriendChannel(
  pairSecret: string,
  onInvite: (invite: FriendInvitePayload) => void,
  onPresence?: (state: FriendPresenceState) => void,
  initialHello?: FriendHelloPayload
): Promise<FriendChannelHandle> {
  let room: TrysteroRoomLike | null = null;
  for (const strategy of ['mqtt', 'nostr'] as SignalingStrategy[]) {
    try {
      const joinRoom = await loadStrategyJoinRoom(strategy);
      // Use full pairSecret in room topic so different friend codes never collide
      room = joinRoom(
        { appId: `${APP_ID}.friends`, password: pairSecret },
        `friend-${pairSecret}`
      );
      break;
    } catch {
      // Try next strategy
    }
  }
  if (!room) {
    return { sendInvite: () => {}, announceProfile: () => {}, leave: () => {} };
  }

  let currentHello: FriendHelloPayload | undefined = initialHello;
  const peerIds = new Set<string>();
  const [send, recv] = room.makeAction<FriendInvitePayload>('invite');
  const [sendHello, recvHello] = room.makeAction<FriendHelloPayload>('hello');

  recv((payload) => {
    if (payload && typeof payload.roomCode === 'string' && typeof payload.fromNickname === 'string') {
      onInvite(payload);
    }
  });

  recvHello((payload) => {
    if (!payload || typeof payload.nickname !== 'string') return;
    if (currentHello && payload.playerId === currentHello.playerId) return;
    onPresence?.({
      online: true,
      lastSeen: Date.now(),
      status: payload.status ?? 'online',
      roomCode: payload.roomCode,
      profile: {
        playerId: payload.playerId,
        nickname: payload.nickname,
        avatar: payload.avatar || 'p2'
      }
    });
  });

  room.onPeerJoin((peerId) => {
    peerIds.add(peerId);
    onPresence?.({ online: true, lastSeen: Date.now(), status: 'online' });
    if (currentHello) {
      void sendHello(currentHello, peerId).catch(() => {});
    }
  });

  room.onPeerLeave((peerId) => {
    peerIds.delete(peerId);
    onPresence?.({ online: peerIds.size > 0, lastSeen: Date.now() });
  });

  return {
    sendInvite: (invite) => {
      void send(invite).catch(() => {});
    },
    announceProfile: (hello) => {
      currentHello = hello;
      void sendHello(hello).catch(() => {});
    },
    leave: () => {
      try {
        room?.leave();
      } catch {
        // Ignore
      }
    }
  };
}
