import { describe, expect, it, vi } from 'vitest';
import {
  GuestTableController,
  HostTableController,
  NativeLanTransport,
  pickNextHumanHost,
  type GameTransport,
  type TransportDiagnostics
} from '../src/index.js';
import {
  parseWireMessage,
  PROTOCOL_VERSION,
  type LobbySnapshot,
  type MatchCheckpoint,
  type PendingSeatJoinRequest,
  type SeatAssignment,
  type WireMessage
} from '@twenty9/protocol';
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

  it('pickNextHumanHost never promotes bots or disconnected players and prioritizes ready humans', () => {
    const seatsWithBots: SeatAssignment[] = [
      { seat: 0, playerId: 'p_host', nickname: 'Alice', avatar: 'p1', isBot: false, isHost: true, connected: true },
      { seat: 1, playerId: null, nickname: 'Bot West', avatar: 'b', isBot: true, isHost: false, connected: true },
      { seat: 2, playerId: 'p_disc', nickname: 'OfflineDan', avatar: 'p2', isBot: false, isHost: false, connected: false },
      { seat: 3, playerId: 'p_carol', nickname: 'Carol', avatar: 'p3', isBot: false, isHost: false, connected: true }
    ];
    // Skips Bot West (seat 1) and disconnected Dan (seat 2), elects Carol (seat 3)
    expect(pickNextHumanHost(seatsWithBots, 'p_host')?.playerId).toBe('p_carol');

    // Only bots remaining -> returns null (bots NEVER become host)
    const onlyBots: SeatAssignment[] = [
      { seat: 0, playerId: 'p_host', nickname: 'Alice', avatar: 'p1', isBot: false, isHost: true, connected: true },
      { seat: 1, playerId: null, nickname: 'Bot West', avatar: 'b', isBot: true, isHost: false, connected: true },
      { seat: 2, playerId: null, nickname: 'Bot North', avatar: 'b', isBot: true, isHost: false, connected: true },
      { seat: 3, playerId: null, nickname: 'Bot East', avatar: 'b', isBot: true, isHost: false, connected: true }
    ];
    expect(pickNextHumanHost(onlyBots, 'p_host')).toBeNull();

    // Two connected humans: seat 2 is already ready -> seat 2 is prioritized over seat 1
    const twoHumans: SeatAssignment[] = [
      { seat: 0, playerId: 'p_host', nickname: 'Alice', avatar: 'p1', isBot: false, isHost: true, connected: true },
      { seat: 1, playerId: 'p_bob', nickname: 'Bob', avatar: 'p2', isBot: false, isHost: false, connected: true },
      { seat: 2, playerId: 'p_carol', nickname: 'Carol', avatar: 'p3', isBot: false, isHost: false, connected: true },
      { seat: 3, playerId: null, nickname: 'Bot East', avatar: 'b', isBot: true, isHost: false, connected: true }
    ];
    expect(pickNextHumanHost(twoHumans, 'p_host', [2])?.playerId).toBe('p_carol');
    expect(pickNextHumanHost(twoHumans, 'p_host', [])?.playerId).toBe('p_bob');
  });

  it('hands over host immediately to the ready human (never a bot) when host leaves at HAND_OVER without clicking Ready', () => {
    const bus = new MockBus();
    const hostT = new MockTransport('host-peer', bus);
    const bobT = new MockTransport('bob-peer', bus);
    const carolT = new MockTransport('carol-peer', bus);

    let bobPromotedCp: MatchCheckpoint | null | undefined;
    let carolPromotedCp: MatchCheckpoint | null | undefined;

    const host = new HostTableController(
      hostT,
      { playerId: 'p_host', nickname: 'Alice', avatar: '👑' },
      { onLobbyChange: () => {}, onViewChange: () => {}, onEmote: () => {}, onNotice: () => {} },
      { turnTimerSeconds: 0, redealZeroPointInitialHand: false, allPassAction: 'REDEAL' },
      null,
      60_000
    );

    const bob = new GuestTableController(
      bobT,
      { playerId: 'p_bob', nickname: 'Bob', avatar: '🦁' },
      'tok_bob',
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onBecomeHost: (cp) => {
          bobPromotedCp = cp;
        }
      }
    );

    const carol = new GuestTableController(
      carolT,
      { playerId: 'p_carol', nickname: 'Carol', avatar: '🐯' },
      'tok_carol',
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onBecomeHost: (cp) => {
          carolPromotedCp = cp;
        }
      }
    );

    // Seat 0 = Alice (Host), Seat 1 = Bob, Seat 2 = Carol, Seat 3 = Bot East
    bus.connect('host-peer', 'bob-peer');
    bus.connect('host-peer', 'carol-peer');
    host.startMatch();

    // Force HAND_OVER via all-pass redeal: everyone passes
    const snap = host.exportSnapshot();
    const hand = snap.match!.hand!;
    const handOverState = {
      ...snap.match!,
      hand: {
        ...hand,
        phase: 'HAND_OVER' as const,
        outcome: { type: 'REDEAL' as const, reason: 'ALL_PASS' as const, triggeredBySeat: null }
      }
    };
    host.restoreSnapshot({ rules: snap.rules, match: handOverState, hostSeat: 0 });

    // Carol clicks Ready; Alice (Host) does NOT click Ready and leaves immediately!
    carol.sendReadyNextHand();
    host.destroy();

    // Carol (the ready human) is promoted IMMEDIATELY; Bob is NOT promoted (no split-brain)
    expect(carolPromotedCp).toBeDefined();
    expect(carolPromotedCp).not.toBeNull();
    expect(bobPromotedCp).toBeUndefined();

    // Carol spins up as the new Host from the checkpoint, keeping her original Seat 2, and deals the next hand
    const newHostT = new MockTransport('carol-new-host', bus);
    let newHostLobby: LobbySnapshot | null = null;
    const newHost = new HostTableController(
      newHostT,
      { playerId: 'p_carol', nickname: 'Carol', avatar: '🐯' },
      {
        onLobbyChange: (l) => (newHostLobby = l),
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {}
      },
      {},
      carolPromotedCp,
      60_000
    );

    expect(newHost.getHostSeat()).toBe(2);
    expect(newHostLobby!.seats[2].isHost).toBe(true);
    expect(newHostLobby!.seats[0].isHost).toBe(false);
    expect(newHostLobby!.seats[0].connected).toBe(false);
    expect(newHostLobby!.seats[3].isBot).toBe(true);
    expect(newHostLobby!.seats[3].isHost).toBe(false);

    // New host can immediately deal the next hand
    newHost.submitHostAction({ type: 'START_HAND' });
    expect(newHost.exportSnapshot().match?.hand?.phase).toBe('BIDDING');

    newHost.destroy();
    bob.destroy();
    carol.destroy();
  });

  it('deterministically elects only one human after 3s on abrupt host drop (never a bot)', () => {
    vi.useFakeTimers();
    try {
      const bus = new MockBus();
      const hostT = new MockTransport('host-peer', bus);
      const bobT = new MockTransport('bob-peer', bus);
      const carolT = new MockTransport('carol-peer', bus);

      let bobPromoted = false;
      let carolPromoted = false;

      const host = new HostTableController(
        hostT,
        { playerId: 'p_host', nickname: 'Alice', avatar: '👑' },
        { onLobbyChange: () => {}, onViewChange: () => {}, onEmote: () => {}, onNotice: () => {} },
        { turnTimerSeconds: 0, redealZeroPointInitialHand: false },
        null,
        60_000
      );

      const bob = new GuestTableController(
        bobT,
        { playerId: 'p_bob', nickname: 'Bob', avatar: '🦁' },
        'tok_bob',
        {
          onLobbyChange: () => {},
          onViewChange: () => {},
          onEmote: () => {},
          onNotice: () => {},
          onBecomeHost: () => {
            bobPromoted = true;
          }
        }
      );

      const carol = new GuestTableController(
        carolT,
        { playerId: 'p_carol', nickname: 'Carol', avatar: '🐯' },
        'tok_carol',
        {
          onLobbyChange: () => {},
          onViewChange: () => {},
          onEmote: () => {},
          onNotice: () => {},
          onBecomeHost: () => {
            carolPromoted = true;
          }
        }
      );

      bus.connect('host-peer', 'bob-peer');
      bus.connect('host-peer', 'carol-peer');
      host.startMatch();

      // Host crashes / loses network abruptly WITHOUT sending HOST_HANDOVER or any further LOBBY_UPDATE / STATE_VIEW
      hostT.sendToPeer = () => {};
      hostT.broadcast = () => {};
      bobT.triggerLeave('host-peer');
      carolT.triggerLeave('host-peer');

      // Brief 3s network flicker must NOT trigger premature split-brain promotion
      vi.advanceTimersByTime(3100);
      expect(bobPromoted).toBe(false);
      expect(carolPromoted).toBe(false);

      // After full 8s grace window, lowest-seat connected human (Bob, seat 1) is promoted; Carol (seat 2) waits to reconnect
      vi.advanceTimersByTime(5100);
      expect(bobPromoted).toBe(true);
      expect(carolPromoted).toBe(false);

      host.destroy();
      bob.destroy();
      carol.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('pauses turn timer during mid-game seat-join vote, resumes on unanimous approval, and gives new player immediate control', () => {
    vi.useFakeTimers();
    try {
      const bus = new MockBus();
      const hostT = new MockTransport('host-peer', bus);
      const bobT = new MockTransport('bob-peer', bus);
      const daveT = new MockTransport('dave-peer', bus);

      let hostDeadline: number | null = null;
      let hostVoteReq: PendingSeatJoinRequest | null = null;
      let bobVoteReq: PendingSeatJoinRequest | null = null;
      let davePrompt: Extract<WireMessage, { type: 'MID_GAME_JOIN_PROMPT' }> | null = null;
      let daveView: PlayerView | null = null;
      let timeoutNotices = 0;

      const host = new HostTableController(
        hostT,
        { playerId: 'p_host', nickname: 'Alice', avatar: '👑' },
        {
          onLobbyChange: () => {},
          onViewChange: (_v, _ev, dl) => {
            hostDeadline = dl;
          },
          onEmote: () => {},
          onNotice: (m) => {
            if (m.includes('timed out')) timeoutNotices++;
          },
          onSeatJoinRequest: (r) => {
            hostVoteReq = r;
          }
        },
        { turnTimerSeconds: 20, redealZeroPointInitialHand: false, direction: 'CW' },
        null,
        60_000
      );

      const bob = new GuestTableController(
        bobT,
        { playerId: 'p_bob', nickname: 'Bob', avatar: '🦁' },
        'tok_bob',
        {
          onLobbyChange: () => {},
          onViewChange: () => {},
          onEmote: () => {},
          onNotice: () => {},
          onSeatJoinRequest: (r) => {
            bobVoteReq = r;
          }
        }
      );

      // Seat 0 = Alice (Host), Seat 1 = Bob (first bidder in CW!). Seats 2 & 3 are Bots.
      bus.connect('host-peer', 'bob-peer');
      host.startMatch();
      expect(hostDeadline).not.toBeNull();

      // Advance 17s -> only 3s left on Bob's turn timer!
      vi.advanceTimersByTime(17_000);
      expect(timeoutNotices).toBe(0);

      // New player Dave joins mid-game
      const dave = new GuestTableController(
        daveT,
        { playerId: 'p_dave', nickname: 'Dave', avatar: '🦅' },
        'tok_dave',
        {
          onLobbyChange: () => {},
          onViewChange: (v) => {
            daveView = v;
          },
          onEmote: () => {},
          onNotice: () => {},
          onMidGameJoinPrompt: (p) => {
            davePrompt = p;
          }
        }
      );
      bus.connect('host-peer', 'dave-peer');

      expect(davePrompt).not.toBeNull();
      expect(davePrompt!.canAutoRejoinSeat).toBeNull();
      expect(davePrompt!.availableSeats.map((s) => s.seat)).toEqual([2, 3]);

      // Dave requests Seat 2 -> turn timer MUST pause immediately!
      dave.confirmMidGameJoin(2);
      expect(hostDeadline).toBeNull();
      expect(hostVoteReq).not.toBeNull();
      const activeBobReq = bobVoteReq as PendingSeatJoinRequest | null;
      expect(activeBobReq?.requestId).toBe(hostVoteReq!.requestId);

      // Advance 10s while players decide (far past the 3s that were left!) -> NO timeout!
      vi.advanceTimersByTime(10_000);
      expect(timeoutNotices).toBe(0);

      // Alice approves -> still waiting for Bob (unanimous!)
      host.voteSeatJoinRequest(hostVoteReq!.requestId, true);
      expect(hostVoteReq).not.toBeNull();
      expect(dave.getAssignedSeat()).toBeNull();

      // Bob approves -> Dave immediately takes Seat 2 & gets cards, vote clears, timer resumes with ~3s left!
      bob.voteSeatJoinRequest(bobVoteReq!.requestId, true);
      expect(hostVoteReq).toBeNull();
      expect(dave.getAssignedSeat()).toBe(2);
      expect(daveView).not.toBeNull();
      expect(daveView!.seat).toBe(2);
      expect(hostDeadline).not.toBeNull();

      // Advance 2s -> still no timeout; advance 1.5s more -> Bob's resumed ~3s timer now fires!
      vi.advanceTimersByTime(2000);
      expect(timeoutNotices).toBe(0);
      vi.advanceTimersByTime(1500);
      expect(timeoutNotices).toBe(1);

      host.destroy();
      bob.destroy();
      dave.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('requires displaced returning player to request another bot seat once their old seat is taken by a new player', () => {
    const bus = new MockBus();
    const hostT = new MockTransport('host-peer', bus);
    const bobT = new MockTransport('bob-peer', bus);
    const daveT = new MockTransport('dave-peer', bus);

    let hostVoteReq: PendingSeatJoinRequest | null = null;
    let davePrompt: Extract<WireMessage, { type: 'MID_GAME_JOIN_PROMPT' }> | null = null;
    let bobReturnPrompt: Extract<WireMessage, { type: 'MID_GAME_JOIN_PROMPT' }> | null = null;

    const host = new HostTableController(
      hostT,
      { playerId: 'p_host', nickname: 'Alice', avatar: '👑' },
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onSeatJoinRequest: (r) => {
          hostVoteReq = r;
        }
      },
      { turnTimerSeconds: 0, redealZeroPointInitialHand: false },
      null,
      60_000
    );

    const bob = new GuestTableController(
      bobT,
      { playerId: 'p_bob', nickname: 'Bob', avatar: '🦁' },
      'tok_bob',
      { onLobbyChange: () => {}, onViewChange: () => {}, onEmote: () => {}, onNotice: () => {} }
    );

    bus.connect('host-peer', 'bob-peer');
    host.startMatch();

    // Bob (Seat 1) disconnects -> Bot covers Seat 1
    bus.disconnect('host-peer', 'bob-peer');

    // Dave joins and requests Bob's disconnected Seat 1 -> Alice approves -> Seat 1 now belongs to Dave!
    const dave = new GuestTableController(
      daveT,
      { playerId: 'p_dave', nickname: 'Dave', avatar: '🦅' },
      'tok_dave',
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onMidGameJoinPrompt: (p) => {
          davePrompt = p;
        }
      }
    );
    bus.connect('host-peer', 'dave-peer');
    expect(davePrompt!.availableSeats.some((s) => s.seat === 1 && s.wasPlayerNickname === 'Bob')).toBe(true);

    dave.confirmMidGameJoin(1);
    host.voteSeatJoinRequest(hostVoteReq!.requestId, true);
    expect(dave.getAssignedSeat()).toBe(1);

    // Now Bob returns -> Seat 1 is owned by Dave, so Bob CANNOT auto-rejoin Seat 1 and must request Seat 2 or 3!
    const bobT2 = new MockTransport('bob-peer-2', bus);
    const bobReturn = new GuestTableController(
      bobT2,
      { playerId: 'p_bob', nickname: 'Bob', avatar: '🦁' },
      'tok_bob',
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onMidGameJoinPrompt: (p) => {
          bobReturnPrompt = p;
        }
      }
    );
    bus.connect('host-peer', 'bob-peer-2');
    expect(bobReturnPrompt).not.toBeNull();
    expect(bobReturnPrompt!.canAutoRejoinSeat).toBeNull();
    expect(bobReturnPrompt!.availableSeats.map((s) => s.seat)).toEqual([2, 3]);

    host.destroy();
    bob.destroy();
    dave.destroy();
    bobReturn.destroy();
  });

  it('rejects mid-game seat join cleanly on Decline and resumes turn timer', () => {
    const bus = new MockBus();
    const hostT = new MockTransport('host-peer', bus);
    const daveT = new MockTransport('dave-peer', bus);

    let hostVoteReq: PendingSeatJoinRequest | null = null;
    let daveNotice = '';

    const host = new HostTableController(
      hostT,
      { playerId: 'p_host', nickname: 'Alice', avatar: '👑' },
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onSeatJoinRequest: (r) => {
          hostVoteReq = r;
        }
      },
      { turnTimerSeconds: 0, redealZeroPointInitialHand: false },
      null,
      60_000
    );
    host.startMatch();

    const dave = new GuestTableController(
      daveT,
      { playerId: 'p_dave', nickname: 'Dave', avatar: '🦅' },
      'tok_dave',
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: (m) => {
          daveNotice = m;
        },
        onMidGameJoinPrompt: (p) => {
          dave.confirmMidGameJoin(p.availableSeats[0]!.seat);
        }
      }
    );
    bus.connect('host-peer', 'dave-peer');
    expect(hostVoteReq).not.toBeNull();

    host.voteSeatJoinRequest(hostVoteReq!.requestId, false);
    expect(hostVoteReq).toBeNull();
    expect(dave.getAssignedSeat()).toBeNull();
    expect(daveNotice).toContain('declined');

    host.destroy();
    dave.destroy();
  });

  it('NativeLanTransport replays already-connected lan_host so GuestTableController joins after connectToHost resolves', async () => {
    // Reproduces the exact Android LanTablePlugin timing where connectToHost() fires peerJoined
    // BEFORE resolving and BEFORE GuestTableController subscribes to onPeerJoin().
    const hostListeners = new Map<string, Set<(d: Record<string, unknown>) => void>>();
    const guestListeners = new Map<string, Set<(d: Record<string, unknown>) => void>>();

    const emit = (
      map: Map<string, Set<(d: Record<string, unknown>) => void>>,
      ev: string,
      data: Record<string, unknown>
    ) => {
      for (const cb of map.get(ev) ?? []) cb(data);
    };

    const makePlugin = (
      myListeners: Map<string, Set<(d: Record<string, unknown>) => void>>,
      remoteListeners: Map<string, Set<(d: Record<string, unknown>) => void>>,
      remotePeerId: string
    ) => ({
      startHost: async () => ({ port: 41234, hostIp: '192.168.43.10' }),
      stopHost: async () => {},
      startDiscovery: async () => {},
      stopDiscovery: async () => {},
      connectToHost: async () => {
        // Native Java emits peerJoined BEFORE resolving connectToHost!
        emit(myListeners, 'peerJoined', { peerId: 'lan_host' });
        emit(remoteListeners, 'peerJoined', { peerId: 'lan_peer_1' });
      },
      disconnect: async () => {},
      sendToPeer: async ({ payload }: { peerId: string; payload: string }) => {
        emit(remoteListeners, 'peerMessage', { peerId: remotePeerId, payload });
      },
      broadcast: async ({ payload }: { payload: string }) => {
        emit(remoteListeners, 'peerMessage', { peerId: remotePeerId, payload });
      },
      addListener: async (eventName: string, cb: (d: Record<string, unknown>) => void) => {
        if (!myListeners.has(eventName)) myListeners.set(eventName, new Set());
        myListeners.get(eventName)!.add(cb);
        return { remove: () => myListeners.get(eventName)?.delete(cb) };
      }
    });

    const g = globalThis as Record<string, unknown>;
    const prevCap = g.Capacitor;
    try {
      // 1. Host starts LAN table
      g.Capacitor = {
        isNativePlatform: () => true,
        Plugins: { LanTable: makePlugin(hostListeners, guestListeners, 'lan_host') }
      };
      const hostTransport = await NativeLanTransport.createHost('ROYAL-7K9M', 'HostPhone');
      let hostLobby: LobbySnapshot | null = null;
      const host = new HostTableController(
        hostTransport,
        { playerId: 'p_lan_host', nickname: 'HostPhone', avatar: 'p1' },
        {
          onLobbyChange: (l) => (hostLobby = l),
          onViewChange: () => {},
          onEmote: () => {},
          onNotice: () => {}
        }
      );

      // 2. Guest taps discovered room -> joinHost resolves AFTER peerJoined fired
      g.Capacitor = {
        isNativePlatform: () => true,
        Plugins: { LanTable: makePlugin(guestListeners, hostListeners, 'lan_peer_1') }
      };
      const guestTransport = await NativeLanTransport.joinHost({
        serviceName: 'T29|ROYAL-7K9M|HostPhone',
        hostName: 'HostPhone',
        hostIp: '192.168.43.10',
        port: 41234,
        roomCode: 'ROYAL-7K9M'
      });

      let guestLobby: LobbySnapshot | null = null;
      const guest = new GuestTableController(
        guestTransport,
        { playerId: 'p_lan_guest', nickname: 'Brother', avatar: 'p2' },
        'tok_brother_1234',
        {
          onLobbyChange: (l) => (guestLobby = l),
          onViewChange: () => {},
          onEmote: () => {},
          onNotice: () => {}
        }
      );

      // Flush microtask replay of connectedPeers -> JOIN_REQUEST -> JOIN_ACCEPTED
      await Promise.resolve();
      await Promise.resolve();

      expect(guest.getAssignedSeat()).toBe(1);
      expect(hostLobby!.seats[1].nickname).toBe('Brother');
      expect(guestLobby!.roomCode).toBe('ROYAL-7K9M');

      host.destroy();
      guest.destroy();
    } finally {
      if (prevCap === undefined) delete g.Capacitor;
      else g.Capacitor = prevCap;
    }
  });

  it('hands over host authority to the next human player even when host leaves in the lobby', () => {
    const bus = new MockBus();
    const hostT = new MockTransport('host-peer', bus);
    const guestT = new MockTransport('guest-peer', bus);
    const host = new HostTableController(
      hostT,
      { playerId: 'p_host', nickname: 'Host', avatar: 'p1' },
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {}
      },
      { minBid: 15, turnTimerSeconds: 45 },
      null,
      10
    );

    let becameHostReason: string | null = null;
    let receivedLobby: LobbySnapshot | null = null;
    const guest = new GuestTableController(
      guestT,
      { playerId: 'p_guest', nickname: 'Guest', avatar: 'p2' },
      'tok_guest_123456',
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {},
        onBecomeHost: (_cp, reason, lastLobby) => {
          becameHostReason = reason;
          receivedLobby = lastLobby ?? null;
        }
      }
    );

    bus.connect('host-peer', 'guest-peer');
    expect(guest.getAssignedSeat()).toBe(1);

    // Host leaves BEFORE match starts -> must hand over host to the human guest
    host.destroy();

    expect(becameHostReason).toBe('HOST_LEFT');
    expect(receivedLobby).not.toBeNull();
    expect(receivedLobby!.rules.minBid).toBe(15);
    expect(receivedLobby!.rules.turnTimerSeconds).toBe(45);

    // New host initializes from restoredLobby keeping rules & own seat while previous host reverts to bot
    const newBus = new MockBus();
    const newHostT = new MockTransport('new-host-peer', newBus);
    const newHost = new HostTableController(
      newHostT,
      { playerId: 'p_guest', nickname: 'Guest', avatar: 'p2' },
      {
        onLobbyChange: () => {},
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {}
      },
      {},
      null,
      10,
      receivedLobby
    );

    const newLobby = newHost.getLobby();
    expect(newLobby.rules.minBid).toBe(15);
    expect(newLobby.seats[1].playerId).toBe('p_guest');
    expect(newLobby.seats[1].isHost).toBe(true);
    expect(newLobby.seats[0].isBot).toBe(true);

    newHost.destroy();
    guest.destroy();
  });

  it('clears readySeats on host and guests after auto-start and Deal Now so Ready works on every subsequent hand', () => {
    const bus = new MockBus();
    const hostT = new MockTransport('host-peer', bus);
    const bobT = new MockTransport('bob-peer', bus);

    let hostLobby: LobbySnapshot | null = null;
    let bobLobby: LobbySnapshot | null = null;

    const host = new HostTableController(
      hostT,
      { playerId: 'p_host', nickname: 'Alice', avatar: 'p1' },
      {
        onLobbyChange: (l) => (hostLobby = l),
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {}
      },
      { turnTimerSeconds: 0, redealZeroPointInitialHand: false },
      null,
      60_000
    );

    const bob = new GuestTableController(
      bobT,
      { playerId: 'p_bob', nickname: 'Bob', avatar: 'p2' },
      'tok_bob',
      {
        onLobbyChange: (l) => (bobLobby = l),
        onViewChange: () => {},
        onEmote: () => {},
        onNotice: () => {}
      }
    );

    bus.connect('host-peer', 'bob-peer');
    host.startMatch();

    const forceScoredHandOver = () => {
      const snap = host.exportSnapshot();
      const hand = snap.match!.hand!;
      host.restoreSnapshot({
        rules: snap.rules,
        hostSeat: 0,
        match: {
          ...snap.match!,
          hand: {
            ...hand,
            phase: 'HAND_OVER' as const,
            outcome: {
              type: 'SCORED' as const,
              biddingTeam: 0 as const,
              bidderPoints: 18,
              defenderPoints: 10,
              effectiveTarget: 17,
              madeContract: true,
              gamePointsDelta: 1,
              isSingleHand: false
            }
          }
        }
      });
    };

    // Hand 1 ends -> Bob clicks Ready -> Host clicks Ready -> Hand 2 auto-starts AND readySeats resets to [] on BOTH clients
    forceScoredHandOver();
    expect(host.exportSnapshot().match?.hand?.handNumber).toBe(1);
    bob.sendReadyNextHand();
    expect(hostLobby!.readySeats).toEqual([1]);
    expect(bobLobby!.readySeats).toEqual([1]);

    host.markHostReady();
    expect(host.exportSnapshot().match?.hand?.handNumber).toBe(2);
    expect(host.exportSnapshot().match?.hand?.phase).toBe('BIDDING');
    expect(hostLobby!.readySeats).toEqual([]);
    expect(bobLobby!.readySeats).toEqual([]);

    // Hand 2 ends -> both Ready buttons are clickable again and auto-start Hand 3!
    forceScoredHandOver();
    host.markHostReady();
    expect(hostLobby!.readySeats).toEqual([0]);
    expect(bobLobby!.readySeats).toEqual([0]);

    bob.sendReadyNextHand();
    expect(host.exportSnapshot().match?.hand?.handNumber).toBe(3);
    expect(host.exportSnapshot().match?.hand?.phase).toBe('BIDDING');
    expect(hostLobby!.readySeats).toEqual([]);
    expect(bobLobby!.readySeats).toEqual([]);

    // Hand 3 ends -> Bob clicks Ready, Host clicks Deal Now -> Hand 4 starts AND readySeats resets to [] on BOTH clients
    forceScoredHandOver();
    bob.sendReadyNextHand();
    expect(bobLobby!.readySeats).toEqual([1]);

    host.submitHostAction({ type: 'START_HAND' });
    expect(host.exportSnapshot().match?.hand?.handNumber).toBe(4);
    expect(hostLobby!.readySeats).toEqual([]);
    expect(bobLobby!.readySeats).toEqual([]);

    host.destroy();
    bob.destroy();
  });

  it('seamlessly auto-reseats same-session reconnects, retries Ready across reconnects, and ignores stray non-host kicks/rejections', () => {
    vi.useFakeTimers();
    try {
      const bus = new MockBus();
      const hostT = new MockTransport('host-peer', bus);
      const bobT = new MockTransport('bob-peer', bus);

      let bobRejectedCount = 0;
      let bobPromptCount = 0;
      let bobLobby: LobbySnapshot | null = null;

      const host = new HostTableController(
        hostT,
        { playerId: 'p_host', nickname: 'Alice', avatar: 'p1' },
        { onLobbyChange: () => {}, onViewChange: () => {}, onEmote: () => {}, onNotice: () => {} },
        { turnTimerSeconds: 0, redealZeroPointInitialHand: false },
        null,
        60_000
      );

      const bob = new GuestTableController(
        bobT,
        { playerId: 'p_bob', nickname: 'Bob', avatar: 'p2' },
        'tok_bob',
        {
          onLobbyChange: (l) => (bobLobby = l),
          onViewChange: () => {},
          onEmote: () => {},
          onNotice: () => {},
          onJoinRejected: () => {
            bobRejectedCount++;
          },
          onMidGameJoinPrompt: () => {
            bobPromptCount++;
          }
        }
      );

      bus.connect('host-peer', 'bob-peer');
      host.startMatch();

      // Stray KICKED or JOIN_REJECTED from a non-host peer must be ignored
      const rogueT = new MockTransport('rogue-peer', bus);
      bus.connect('rogue-peer', 'bob-peer');
      rogueT.sendToPeer('bob-peer', {
        type: 'JOIN_REJECTED',
        reason: 'ROOM_FULL',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: 'Stray rejection'
      });
      rogueT.sendToPeer('bob-peer', { type: 'KICKED', reason: 'Rogue kick' });
      expect(bobRejectedCount).toBe(0);
      expect(bob.getAssignedSeat()).toBe(1);

      // Force HAND_OVER, then simulate Bob's WebRTC link flickering right as Bob clicks Ready!
      const snap = host.exportSnapshot();
      const hand = snap.match!.hand!;
      host.restoreSnapshot({
        rules: snap.rules,
        hostSeat: 0,
        match: {
          ...snap.match!,
          hand: {
            ...hand,
            phase: 'HAND_OVER' as const,
            outcome: {
              type: 'SCORED' as const,
              biddingTeam: 0 as const,
              bidderPoints: 18,
              defenderPoints: 10,
              effectiveTarget: 17,
              madeContract: true,
              gamePointsDelta: 1,
              isSingleHand: false
            }
          }
        }
      });

      host.markHostReady();
      // Bob's peer link drops right before Bob taps Ready
      hostT.triggerLeave('bob-peer');
      bobT.triggerLeave('host-peer');
      bob.sendReadyNextHand();

      // Bob reconnects 1.5s later with the same sessionToken -> auto-reseats with ZERO modal AND retries Ready -> auto-starts Hand 2!
      vi.advanceTimersByTime(1500);
      bus.connect('host-peer', 'bob-peer');

      expect(bobPromptCount).toBe(0);
      expect(host.exportSnapshot().match?.hand?.handNumber).toBe(2);
      expect(host.exportSnapshot().match?.hand?.phase).toBe('BIDDING');
      expect(bobLobby!.readySeats).toEqual([]);

      host.destroy();
      bob.destroy();
      rogueT.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
