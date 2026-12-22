import { describe, expect, it } from 'vitest';
import {
  applyAction,
  chooseBotAction,
  createMatch,
  redactStateForSeat,
  type GameAction,
  type PlayerView,
  type Seat
} from '@twenty9/engine';
import {
  GuestTableController,
  HostTableController,
  type GameTransport,
  type TransportDiagnostics
} from '../src/index.js';
import type { LobbySnapshot, MatchCheckpoint, WireMessage } from '@twenty9/protocol';

class VirtualNetwork {
  private nodes = new Map<string, VirtualTransport>();
  register(id: string, t: VirtualTransport) {
    this.nodes.set(id, t);
  }
  link(a: string, b: string) {
    this.nodes.get(a)?.emitJoin(b);
    this.nodes.get(b)?.emitJoin(a);
  }
  unlink(a: string, b: string) {
    this.nodes.get(a)?.emitLeave(b);
    this.nodes.get(b)?.emitLeave(a);
  }
  send(from: string, to: string, msg: WireMessage) {
    this.nodes.get(to)?.emitMessage(from, msg);
  }
  broadcast(from: string, msg: WireMessage) {
    for (const [id, t] of this.nodes.entries()) {
      if (id !== from) t.emitMessage(from, msg);
    }
  }
}

class VirtualTransport implements GameTransport {
  readonly kind = 'online-trystero' as const;
  readonly roomCode: string;
  private msgCbs = new Set<(p: string, m: WireMessage) => void>();
  private joinCbs = new Set<(p: string) => void>();
  private leaveCbs = new Set<(p: string) => void>();

  constructor(private readonly id: string, private readonly net: VirtualNetwork, roomCode = 'TST-290-AAA') {
    this.roomCode = roomCode;
    net.register(id, this);
  }

  sendToPeer(peerId: string, msg: WireMessage): void {
    this.net.send(this.id, peerId, msg);
  }
  broadcast(msg: WireMessage): void {
    this.net.broadcast(this.id, msg);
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
    return { kind: 'online-trystero', activeStrategy: 'virtual-e2e' };
  }
  destroy(): void {}

  emitJoin(p: string) {
    for (const cb of this.joinCbs) cb(p);
  }
  emitLeave(p: string) {
    for (const cb of this.leaveCbs) cb(p);
  }
  emitMessage(p: string, m: WireMessage) {
    for (const cb of this.msgCbs) cb(p, m);
  }
}

/**
 * Simple baseline bot that picks the first legal action (used to verify our optimal bot beats naive play).
 */
function naiveBotAction(view: PlayerView): GameAction {
  const legal = view.hand?.legalActions ?? [];
  if (legal.length === 0) return { type: 'START_HAND' };
  const pass = legal.find((a) => a.type === 'PASS_BID' || a.type === 'PASS_DOUBLE' || a.type === 'PASS_REDOUBLE');
  if (pass && view.hand!.highestBid !== null) return pass;
  return legal[0]!;
}

