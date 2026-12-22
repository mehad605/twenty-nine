import type { WireMessage } from '@twenty9/protocol';

export type TransportKind = 'local-bots' | 'online-trystero' | 'offline-lan' | 'offline-qr';

export type PeerConnectionState = 'connecting' | 'connected' | 'disconnected' | 'failed';

export interface TransportDiagnostics {
  readonly kind: TransportKind;
  readonly activeStrategy?: string;
  readonly iceState?: string;
  readonly failureHint?: string;
}

export interface TurnConfig {
  readonly urls: string;
  readonly username?: string;
  readonly credential?: string;
}

export interface TransportConfig {
  readonly turn?: TurnConfig | null;
}

export interface GameTransport {
  readonly kind: TransportKind;
  readonly roomCode: string;
  sendToPeer(peerId: string, msg: WireMessage): void;
  broadcast(msg: WireMessage): void;
  onMessage(cb: (peerId: string, msg: WireMessage) => void): () => void;
  onPeerJoin(cb: (peerId: string) => void): () => void;
  onPeerLeave(cb: (peerId: string) => void): () => void;
  getDiagnostics(): TransportDiagnostics;
  destroy(): void;
}

const DEFAULT_STUN: RTCIceServer[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' }
];

export function buildIceServers(turn?: TurnConfig | null): RTCIceServer[] {
  const servers: RTCIceServer[] = [...DEFAULT_STUN];
  if (turn && turn.urls.trim().length > 0) {
    servers.push({
      urls: turn.urls.trim(),
      username: turn.username?.trim() || undefined,
      credential: turn.credential?.trim() || undefined
    });
  }
  return servers;
}

/**
 * Generates an unguessable base32 room code (9 chars = 45 bits of entropy, formatted XXX-XXX-XXX).
 */
export function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // avoids 0/O/1/I
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 9; i++) {
    out += alphabet[bytes[i]! % alphabet.length]!;
  }
  return `${out.slice(0, 3)}-${out.slice(3, 6)}-${out.slice(6, 9)}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * In-memory no-op transport for local practice against 3 bots.
 */
export class LocalBotsTransport implements GameTransport {
  readonly kind: TransportKind = 'local-bots';
  readonly roomCode = 'BOT-TABLE';

  sendToPeer(_peerId: string, _msg: WireMessage): void {}
  broadcast(_msg: WireMessage): void {}
  onMessage(_cb: (peerId: string, msg: WireMessage) => void): () => void {
    return () => {};
  }
  onPeerJoin(_cb: (peerId: string) => void): () => void {
    return () => {};
  }
  onPeerLeave(_cb: (peerId: string) => void): () => void {
    return () => {};
  }
  getDiagnostics(): TransportDiagnostics {
    return { kind: 'local-bots', activeStrategy: 'local' };
  }
  destroy(): void {}
}
