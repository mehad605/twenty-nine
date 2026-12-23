import {
  DEFAULT_RULES,
  applyAction,
  chooseBotAction,
  createMatch,
  getLegalActions,
  redactStateForSeat,
  type GameAction,
  type GameEvent,
  type GameRules,
  type MatchState,
  type PlayerView,
  type Seat
} from '@twenty9/engine';
import {
  PROTOCOL_VERSION,
  isProtocolCompatible,
  type LobbySnapshot,
  type MatchCheckpoint,
  type PlayerIdentity,
  type PresetEmoteId,
  type SeatAssignment,
  type WireMessage
} from '@twenty9/protocol';
import type { GameTransport } from './transport.js';

export interface TableControllerListener {
  onLobbyChange(lobby: LobbySnapshot): void;
  onViewChange(view: PlayerView | null, events: readonly GameEvent[], turnDeadlineMs: number | null): void;
  onEmote(seat: Seat, emote: PresetEmoteId): void;
  onNotice(message: string): void;
  onHostLost?(checkpoint: MatchCheckpoint | null): void;
}

const BOT_NAMES = ['Bot South', 'Bot West', 'Bot North', 'Bot East'];
const BOT_AVATARS = ['🤖', '🦊', '🦉', '🐯'];

/**
 * Authoritative Host Table Controller.
 * Runs the pure rules engine, manages seats/bots/timers, validates all guest intents,
 * and sends each player ONLY their redacted PlayerView.
 */
export class HostTableController {
  private readonly transport: GameTransport;
  private readonly hostIdentity: PlayerIdentity;
  private readonly listener: TableControllerListener;
  private readonly botDelayMs: number;

  private rules: GameRules;
  private locked = false;
  private seats: [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment];
  private peerToSeat = new Map<string, Seat>();
  private seatToPeer = new Map<Seat, string>();
  private playerTokens = new Map<string, string>(); // playerId -> sessionToken for rejoin
  private kickedPlayers = new Set<string>();

  private match: MatchState | null = null;
  private checkpointSeq = 0;
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  private turnTimer: ReturnType<typeof setTimeout> | null = null;
  private hostIdleTimer: ReturnType<typeof setTimeout> | null = null;
  private readySeats = new Set<Seat>();
  private turnDeadlineMs: number | null = null;
  private unsubs: (() => void)[] = [];

  constructor(
    transport: GameTransport,
    hostIdentity: PlayerIdentity,
    listener: TableControllerListener,
    initialRules: Partial<GameRules> = {},
    restoredCheckpoint?: MatchCheckpoint | null,
    botDelayMs = 650
  ) {
    this.transport = transport;
    this.hostIdentity = hostIdentity;
    this.listener = listener;
    this.botDelayMs = botDelayMs;
    this.rules = restoredCheckpoint
      ? { ...restoredCheckpoint.rules }
      : { ...DEFAULT_RULES, ...initialRules };

    if (restoredCheckpoint) {
      // Preserve every player's original seat/team across host handover so rejoining players return to their exact seat
      this.seats = restoredCheckpoint.seats.map((entry) => {
        if (entry.playerId === hostIdentity.playerId) {
          return {
            ...entry,
            nickname: hostIdentity.nickname || entry.nickname,
            avatar: hostIdentity.avatar,
            isBot: false,
            isHost: true,
            connected: true
          };
        }
        if (entry.playerId !== null && !entry.isBot) {
          return {
            ...entry,
            isHost: false,
            connected: false
          };
        }
        return { ...entry, isHost: false };
      }) as [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment];
    } else {
      this.seats = [0, 1, 2, 3].map((idx) => {
        const s = idx as Seat;
        if (s === 0) {
          return {
            seat: 0,
            playerId: hostIdentity.playerId,
            nickname: hostIdentity.nickname || 'Host',
            avatar: hostIdentity.avatar,
            isBot: false,
            isHost: true,
            connected: true
          };
        }
        return {
          seat: s,
          playerId: null,
          nickname: BOT_NAMES[s]!,
          avatar: BOT_AVATARS[s]!,
          isBot: true,
          isHost: false,
          connected: true
        };
      }) as [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment];
    }

    if (restoredCheckpoint) {
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) | 0;
      const fresh = createMatch(this.rules, seed);
      this.match = {
        ...fresh,
        teamScores: [...restoredCheckpoint.teamScores] as [number, number],
        completedHandsCount: restoredCheckpoint.completedHandsCount
      };
      this.checkpointSeq = restoredCheckpoint.checkpointSeq + 1;
    }

