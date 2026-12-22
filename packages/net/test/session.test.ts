import { describe, expect, it } from 'vitest';
import {
  GuestTableController,
  HostTableController,
  type GameTransport,
  type TransportDiagnostics
} from '../src/index.js';
import { parseWireMessage, type LobbySnapshot, type WireMessage } from '@twenty9/protocol';
import { CLEAN_CLASSIC_THEME, sanitizeThemeManifest } from '@twenty9/themes';
import type { PlayerView } from '@twenty9/engine';

class MockBus {
  peers = new Map<string, MockTransport>();
  register(id: string, t: MockTransport) {
    this.peers.set(id, t);
  }
  connect(a: string, b: string) {
    this.peers.get(a)?.triggerJoin(b);
    this.peers.get(b)?.triggerJoin(a);
  }
  disconnect(a: string, b: string) {
    this.peers.get(a)?.triggerLeave(b);
    this.peers.get(b)?.triggerLeave(a);
  }
  deliver(from: string, to: string, msg: WireMessage) {
    this.peers.get(to)?.triggerMessage(from, msg);
  }
  broadcast(from: string, msg: WireMessage) {
    for (const [id, t] of this.peers.entries()) {
      if (id !== from) t.triggerMessage(from, msg);
    }
  }
}

class MockTransport implements GameTransport {
  readonly kind = 'online-trystero' as const;
  readonly roomCode = 'ABC-DEF-GHJ';
  private msgCbs = new Set<(p: string, m: WireMessage) => void>();
  private joinCbs = new Set<(p: string) => void>();
  private leaveCbs = new Set<(p: string) => void>();

  constructor(private readonly myId: string, private readonly bus: MockBus) {
    bus.register(myId, this);
  }

  sendToPeer(peerId: string, msg: WireMessage): void {
    this.bus.deliver(this.myId, peerId, msg);
  }
  broadcast(msg: WireMessage): void {
    this.bus.broadcast(this.myId, msg);
  }
  onMessage(cb: (peerId: string, msg: WireMessage) => void): () => void {
    this.msgCbs.add(cb);
    return () => this.msgCbs.delete(cb);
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
    return { kind: 'online-trystero', activeStrategy: 'mock' };
  }
  destroy(): void {}

  triggerJoin(p: string) {
    for (const cb of this.joinCbs) cb(p);
  }
  triggerLeave(p: string) {
    for (const cb of this.leaveCbs) cb(p);
  }
  triggerMessage(p: string, m: WireMessage) {
    for (const cb of this.msgCbs) cb(p, m);
  }
}

describe('Protocol, Themes & Multiplayer Session', () => {
  it('rejects malformed untrusted wire messages', () => {
    expect(parseWireMessage(null)).toBeNull();
    expect(parseWireMessage({ type: 'EVIL_HACK' })).toBeNull();
    expect(parseWireMessage({ type: 'PICK_SEAT', seat: 99 })).toBeNull();
  });

  it('sanitizes untrusted theme manifests and falls back safely', () => {
    const bad = sanitizeThemeManifest(
      {
        id: 'custom-felt',
        name: 'Custom Felt',
        colors: {
          tableBg: 'javascript:alert(1)',
          accent: '#ff00aa'
        }
      },
      CLEAN_CLASSIC_THEME
    );
    expect(bad.ok).toBe(true);
    if (bad.ok) {
      expect(bad.theme.colors.tableBg).toBe(CLEAN_CLASSIC_THEME.colors.tableBg);
      expect(bad.theme.colors.accent).toBe('#ff00aa');
      expect(bad.warnings.length).toBeGreaterThan(0);
    }
  });

  it('connects a guest, sends redacted views, and lets guest rejoin the same seat', () => {
    const bus = new MockBus();
    const hostT = new MockTransport('host-peer', bus);
    const guestT = new MockTransport('guest-peer-1', bus);

    let hostLobby: LobbySnapshot | null = null;
    let guestLobby: LobbySnapshot | null = null;
    let guestView: PlayerView | null = null;

    const host = new HostTableController(
      hostT,
      { playerId: 'p_host', nickname: 'Alice', avatar: '👑' },
      {
        onLobbyChange: (l) => (hostLobby = l),
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {}
      },
      { turnTimerSeconds: 0, redealZeroPointInitialHand: false }
    );

    const guest = new GuestTableController(
      guestT,
      { playerId: 'p_guest1', nickname: 'Bob', avatar: '🦁' },
      'tok_bob_123456',
      {
        onLobbyChange: (l) => (guestLobby = l),
        onViewChange: (v) => (guestView = v),
        onEmote: () => {},
        onNotice: () => {}
      }
    );

    bus.connect('host-peer', 'guest-peer-1');
    expect(guest.getAssignedSeat()).toBe(1);
    expect(hostLobby!.seats[1].nickname).toBe('Bob');
    expect(guestLobby!.seats[1].nickname).toBe('Bob');

    // Start match -> guest receives redacted view for Seat 1
    host.startMatch();
    expect(guestView).not.toBeNull();
    expect(guestView!.seat).toBe(1);
    expect(guestView!.hand!.myCards).toHaveLength(4);

    // Guest disconnects mid-match -> seat stays reserved
    bus.disconnect('host-peer', 'guest-peer-1');
    expect(hostLobby!.seats[1].connected).toBe(false);
    expect(hostLobby!.seats[1].playerId).toBe('p_guest1');

    // Guest reconnects with new peerId & same sessionToken -> reclaims Seat 1!
    const guestT2 = new MockTransport('guest-peer-2', bus);
    const guestRejoined = new GuestTableController(
      guestT2,
      { playerId: 'p_guest1', nickname: 'Bob', avatar: '🦁' },
      'tok_bob_123456',
      {
        onLobbyChange: (l) => (guestLobby = l),
        onViewChange: (v) => (guestView = v),
        onEmote: () => {},
        onNotice: () => {}
      }
    );
    bus.connect('host-peer', 'guest-peer-2');
    expect(guestRejoined.getAssignedSeat()).toBe(1);
    expect(hostLobby!.seats[1].connected).toBe(true);

    host.destroy();
    guest.destroy();
    guestRejoined.destroy();
  });
});