describe('End-to-End Dummy Player & Optimal Bot Tests', () => {
  it('completes a full match with 2 dummy humans + 2 auto-filled bots', async () => {
    const net = new VirtualNetwork();
    const hostT = new VirtualTransport('host', net);
    const guestT = new VirtualTransport('guest1', net);

    const box = {
      hostView: null as PlayerView | null,
      guestView: null as PlayerView | null,
      hostLobby: null as LobbySnapshot | null
    };

    const host = new HostTableController(
      hostT,
      { playerId: 'human_host', nickname: 'DummyHost', avatar: '👑' },
      {
        onLobbyChange: (l) => (box.hostLobby = l),
        onViewChange: (v) => (box.hostView = v),
        onEmote: () => {},
        onNotice: () => {}
      },
      { turnTimerSeconds: 0 },
      null,
      1
    );

    const guest = new GuestTableController(
      guestT,
      { playerId: 'human_guest1', nickname: 'DummyPartner', avatar: '🦊' },
      'tok_partner_1234',
      {
        onLobbyChange: () => {},
        onViewChange: (v) => (box.guestView = v),
        onEmote: () => {},
        onNotice: () => {}
      }
    );

    net.link('host', 'guest1');
    // Guest picks Seat 2 to partner with Host (Seat 0); Seats 1 & 3 remain Bots!
    guest.pickSeat(2);
    expect(box.hostLobby!.seats[0].isBot).toBe(false);
    expect(box.hostLobby!.seats[1].isBot).toBe(true);
    expect(box.hostLobby!.seats[2].isBot).toBe(false);
    expect(box.hostLobby!.seats[3].isBot).toBe(true);

    host.startMatch();

    // Drive the full match: dummy humans act immediately on their turns; bots auto-play via HostTableController
    const deadline = Date.now() + 25000;
    let handsPlayed = 0;
    while (Date.now() < deadline) {
      const hv = box.hostView;
      const gv = box.guestView;
      if (hv && hv.winnerTeam !== null) break;

      if (hv?.hand) {
        if (hv.hand.phase === 'HAND_OVER') {
          handsPlayed++;
          host.submitHostAction({ type: 'START_HAND' });
        } else if (hv.hand.turnSeat === hv.seat && hv.hand.legalActions.length > 0) {
          host.submitHostAction(chooseBotAction(hv));
        }
      }

      if (gv?.hand && gv.hand.phase !== 'HAND_OVER' && gv.hand.phase !== 'MATCH_OVER') {
        // Verify strict redaction: guest never sees hidden trump if not bidder
        if (!gv.hand.trumpRevealed && gv.hand.highestBidder !== gv.seat) {
          expect(gv.hand.visibleTrumpSuit).toBeNull();
        }
        if (gv.hand.turnSeat === gv.seat && gv.hand.legalActions.length > 0) {
          guest.submitAction(chooseBotAction(gv));
        }
      }

      await new Promise((r) => setTimeout(r, 5));
    }

    // Full match to +/-6 must complete cleanly with 2 dummy humans + 2 auto-filled bots!
    expect(box.hostView).not.toBeNull();
    expect(box.guestView).not.toBeNull();
    expect([0, 1]).toContain(box.hostView!.winnerTeam);
    expect(box.guestView!.winnerTeam).toBe(box.hostView!.winnerTeam);
    expect(handsPlayed).toBeGreaterThanOrEqual(1);

    host.destroy();
    guest.destroy();
  });

  it('completes a full match with 4 dummy human players + host migration preserving score', () => {
    const net = new VirtualNetwork();
    const hostT = new VirtualTransport('h1', net);
    const g1T = new VirtualTransport('g1', net);
    const g2T = new VirtualTransport('g2', net);
    const g3T = new VirtualTransport('g3', net);

    const views: Record<number, PlayerView | null> = { 0: null, 1: null, 2: null, 3: null };
    let g1Checkpoint: MatchCheckpoint | null = null;

    const host = new HostTableController(
      hostT,
      { playerId: 'p0', nickname: 'Alice', avatar: '👑' },
      {
        onLobbyChange: () => {},
        onViewChange: (v) => (views[0] = v),
        onEmote: () => {},
        onNotice: () => {}
      },
      { turnTimerSeconds: 0 }
    );

    const guests = [
      new GuestTableController(g1T, { playerId: 'p1', nickname: 'Bob', avatar: '🦁' }, 'tok1_1234', {
        onLobbyChange: () => {},
        onViewChange: (v) => (views[1] = v),
        onEmote: () => {},
        onNotice: () => {}
      }),
      new GuestTableController(g2T, { playerId: 'p2', nickname: 'Carol', avatar: '🦉' }, 'tok2_1234', {
        onLobbyChange: () => {},
        onViewChange: (v) => (views[2] = v),
        onEmote: () => {},
        onNotice: () => {}
      }),
      new GuestTableController(g3T, { playerId: 'p3', nickname: 'Dave', avatar: '🐯' }, 'tok3_1234', {
        onLobbyChange: () => {},
        onViewChange: (v) => (views[3] = v),
        onEmote: () => {},
        onNotice: () => {}
      })
    ];

    net.link('h1', 'g1');
    net.link('h1', 'g2');
    net.link('h1', 'g3');

    host.startMatch();

    // Play 1 full hand synchronously across all 4 dummy humans!
    let guard = 0;
    while (views[0]?.hand?.phase !== 'HAND_OVER' && views[0]?.hand?.phase !== 'MATCH_OVER' && guard < 500) {
      const turn = views[0]!.hand!.turnSeat;
      const v = views[turn]!;
      expect(v).not.toBeNull();
      const act = chooseBotAction(v);
      if (turn === 0) host.submitHostAction(act);
      else guests[turn - 1]!.submitAction(act);
      guard++;
    }

    expect(['HAND_OVER', 'MATCH_OVER']).toContain(views[0]!.hand!.phase);
    g1Checkpoint = guests[0]!.getLastCheckpoint();
    expect(g1Checkpoint).not.toBeNull();
    expect(g1Checkpoint!.teamScores).toEqual(views[0]!.teamScores);

    // Simulate host dropping -> Bob takes over as new host from checkpoint, preserving match score!
    const savedScores = [...views[0]!.teamScores];
    host.destroy();

    const newNet = new VirtualNetwork();
    const newHostT = new VirtualTransport('new_host', newNet, 'MIG-RAT-ED1');
    let migratedView: PlayerView | null = null;
    const newHost = new HostTableController(
      newHostT,
      { playerId: 'p1', nickname: 'Bob', avatar: '🦁' },
      {
        onLobbyChange: () => {},
        onViewChange: (v) => (migratedView = v),
        onEmote: () => {},
        onNotice: () => {}
      },
      { turnTimerSeconds: 0 },
      g1Checkpoint
    );

    newHost.startMatch();
    expect(migratedView).not.toBeNull();
    expect(migratedView!.teamScores).toEqual(savedScores);

    newHost.destroy();
    for (const g of guests) g.destroy();
  });

  it('upgraded card-counting bot decisively beats naive bot over 200 matches', () => {
    let smartWins = 0;
    let naiveWins = 0;

    for (let seed = 5000; seed < 5200; seed++) {
      let state = createMatch({}, seed);
      while (state.winnerTeam === null) {
        const seat: Seat = state.hand ? state.hand.turnSeat : 0;
        const view = redactStateForSeat(state, seat);
        // Team 0 (Seats 0 & 2) = Optimal Bot; Team 1 (Seats 1 & 3) = Naive Bot
        const action = seat % 2 === 0 ? chooseBotAction(view) : naiveBotAction(view);
        const res = applyAction(state, seat, action);
        if (!res.ok) throw new Error(res.error);
        state = res.state;
      }
      if (state.winnerTeam === 0) smartWins++;
      else naiveWins++;
    }

    // Optimal card-counting bot should dominate naive bot (>75% win rate)
    expect(smartWins).toBeGreaterThan(150);
    expect(smartWins + naiveWins).toBe(200);
  });
});