    this.unsubs.push(
      transport.onMessage((peerId, msg) => this.handlePeerMessage(peerId, msg)),
      transport.onPeerLeave((peerId) => this.handlePeerLeave(peerId))
    );

    this.emitLobby();
  }

  getLobby(): LobbySnapshot {
    return {
      roomCode: this.transport.roomCode,
      locked: this.locked,
      rules: this.rules,
      seats: [...this.seats] as [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment],
      inMatch: this.match !== null,
      hostPlayerId: this.hostIdentity.playerId,
      readySeats: [...this.readySeats]
    };
  }

  getHostSeat(): Seat {
    const found = this.seats.find((s) => s.playerId === this.hostIdentity.playerId);
    return found ? found.seat : 0;
  }

  updateRules(partial: Partial<GameRules>): void {
    if (this.match !== null) return;
    this.rules = { ...this.rules, ...partial };
    this.emitLobby();
  }

  setLocked(locked: boolean): void {
    this.locked = locked;
    this.emitLobby();
  }

  kickSeat(seat: Seat): void {
    const target = this.seats[seat];
    if (target.isHost || target.isBot) return;
    if (target.playerId) {
      this.kickedPlayers.add(target.playerId);
    }
    const peerId = this.seatToPeer.get(seat);
    if (peerId) {
      this.transport.sendToPeer(peerId, { type: 'KICKED', reason: 'Removed by host' });
      this.peerToSeat.delete(peerId);
      this.seatToPeer.delete(seat);
    }
    this.seats[seat] = {
      seat,
      playerId: null,
      nickname: BOT_NAMES[seat]!,
      avatar: BOT_AVATARS[seat]!,
      isBot: true,
      isHost: false,
      connected: true
    };
    this.emitLobby();
    this.scheduleTurnAndBots();
  }

  moveHostToSeat(targetSeat: Seat): void {
    if (this.match !== null) return;
    const currentSeat = this.getHostSeat();
    if (currentSeat === targetSeat) return;
    const target = this.seats[targetSeat];
    if (!target.isBot) return; // only swap into bot/open seat

    const hostEntry = { ...this.seats[currentSeat], seat: targetSeat };
    this.seats[currentSeat] = {
      seat: currentSeat,
      playerId: null,
      nickname: BOT_NAMES[currentSeat]!,
      avatar: BOT_AVATARS[currentSeat]!,
      isBot: true,
      isHost: false,
      connected: true
    };
    this.seats[targetSeat] = hostEntry;
    this.emitLobby();
  }

  startMatch(): void {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) | 0;
    const base = this.match && this.match.winnerTeam === null
      ? this.match
      : createMatch(this.rules, seed);
    const res = applyAction(base, 0, { type: 'START_HAND' });
    if (!res.ok) {
      this.listener.onNotice(res.error);
      return;
    }
    this.match = res.state;
    this.emitLobby();
    this.broadcastViews(res.events);
    this.scheduleTurnAndBots();
  }

  rematch(): void {
    this.match = null;
    this.startMatch();
  }

  exportSnapshot(): { rules: GameRules; match: MatchState | null; hostSeat: Seat } {
    return {
      rules: this.rules,
      match: this.match,
      hostSeat: this.getHostSeat()
    };
  }

  restoreSnapshot(snapshot: { rules?: GameRules; match?: MatchState | null; hostSeat?: Seat }): void {
    if (snapshot.rules) {
      this.rules = { ...this.rules, ...snapshot.rules };
    }
    if (snapshot.hostSeat !== undefined && snapshot.hostSeat !== this.getHostSeat()) {
      this.moveHostToSeat(snapshot.hostSeat);
    }
    this.match = snapshot.match ?? null;
    this.emitLobby();
    if (this.match) {
      this.broadcastViews([]);
      this.scheduleTurnAndBots();
    }
  }

  submitHostAction(action: GameAction): void {
    const seat = this.getHostSeat();
    if (action.type === 'START_HAND') {
      this.readySeats.clear();
      this.clearHostIdleTimer();
    }
    this.processAction(seat, action);
  }

  markHostReady(): void {
    this.markSeatReady(this.getHostSeat());
  }

  sendEmote(emote: PresetEmoteId): void {
    const seat = this.getHostSeat();
    this.listener.onEmote(seat, emote);
    this.transport.broadcast({ type: 'EMOTE', seat, emote });
  }

  destroy(): void {
    // Immediately hand over host authority to the next connected human player when host leaves
    const nextHost = this.seats.find((s) => !s.isBot && !s.isHost && s.connected && s.playerId);
    if (nextHost && this.match) {
      this.broadcastCheckpoint();
      this.transport.broadcast({
        type: 'HOST_HANDOVER',
        nextHostPlayerId: nextHost.playerId,
        reason: 'HOST_LEFT'
      });
    }
    this.clearTimers();
    this.clearHostIdleTimer();
    for (const u of this.unsubs) u();
    this.unsubs = [];
    this.transport.destroy();
  }

  private clearTimers(): void {
    if (this.botTimer) clearTimeout(this.botTimer);
    if (this.turnTimer) clearTimeout(this.turnTimer);
    this.botTimer = null;
    this.turnTimer = null;
  }

  private clearHostIdleTimer(): void {
    if (this.hostIdleTimer) clearTimeout(this.hostIdleTimer);
    this.hostIdleTimer = null;
  }

  private markSeatReady(seat: Seat): void {
    if (!this.match || !this.match.hand || this.match.hand.phase !== 'HAND_OVER') return;
    this.readySeats.add(seat);
    this.emitLobby();

    const connectedHumans = this.seats.filter((s) => !s.isBot && s.connected);
    const allReady = connectedHumans.every((s) => this.readySeats.has(s.seat));
    if (allReady) {
      this.readySeats.clear();
      this.clearHostIdleTimer();
      this.processAction(this.getHostSeat(), { type: 'START_HAND' });
      return;
    }

    // If all non-host connected humans are ready but host hasn't clicked Ready/Deal, start 30s handover timer
    const hostSeat = this.getHostSeat();
    const otherHumans = connectedHumans.filter((s) => s.seat !== hostSeat);
    const allOthersReady = otherHumans.length > 0 && otherHumans.every((s) => this.readySeats.has(s.seat));
    if (allOthersReady && !this.readySeats.has(hostSeat) && !this.hostIdleTimer) {
      this.listener.onNotice('All other players are ready — deal within 30s or host passes to another player.');
      this.hostIdleTimer = setTimeout(() => {
        this.hostIdleTimer = null;
        if (!this.match || this.match.hand?.phase !== 'HAND_OVER') return;
        const nextHost = this.seats.find((s) => !s.isBot && !s.isHost && s.connected && this.readySeats.has(s.seat));
        if (nextHost && nextHost.playerId) {
          this.broadcastCheckpoint();
          this.transport.broadcast({
            type: 'HOST_HANDOVER',
            nextHostPlayerId: nextHost.playerId,
            reason: 'HOST_IDLE'
          });
          this.listener.onNotice(`Host idle for 30s — handed over to ${nextHost.nickname}.`);
        }
      }, 30_000);
    }
  }

  private handlePeerMessage(peerId: string, msg: WireMessage): void {
    switch (msg.type) {
      case 'JOIN_REQUEST':
        this.handleJoinRequest(peerId, msg);
        break;
      case 'PICK_SEAT':
        this.handlePickSeat(peerId, msg.seat);
        break;
      case 'ACTION_INTENT': {
        const seat = this.peerToSeat.get(peerId);
        if (seat === undefined) return;
        const ok = this.processAction(seat, msg.action);
        if (!ok) {
          this.transport.sendToPeer(peerId, {
            type: 'ACTION_REJECTED',
            seq: msg.seq,
            error: 'Illegal action'
          });
        }
        break;
      }
      case 'EMOTE': {
        const seat = this.peerToSeat.get(peerId);
        if (seat === undefined) return;
        this.listener.onEmote(seat, msg.emote);
        this.transport.broadcast({ type: 'EMOTE', seat, emote: msg.emote });
        break;
      }
      case 'READY_NEXT_HAND': {
        const seat = this.peerToSeat.get(peerId);
        if (seat === undefined) return;
        this.markSeatReady(seat);
        break;
      }
      case 'PING':
        this.transport.sendToPeer(peerId, { type: 'PONG', ts: msg.ts });
        break;
    }
  }

  private handleJoinRequest(
    peerId: string,
    msg: Extract<WireMessage, { type: 'JOIN_REQUEST' }>
  ): void {
    if (!isProtocolCompatible(msg.protocolVersion)) {
      this.transport.sendToPeer(peerId, {
        type: 'JOIN_REJECTED',
        reason: 'VERSION_MISMATCH',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: `App version mismatch (host protocol ${PROTOCOL_VERSION}, yours ${msg.protocolVersion}). Please update.`
      });
      return;
    }

    if (this.kickedPlayers.has(msg.identity.playerId)) {
      this.transport.sendToPeer(peerId, {
        type: 'JOIN_REJECTED',
        reason: 'KICKED',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: 'You were removed from this table.'
      });
      return;
    }

    // Check if this player is rejoining an existing seat
    const existingSeat = this.seats.find(
      (s) => s.playerId === msg.identity.playerId
    );
    if (existingSeat) {
      const savedToken = this.playerTokens.get(msg.identity.playerId);
      if (!savedToken || savedToken === msg.sessionToken) {
        const oldPeer = this.seatToPeer.get(existingSeat.seat);
        if (oldPeer && oldPeer !== peerId) {
          this.peerToSeat.delete(oldPeer);
        }
        this.peerToSeat.set(peerId, existingSeat.seat);
        this.seatToPeer.set(existingSeat.seat, peerId);
        this.seats[existingSeat.seat] = {
          ...existingSeat,
          nickname: msg.identity.nickname,
          avatar: msg.identity.avatar,
          connected: true
        };
        this.transport.sendToPeer(peerId, {
          type: 'JOIN_ACCEPTED',
          protocolVersion: PROTOCOL_VERSION,
          assignedSeat: existingSeat.seat,
          lobby: this.getLobby()
        });
        this.emitLobby();
        if (this.match) {
          this.transport.sendToPeer(peerId, {
            type: 'STATE_VIEW',
            view: redactStateForSeat(this.match, existingSeat.seat),
            recentEvents: [],
            turnDeadlineMs: this.turnDeadlineMs
          });
        }
        this.listener.onNotice(`${msg.identity.nickname} rejoined Seat ${existingSeat.seat + 1}.`);
        return;
      }
    }

    if (this.locked) {
      this.transport.sendToPeer(peerId, {
        type: 'JOIN_REJECTED',
        reason: 'ROOM_LOCKED',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: 'Room is locked by the host.'
      });
      return;
    }

    // Find an open (bot) seat
    let openSeat: Seat | null = null;
    if (msg.preferredSeat !== undefined && this.seats[msg.preferredSeat].isBot) {
      openSeat = msg.preferredSeat;
    } else {
      const found = this.seats.find((s) => s.isBot);
      openSeat = found ? found.seat : null;
    }

    if (openSeat === null) {
      this.transport.sendToPeer(peerId, {
        type: 'JOIN_REJECTED',
        reason: 'ROOM_FULL',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: 'Table is full.'
      });
      return;
    }

    this.playerTokens.set(msg.identity.playerId, msg.sessionToken);
    this.peerToSeat.set(peerId, openSeat);
    this.seatToPeer.set(openSeat, peerId);
    this.seats[openSeat] = {
      seat: openSeat,
      playerId: msg.identity.playerId,
      nickname: msg.identity.nickname,
      avatar: msg.identity.avatar,
      isBot: false,
      isHost: false,
      connected: true
    };

    this.transport.sendToPeer(peerId, {
      type: 'JOIN_ACCEPTED',
      protocolVersion: PROTOCOL_VERSION,
      assignedSeat: openSeat,
      lobby: this.getLobby()
    });
    this.emitLobby();
    if (this.match) {
      this.transport.sendToPeer(peerId, {
        type: 'STATE_VIEW',
        view: redactStateForSeat(this.match, openSeat),
        recentEvents: [],
        turnDeadlineMs: this.turnDeadlineMs
      });
    }
  }

  private handlePickSeat(peerId: string, targetSeat: Seat): void {
    if (this.match !== null) return;
    const currentSeat = this.peerToSeat.get(peerId);
    if (currentSeat === undefined || currentSeat === targetSeat) return;
    if (!this.seats[targetSeat].isBot) return;

    const moving = { ...this.seats[currentSeat], seat: targetSeat };
    this.seats[currentSeat] = {
      seat: currentSeat,
      playerId: null,
      nickname: BOT_NAMES[currentSeat]!,
      avatar: BOT_AVATARS[currentSeat]!,
      isBot: true,
      isHost: false,
      connected: true
    };
    this.seats[targetSeat] = moving;
    this.peerToSeat.set(peerId, targetSeat);
    this.seatToPeer.delete(currentSeat);
    this.seatToPeer.set(targetSeat, peerId);
    this.emitLobby();
  }

  private handlePeerLeave(peerId: string): void {
    const seat = this.peerToSeat.get(peerId);
    if (seat === undefined) return;
    this.peerToSeat.delete(peerId);
    if (this.seatToPeer.get(seat) === peerId) {
      this.seatToPeer.delete(seat);
    }
    const existing = this.seats[seat];
    // Keep seat reserved during match so guest can ONLY rejoin their original seat/team, while bot plays immediately
    if (this.match !== null) {
      this.seats[seat] = { ...existing, connected: false };
      this.listener.onNotice(`${existing.nickname} disconnected — bot playing their seat until they rejoin.`);
      this.emitLobby();
      this.scheduleTurnAndBots();
      return;
    } else {
      this.seats[seat] = {
        seat,
        playerId: null,
        nickname: BOT_NAMES[seat]!,
        avatar: BOT_AVATARS[seat]!,
        isBot: true,
        isHost: false,
        connected: true
      };
    }
    this.emitLobby();
    this.scheduleTurnAndBots();
  }

  private processAction(seat: Seat, action: GameAction): boolean {
    if (!this.match) return false;
    const res = applyAction(this.match, seat, action);
    if (!res.ok) return false;

    this.match = res.state;
    this.clearTimers();
    this.broadcastViews(res.events);

    // Emit checkpoint on hand end for host-migration recovery
    if (
      this.match.hand?.phase === 'HAND_OVER' ||
      this.match.hand?.phase === 'MATCH_OVER'
    ) {
      this.broadcastCheckpoint();
    }

    this.scheduleTurnAndBots();
    return true;
  }

  private broadcastViews(events: readonly GameEvent[]): void {
    if (!this.match) return;
    const hand = this.match.hand;
    const timerSecs = this.rules.turnTimerSeconds;
    const isInteractive =
      hand !== null &&
      hand.phase !== 'HAND_OVER' &&
      hand.phase !== 'MATCH_OVER';

    this.turnDeadlineMs =
      isInteractive && timerSecs > 0 ? Date.now() + timerSecs * 1000 : null;

    // Host's own redacted view
    const hostSeat = this.getHostSeat();
    this.listener.onViewChange(
      redactStateForSeat(this.match, hostSeat),
      events,
      this.turnDeadlineMs
    );

    // Each connected guest receives ONLY their own redacted view
    for (const [seat, peerId] of this.seatToPeer.entries()) {
      this.transport.sendToPeer(peerId, {
        type: 'STATE_VIEW',
        view: redactStateForSeat(this.match, seat),
        recentEvents: events,
        turnDeadlineMs: this.turnDeadlineMs
      });
    }
  }

  private broadcastCheckpoint(): void {
    if (!this.match) return;
    const cp: MatchCheckpoint = {
      checkpointSeq: ++this.checkpointSeq,
      rules: this.rules,
      teamScores: [...this.match.teamScores] as [number, number],
      completedHandsCount: this.match.completedHandsCount,
      nextDealer: this.match.hand ? this.match.hand.dealer : 0,
      seats: [...this.seats] as [SeatAssignment, SeatAssignment, SeatAssignment, SeatAssignment]
    };
    this.transport.broadcast({ type: 'CHECKPOINT', checkpoint: cp });
  }

  private emitLobby(): void {
    const lobby = this.getLobby();
    this.listener.onLobbyChange(lobby);
    this.transport.broadcast({ type: 'LOBBY_UPDATE', lobby });
  }

  private scheduleTurnAndBots(): void {
    this.clearTimers();
    if (!this.match || this.match.winnerTeam !== null || !this.match.hand) return;

    const phase = this.match.hand.phase;
    if (phase === 'HAND_OVER' && this.match.hand.outcome?.type === 'REDEAL') {
      // Smoothly auto-redeal after giving players time to read the redeal reason
      const redealDelay = this.botDelayMs > 50 ? 2500 : this.botDelayMs;
      this.botTimer = setTimeout(() => {
        if (!this.match || this.match.hand?.phase !== 'HAND_OVER') return;
        this.processAction(0, { type: 'START_HAND' });
      }, redealDelay);
      return;
    }
    if (phase === 'HAND_OVER' || phase === 'MATCH_OVER') return;

    const activeSeat = this.match.hand.turnSeat;
    const seatInfo = this.seats[activeSeat];

    // Bots play after a graceful unhurried delay; pause after trick completion AND after initial shuffle+deal!
    if (seatInfo.isBot || !seatInfo.connected) {
      const justFinishedTrick =
        phase === 'PLAYING' &&
        this.match.hand.currentTrick.plays.length === 0 &&
        this.match.hand.completedTricks.length > 0;
      const justStartedHand =
        phase === 'BIDDING' && this.match.hand.bidHistory.length === 0;
      const delay = (justFinishedTrick || justStartedHand) && this.botDelayMs > 50
        ? 1900
        : this.botDelayMs;
      this.botTimer = setTimeout(() => {
        if (!this.match || !this.match.hand) return;
        const view = redactStateForSeat(this.match, activeSeat);
        const botAction = chooseBotAction(view);
        this.processAction(activeSeat, botAction);
      }, delay);
      return;
    }

    // Turn timer for human players
    if (this.rules.turnTimerSeconds > 0) {
      this.turnTimer = setTimeout(() => {
        if (!this.match || !this.match.hand) return;
        const legal = getLegalActions(this.match, activeSeat);
        if (legal.length === 0) return;
        const view = redactStateForSeat(this.match, activeSeat);
        const autoAction = chooseBotAction(view);
        this.listener.onNotice(`${seatInfo.nickname} timed out — auto-played.`);
        this.processAction(activeSeat, autoAction);
      }, this.rules.turnTimerSeconds * 1000);
    }
  }
}

/**
 * Guest Table Controller.
 * Connects to the host over any GameTransport, sends intents, receives redacted PlayerView,
 * and tracks host liveness + checkpoints for host migration if the host drops.
 */
export class GuestTableController {
  private readonly transport: GameTransport;
  private readonly identity: PlayerIdentity;
  private readonly sessionToken: string;
  private readonly listener: TableControllerListener;

  private hostPeerId: string | null = null;
  private assignedSeat: Seat | null = null;
  private lastCheckpoint: MatchCheckpoint | null = null;
  private seq = 0;
  private hostLostTimer: ReturnType<typeof setTimeout> | null = null;
  private unsubs: (() => void)[] = [];

  constructor(
    transport: GameTransport,
    identity: PlayerIdentity,
    sessionToken: string,
    listener: TableControllerListener
  ) {
    this.transport = transport;
    this.identity = identity;
    this.sessionToken = sessionToken;
    this.listener = listener;

    this.unsubs.push(
      transport.onPeerJoin((peerId) => {
        if (!this.hostPeerId) {
          this.sendJoin(peerId);
        }
      }),
      transport.onMessage((peerId, msg) => this.handleMessage(peerId, msg)),
      transport.onPeerLeave((peerId) => {
        if (peerId === this.hostPeerId) {
          this.listener.onNotice('Host disconnected — waiting 8s before host handover...');
          this.hostLostTimer = setTimeout(() => {
            this.listener.onHostLost?.(this.lastCheckpoint);
          }, 8000);
        }
      })
    );
  }

  getAssignedSeat(): Seat | null {
    return this.assignedSeat;
  }

  getLastCheckpoint(): MatchCheckpoint | null {
    return this.lastCheckpoint;
  }

  pickSeat(seat: Seat): void {
    if (!this.hostPeerId) return;
    this.transport.sendToPeer(this.hostPeerId, { type: 'PICK_SEAT', seat });
  }

  submitAction(action: GameAction): void {
    if (!this.hostPeerId) return;
    this.transport.sendToPeer(this.hostPeerId, {
      type: 'ACTION_INTENT',
      seq: ++this.seq,
      action
    });
  }

  sendEmote(emote: PresetEmoteId): void {
    if (!this.hostPeerId || this.assignedSeat === null) return;
    this.transport.sendToPeer(this.hostPeerId, {
      type: 'EMOTE',
      seat: this.assignedSeat,
      emote
    });
  }

  sendReadyNextHand(): void {
    if (!this.hostPeerId) return;
    this.transport.sendToPeer(this.hostPeerId, { type: 'READY_NEXT_HAND' });
  }

  destroy(): void {
    if (this.hostLostTimer) clearTimeout(this.hostLostTimer);
    for (const u of this.unsubs) u();
    this.unsubs = [];
    this.transport.destroy();
  }

  private sendJoin(peerId: string): void {
    this.transport.sendToPeer(peerId, {
      type: 'JOIN_REQUEST',
      protocolVersion: PROTOCOL_VERSION,
      identity: this.identity,
      sessionToken: this.sessionToken
    });
  }

  private handleMessage(peerId: string, msg: WireMessage): void {
    switch (msg.type) {
      case 'JOIN_ACCEPTED':
        if (this.hostLostTimer) {
          clearTimeout(this.hostLostTimer);
          this.hostLostTimer = null;
        }
        this.hostPeerId = peerId;
        this.assignedSeat = msg.assignedSeat;
        this.listener.onLobbyChange(msg.lobby);
        break;
      case 'JOIN_REJECTED':
        this.listener.onNotice(msg.detail);
        break;
      case 'LOBBY_UPDATE':
        if (peerId === this.hostPeerId) {
          this.listener.onLobbyChange(msg.lobby);
        }
        break;
      case 'STATE_VIEW':
        if (peerId === this.hostPeerId) {
          this.listener.onViewChange(msg.view, msg.recentEvents, msg.turnDeadlineMs);
        }
        break;
      case 'CHECKPOINT':
        if (peerId === this.hostPeerId) {
          this.lastCheckpoint = msg.checkpoint;
        }
        break;
      case 'EMOTE':
        this.listener.onEmote(msg.seat, msg.emote);
        break;
      case 'HOST_HANDOVER':
        if (this.hostLostTimer) {
          clearTimeout(this.hostLostTimer);
          this.hostLostTimer = null;
        }
        this.listener.onNotice(
          msg.reason === 'HOST_IDLE'
            ? 'Host was idle — transferring host control...'
            : 'Host left — transferring host control...'
        );
        this.listener.onHostLost?.(this.lastCheckpoint);
        break;
      case 'KICKED':
        this.listener.onNotice(`Removed from table: ${msg.reason}`);
        this.destroy();
        break;
    }
  }
}
