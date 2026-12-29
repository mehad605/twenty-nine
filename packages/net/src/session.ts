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
  type MidGameSeatOption,
  type PendingSeatJoinRequest,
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
  /** Fired on the single deterministically elected human guest to automatically assume host authority. */
  onBecomeHost?(
    checkpoint: MatchCheckpoint | null,
    reason: 'HOST_LEFT' | 'HOST_IDLE' | 'HOST_DROPPED',
    lastLobby?: LobbySnapshot | null
  ): void;
  /** Fired on a joining guest when the match is already in progress so they can confirm rejoin or request a bot seat. */
  onMidGameJoinPrompt?(prompt: Extract<WireMessage, { type: 'MID_GAME_JOIN_PROMPT' }>): void;
  /** Fired on all connected human players when a mid-game seat-join approval vote starts, updates, or clears. */
  onSeatJoinRequest?(request: PendingSeatJoinRequest | null): void;
  /** Fired on a joining guest when the host explicitly rejects their join request. */
  onJoinRejected?(detail: string): void;
}

/**
 * Deterministically picks the next human player eligible to become host.
 * Guarantees bots and disconnected players are NEVER promoted to host.
 * During HAND_OVER, prefers a connected human who is already ready; otherwise lowest seat index.
 */
export function pickNextHumanHost(
  seats: readonly SeatAssignment[],
  excludedPlayerId: string | null,
  readySeats: readonly Seat[] = []
): SeatAssignment | null {
  const candidates = seats.filter(
    (s) => !s.isBot && s.connected && s.playerId !== null && s.playerId !== excludedPlayerId
  );
  if (candidates.length === 0) return null;
  const readyCandidate = candidates.find((s) => readySeats.includes(s.seat));
  return readyCandidate ?? candidates[0]!;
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
  private seatRequestTimer: ReturnType<typeof setTimeout> | null = null;
  private pausedRemainingTurnMs: number | null = null;
  private pendingJoinPeers = new Map<string, { identity: PlayerIdentity; sessionToken: string }>();
  private activeSeatRequest: {
    peerId: string;
    identity: PlayerIdentity;
    sessionToken: string;
    request: PendingSeatJoinRequest;
  } | null = null;
  private readySeats = new Set<Seat>();
  private turnDeadlineMs: number | null = null;
  private migrationGraceUntilMs = 0;
  private unsubs: (() => void)[] = [];

  constructor(
    transport: GameTransport,
    hostIdentity: PlayerIdentity,
    listener: TableControllerListener,
    initialRules: Partial<GameRules> = {},
    restoredCheckpoint?: MatchCheckpoint | null,
    botDelayMs = 650,
    restoredLobby?: LobbySnapshot | null
  ) {
    this.transport = transport;
    this.hostIdentity = hostIdentity;
    this.listener = listener;
    this.botDelayMs = botDelayMs;
    this.rules = restoredCheckpoint
      ? { ...restoredCheckpoint.rules }
      : restoredLobby
        ? { ...restoredLobby.rules }
        : { ...DEFAULT_RULES, ...initialRules };

    if (restoredCheckpoint) {
      this.migrationGraceUntilMs = Date.now() + 12_000;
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
    } else if (restoredLobby) {
      this.locked = restoredLobby.locked;
      this.seats = restoredLobby.seats.map((entry) => {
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
        // Revert departed previous host (or any unattached seat) to an open bot seat; other guests will rejoin automatically
        return {
          seat: entry.seat,
          playerId: null,
          nickname: BOT_NAMES[entry.seat]!,
          avatar: BOT_AVATARS[entry.seat]!,
          isBot: true,
          isHost: false,
          connected: true
        };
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
    this.readySeats.clear();
    this.clearHostIdleTimer();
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

  voteSeatJoinRequest(requestId: string, approve: boolean): void {
    this.recordSeatJoinVote(this.hostIdentity.playerId, requestId, approve);
  }

  sendEmote(emote: PresetEmoteId): void {
    const seat = this.getHostSeat();
    this.listener.onEmote(seat, emote);
    this.transport.broadcast({ type: 'EMOTE', seat, emote });
  }

  destroy(): void {
    // Immediately hand over host authority to the next connected human player (NEVER a bot) when host leaves
    const nextHost = pickNextHumanHost(
      this.seats,
      this.hostIdentity.playerId,
      [...this.readySeats]
    );
    let delayTransportClose = false;
    if (nextHost && nextHost.playerId) {
      if (this.match) {
        this.broadcastCheckpoint();
      }
      this.transport.broadcast({
        type: 'HOST_HANDOVER',
        nextHostPlayerId: nextHost.playerId,
        reason: 'HOST_LEFT'
      });
      delayTransportClose = true;
    }
    this.clearTimers();
    this.clearHostIdleTimer();
    if (this.seatRequestTimer) {
      clearTimeout(this.seatRequestTimer);
      this.seatRequestTimer = null;
    }
    this.activeSeatRequest = null;
    this.pendingJoinPeers.clear();
    for (const u of this.unsubs) u();
    this.unsubs = [];
    if (delayTransportClose) {
      // Allow WebRTC/MQTT transport enough time to flush CHECKPOINT & HOST_HANDOVER before closing
      const t = this.transport;
      setTimeout(() => t.destroy(), 350);
    } else {
      this.transport.destroy();
    }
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
    const seatEntry = this.seats[seat];
    if (!seatEntry || seatEntry.isBot || !seatEntry.connected) return;
    this.readySeats.add(seat);

    const connectedHumans = this.seats.filter((s) => !s.isBot && s.connected);
    const allReady =
      connectedHumans.length > 0 && connectedHumans.every((s) => this.readySeats.has(s.seat));
    if (allReady) {
      this.readySeats.clear();
      this.clearHostIdleTimer();
      this.processAction(this.getHostSeat(), { type: 'START_HAND' });
      return;
    }

    this.emitLobby();

    // If all non-host connected humans are ready but host hasn't clicked Ready/Deal, start 30s handover timer
    const hostSeat = this.getHostSeat();
    const otherHumans = connectedHumans.filter((s) => s.seat !== hostSeat);
    const allOthersReady = otherHumans.length > 0 && otherHumans.every((s) => this.readySeats.has(s.seat));
    if (allOthersReady && !this.readySeats.has(hostSeat) && !this.hostIdleTimer) {
      this.listener.onNotice('All other players are ready — deal within 30s or host passes to another player.');
      this.hostIdleTimer = setTimeout(() => {
        this.hostIdleTimer = null;
        if (!this.match || this.match.hand?.phase !== 'HAND_OVER') return;
        const nextHost = pickNextHumanHost(
          this.seats,
          this.hostIdentity.playerId,
          [...this.readySeats]
        );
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
      case 'MID_GAME_JOIN_CONFIRM':
        this.handleMidGameJoinConfirm(peerId, msg.targetSeat);
        break;
      case 'SEAT_JOIN_VOTE': {
        const seat = this.peerToSeat.get(peerId);
        if (seat === undefined) return;
        const voterId = this.seats[seat].playerId;
        if (!voterId) return;
        this.recordSeatJoinVote(voterId, msg.requestId, msg.approve);
        break;
      }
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
      if (savedToken && savedToken === msg.sessionToken) {
        // Same live browser/app session reconnecting after a brief network flicker — always reseat seamlessly!
        this.seatReturningPlayer(peerId, existingSeat.seat, msg.identity);
        return;
      }
      if (!savedToken) {
        // Post-host-migration or different device: auto-reseat during grace window, otherwise confirm mid-game rejoin
        if (this.match !== null && !existingSeat.connected && Date.now() >= this.migrationGraceUntilMs) {
          this.pendingJoinPeers.set(peerId, {
            identity: msg.identity,
            sessionToken: msg.sessionToken
          });
          this.transport.sendToPeer(peerId, {
            type: 'MID_GAME_JOIN_PROMPT',
            roomCode: this.transport.roomCode,
            canAutoRejoinSeat: existingSeat.seat,
            availableSeats: [],
            lobby: this.getLobby()
          });
          return;
        }
        this.playerTokens.set(msg.identity.playerId, msg.sessionToken);
        this.seatReturningPlayer(peerId, existingSeat.seat, msg.identity);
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

    // If a match is already in progress, any new player (or returning player whose old seat was taken)
    // must pick an available bot-played seat and request approval from all connected humans.
    if (this.match !== null) {
      const availableSeats = this.getAvailableMidGameSeats();
      if (availableSeats.length === 0) {
        this.transport.sendToPeer(peerId, {
          type: 'JOIN_REJECTED',
          reason: 'ROOM_FULL',
          hostProtocolVersion: PROTOCOL_VERSION,
          detail: 'All seats are currently occupied by human players.'
        });
        return;
      }
      this.pendingJoinPeers.set(peerId, {
        identity: msg.identity,
        sessionToken: msg.sessionToken
      });
      this.transport.sendToPeer(peerId, {
        type: 'MID_GAME_JOIN_PROMPT',
        roomCode: this.transport.roomCode,
        canAutoRejoinSeat: null,
        availableSeats,
        lobby: this.getLobby()
      });
      return;
    }

    // Lobby (pre-match): assign an open (bot) seat immediately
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

    this.seatNewPlayer(peerId, openSeat, msg.identity, msg.sessionToken);
  }

  private getAvailableMidGameSeats(): MidGameSeatOption[] {
    const opts: MidGameSeatOption[] = [];
    for (const s of this.seats) {
      if (s.isHost) continue;
      if (s.isBot || !s.connected) {
        opts.push({
          seat: s.seat,
          team: (s.seat % 2) as 0 | 1,
          label: `Seat ${s.seat + 1} · Team ${s.seat % 2 === 0 ? 'A' : 'B'}`,
          ...(s.isBot ? {} : { wasPlayerNickname: s.nickname })
        });
      }
    }
    return opts;
  }

  private seatReturningPlayer(peerId: string, seat: Seat, identity: PlayerIdentity): void {
    const existingSeat = this.seats[seat];
    const oldPeer = this.seatToPeer.get(seat);
    if (oldPeer && oldPeer !== peerId) {
      this.peerToSeat.delete(oldPeer);
    }
    this.peerToSeat.set(peerId, seat);
    this.seatToPeer.set(seat, peerId);
    this.seats[seat] = {
      ...existingSeat,
      nickname: identity.nickname,
      avatar: identity.avatar,
      connected: true
    };
    this.transport.sendToPeer(peerId, {
      type: 'JOIN_ACCEPTED',
      protocolVersion: PROTOCOL_VERSION,
      assignedSeat: seat,
      lobby: this.getLobby()
    });
    this.emitLobby();
    if (this.match) {
      this.transport.sendToPeer(peerId, {
        type: 'STATE_VIEW',
        view: redactStateForSeat(this.match, seat),
        recentEvents: [],
        turnDeadlineMs: this.turnDeadlineMs
      });
    }
    this.listener.onNotice(`${identity.nickname} rejoined Seat ${seat + 1}.`);
  }

  private seatNewPlayer(
    peerId: string,
    seat: Seat,
    identity: PlayerIdentity,
    sessionToken: string
  ): void {
    const prev = this.seats[seat];
    if (prev.playerId && prev.playerId !== identity.playerId) {
      this.playerTokens.delete(prev.playerId);
    }
    this.playerTokens.set(identity.playerId, sessionToken);
    this.peerToSeat.set(peerId, seat);
    this.seatToPeer.set(seat, peerId);
    this.seats[seat] = {
      seat,
      playerId: identity.playerId,
      nickname: identity.nickname,
      avatar: identity.avatar,
      isBot: false,
      isHost: false,
      connected: true
    };

    this.transport.sendToPeer(peerId, {
      type: 'JOIN_ACCEPTED',
      protocolVersion: PROTOCOL_VERSION,
      assignedSeat: seat,
      lobby: this.getLobby()
    });
    this.emitLobby();
    if (this.match) {
      this.transport.sendToPeer(peerId, {
        type: 'STATE_VIEW',
        view: redactStateForSeat(this.match, seat),
        recentEvents: [],
        turnDeadlineMs: this.turnDeadlineMs
      });
      this.scheduleTurnAndBots();
    }
  }

  private handleMidGameJoinConfirm(peerId: string, targetSeat: Seat): void {
    const pending = this.pendingJoinPeers.get(peerId);
    if (!pending) return;

    const target = this.seats[targetSeat];
    // Case 1: Original returning player reclaiming their own still-bot-covered seat (no vote needed)
    if (target.playerId === pending.identity.playerId && !target.connected) {
      this.pendingJoinPeers.delete(peerId);
      this.seatReturningPlayer(peerId, targetSeat, pending.identity);
      if (this.match) this.scheduleTurnAndBots();
      return;
    }

    // Case 2: New player (or displaced returning player) requesting a bot-played seat -> unanimous vote
    if (target.isHost || (!target.isBot && target.connected)) {
      this.transport.sendToPeer(peerId, {
        type: 'JOIN_REJECTED',
        reason: 'ROOM_FULL',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: `Seat ${targetSeat + 1} is already taken by another player.`
      });
      this.pendingJoinPeers.delete(peerId);
      return;
    }

    if (this.activeSeatRequest) {
      this.transport.sendToPeer(peerId, {
        type: 'JOIN_REJECTED',
        reason: 'REJECTED_BY_PLAYERS',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: 'Another join request is currently in progress. Please try again in a few seconds.'
      });
      return;
    }

    const requiredVoterIds = this.seats
      .filter((s) => !s.isBot && s.connected && s.playerId !== null)
      .map((s) => s.playerId as string);

    const request: PendingSeatJoinRequest = {
      requestId: `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      requesterPlayerId: pending.identity.playerId,
      requesterNickname: pending.identity.nickname,
      requesterAvatar: pending.identity.avatar,
      targetSeat,
      targetTeam: (targetSeat % 2) as 0 | 1,
      votes: {},
      requiredVoterIds,
      expiresAtMs: Date.now() + 20_000
    };

    this.activeSeatRequest = {
      peerId,
      identity: pending.identity,
      sessionToken: pending.sessionToken,
      request
    };

    // Pause turn timer & bot actions while players vote so nobody times out!
    this.pauseTimersForVote();
    this.broadcastSeatJoinRequest(request);

    this.seatRequestTimer = setTimeout(() => {
      this.seatRequestTimer = null;
      this.resolveSeatJoinRequest(false, 'Join request timed out (20s).');
    }, 20_000);
  }

  private recordSeatJoinVote(voterPlayerId: string, requestId: string, approve: boolean): void {
    if (!this.activeSeatRequest || this.activeSeatRequest.request.requestId !== requestId) return;
    const req = this.activeSeatRequest.request;
    if (!req.requiredVoterIds.includes(voterPlayerId)) return;

    const nextVotes: Record<string, 'approve' | 'reject'> = {
      ...req.votes,
      [voterPlayerId]: approve ? 'approve' : 'reject'
    };
    this.activeSeatRequest = {
      ...this.activeSeatRequest,
      request: { ...req, votes: nextVotes }
    };

    if (!approve) {
      this.resolveSeatJoinRequest(false, 'Your seat request was declined by the table.');
      return;
    }

    const allApproved = req.requiredVoterIds.every((id) => nextVotes[id] === 'approve');
    if (allApproved) {
      this.resolveSeatJoinRequest(true);
      return;
    }

    this.broadcastSeatJoinRequest(this.activeSeatRequest.request);
  }

  private resolveSeatJoinRequest(approved: boolean, rejectDetail?: string): void {
    const active = this.activeSeatRequest;
    if (!active) return;
    this.activeSeatRequest = null;
    if (this.seatRequestTimer) {
      clearTimeout(this.seatRequestTimer);
      this.seatRequestTimer = null;
    }
    this.pendingJoinPeers.delete(active.peerId);
    this.broadcastSeatJoinRequest(null);

    if (approved) {
      this.seatNewPlayer(
        active.peerId,
        active.request.targetSeat,
        active.identity,
        active.sessionToken
      );
      this.listener.onNotice(
        `${active.identity.nickname} took over Seat ${active.request.targetSeat + 1}!`
      );
    } else {
      this.transport.sendToPeer(active.peerId, {
        type: 'JOIN_REJECTED',
        reason: 'REJECTED_BY_PLAYERS',
        hostProtocolVersion: PROTOCOL_VERSION,
        detail: rejectDetail ?? 'Your seat request was declined.'
      });
      this.listener.onNotice(`Declined ${active.identity.nickname}'s request to join.`);
    }

    this.resumeTimersAfterVote();
  }

  private broadcastSeatJoinRequest(request: PendingSeatJoinRequest | null): void {
    this.listener.onSeatJoinRequest?.(request);
    this.transport.broadcast({ type: 'SEAT_JOIN_REQUEST', request });
  }

  private pauseTimersForVote(): void {
    if (this.turnDeadlineMs !== null) {
      this.pausedRemainingTurnMs = Math.max(1000, this.turnDeadlineMs - Date.now());
      this.turnDeadlineMs = null;
    }
    this.clearTimers();
    if (this.match) {
      // Re-emit views with turnDeadlineMs=null so all clients visibly pause their countdown
      const hostSeat = this.getHostSeat();
      this.listener.onViewChange(redactStateForSeat(this.match, hostSeat), [], null);
      for (const [seat, peerId] of this.seatToPeer.entries()) {
        this.transport.sendToPeer(peerId, {
          type: 'STATE_VIEW',
          view: redactStateForSeat(this.match, seat),
          recentEvents: [],
          turnDeadlineMs: null
        });
      }
    }
  }

  private resumeTimersAfterVote(): void {
    if (!this.match || !this.match.hand) {
      this.pausedRemainingTurnMs = null;
      return;
    }
    const phase = this.match.hand.phase;
    const isInteractive = phase !== 'HAND_OVER' && phase !== 'MATCH_OVER';
    const remaining = this.pausedRemainingTurnMs;
    this.pausedRemainingTurnMs = null;

    if (!isInteractive) {
      this.scheduleTurnAndBots();
      return;
    }

    const activeSeat = this.match.hand.turnSeat;
    const seatInfo = this.seats[activeSeat];
    if (seatInfo.isBot || !seatInfo.connected) {
      this.scheduleTurnAndBots();
      return;
    }

    if (remaining !== null && this.rules.turnTimerSeconds > 0) {
      this.turnDeadlineMs = Date.now() + remaining;
      const hostSeat = this.getHostSeat();
      this.listener.onViewChange(redactStateForSeat(this.match, hostSeat), [], this.turnDeadlineMs);
      for (const [seat, peerId] of this.seatToPeer.entries()) {
        this.transport.sendToPeer(peerId, {
          type: 'STATE_VIEW',
          view: redactStateForSeat(this.match, seat),
          recentEvents: [],
          turnDeadlineMs: this.turnDeadlineMs
        });
      }
      this.turnTimer = setTimeout(() => {
        if (!this.match || !this.match.hand) return;
        const currentSeat = this.match.hand.turnSeat;
        const view = redactStateForSeat(this.match, currentSeat);
        const fallback = chooseBotAction(view);
        this.listener.onNotice(`${this.seats[currentSeat].nickname} timed out — auto-played.`);
        this.processAction(currentSeat, fallback);
      }, remaining);
    } else {
      this.scheduleTurnAndBots();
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
    this.pendingJoinPeers.delete(peerId);
    if (this.activeSeatRequest?.peerId === peerId) {
      this.resolveSeatJoinRequest(false, 'Requester disconnected.');
    }
    const seat = this.peerToSeat.get(peerId);
    if (seat === undefined) return;
    this.peerToSeat.delete(peerId);
    if (this.seatToPeer.get(seat) === peerId) {
      this.seatToPeer.delete(seat);
    }
    const existing = this.seats[seat];
    // If a voter disconnected during an active vote, remove them from required voters and re-check
    if (this.activeSeatRequest && existing.playerId) {
      const remaining = this.activeSeatRequest.request.requiredVoterIds.filter(
        (id) => id !== existing.playerId
      );
      this.activeSeatRequest = {
        ...this.activeSeatRequest,
        request: { ...this.activeSeatRequest.request, requiredVoterIds: remaining }
      };
      if (
        remaining.length > 0 &&
        remaining.every((id) => this.activeSeatRequest!.request.votes[id] === 'approve')
      ) {
        this.resolveSeatJoinRequest(true);
      } else {
        this.broadcastSeatJoinRequest(this.activeSeatRequest.request);
      }
    }
    // Keep seat reserved during match so guest can ONLY rejoin their original seat/team, while bot plays immediately
    if (this.match !== null) {
      this.seats[seat] = { ...existing, connected: false };
      this.readySeats.delete(seat);
      this.listener.onNotice(`${existing.nickname} disconnected — bot playing their seat until they rejoin.`);
      if (this.match.hand?.phase === 'HAND_OVER') {
        const remainingHumans = this.seats.filter((s) => !s.isBot && s.connected);
        if (
          remainingHumans.length > 0 &&
          remainingHumans.every((s) => this.readySeats.has(s.seat))
        ) {
          this.readySeats.clear();
          this.clearHostIdleTimer();
          this.processAction(this.getHostSeat(), { type: 'START_HAND' });
          return;
        }
      }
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

    if (action.type === 'START_HAND') {
      this.readySeats.clear();
      this.clearHostIdleTimer();
      this.emitLobby();
    }

    this.broadcastViews(res.events);

    // Emit checkpoint on hand end for host-migration recovery
    if (
      this.match.hand?.phase === 'HAND_OVER' ||
      this.match.hand?.phase === 'MATCH_OVER'
    ) {
      if (this.readySeats.size > 0) {
        this.readySeats.clear();
        this.clearHostIdleTimer();
        this.emitLobby();
      }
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
    if (this.activeSeatRequest !== null) return; // Game timers stay paused during seat-join approval vote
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

    // Bots play after a graceful unhurried delay; pause after trick completion, Round 2 deal, AND initial shuffle+deal!
    if (seatInfo.isBot || !seatInfo.connected) {
      const justFinishedTrick =
        phase === 'PLAYING' &&
        this.match.hand.currentTrick.plays.length === 0 &&
        this.match.hand.completedTricks.length > 0;
      const justStartedPlay =
        phase === 'PLAYING' &&
        this.match.hand.currentTrick.plays.length === 0 &&
        this.match.hand.completedTricks.length === 0;
      const justStartedHand =
        phase === 'BIDDING' && this.match.hand.bidHistory.length === 0;
      let delay = this.botDelayMs;
      if (this.botDelayMs > 50) {
        if (justStartedHand) delay = 2800;
        else if (justFinishedTrick) delay = 2600;
        else if (justStartedPlay) delay = 1900;
      }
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
  private readonly hostDropGraceMs: number;

  private hostPeerId: string | null = null;
  private assignedSeat: Seat | null = null;
  private lastLobby: LobbySnapshot | null = null;
  private lastCheckpoint: MatchCheckpoint | null = null;
  private seq = 0;
  private hostLostTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingReady = false;
  private readyRetryTimer: ReturnType<typeof setTimeout> | null = null;
  private readyRetryCount = 0;
  private unsubs: (() => void)[] = [];

  constructor(
    transport: GameTransport,
    identity: PlayerIdentity,
    sessionToken: string,
    listener: TableControllerListener,
    hostDropGraceMs = 8000
  ) {
    this.transport = transport;
    this.identity = identity;
    this.sessionToken = sessionToken;
    this.listener = listener;
    this.hostDropGraceMs = hostDropGraceMs;

    this.unsubs.push(
      transport.onPeerJoin((peerId) => {
        if (!this.hostPeerId) {
          this.sendJoin(peerId);
        }
      }),
      transport.onMessage((peerId, msg) => this.handleMessage(peerId, msg)),
      transport.onPeerLeave((peerId) => {
        if (peerId === this.hostPeerId) {
          this.hostPeerId = null;
          this.listener.onNotice('Reconnecting to host...');
          if (this.hostLostTimer) clearTimeout(this.hostLostTimer);
          this.hostLostTimer = setTimeout(() => {
            this.hostLostTimer = null;
            this.resolveAbruptHostDrop();
          }, this.hostDropGraceMs);
        }
      })
    );
  }

  private resolveAbruptHostDrop(): void {
    const rawSeats = this.lastLobby?.seats ?? this.lastCheckpoint?.seats ?? [];
    // Local guest is alive right now even if a stale LOBBY_UPDATE arrived during host flake
    const seats = rawSeats.map((s) =>
      s.playerId === this.identity.playerId ? { ...s, connected: true } : s
    );
    const oldHostId = this.lastLobby?.hostPlayerId ?? null;
    const readySeats = this.lastLobby?.readySeats ?? [];
    const elected = pickNextHumanHost(seats, oldHostId, readySeats);
    if (elected && elected.playerId === this.identity.playerId) {
      this.listener.onNotice('You are now the host!');
      if (this.listener.onBecomeHost) {
        this.listener.onBecomeHost(this.lastCheckpoint, 'HOST_DROPPED', this.lastLobby);
      } else {
        this.listener.onHostLost?.(this.lastCheckpoint);
      }
      return;
    }
    if (elected) {
      this.listener.onNotice(`Host disconnected — reconnecting to new host (${elected.nickname})...`);
    } else {
      this.listener.onHostLost?.(this.lastCheckpoint);
    }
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

  private clearPendingReady(): void {
    this.pendingReady = false;
    this.readyRetryCount = 0;
    if (this.readyRetryTimer) {
      clearTimeout(this.readyRetryTimer);
      this.readyRetryTimer = null;
    }
  }

  private dispatchReadyWithRetry(): void {
    if (!this.pendingReady) return;
    if (this.hostPeerId) {
      this.transport.sendToPeer(this.hostPeerId, { type: 'READY_NEXT_HAND' });
    } else {
      this.transport.broadcast({ type: 'READY_NEXT_HAND' });
    }
    if (this.readyRetryTimer) clearTimeout(this.readyRetryTimer);
    if (this.readyRetryCount < 6) {
      this.readyRetryCount++;
      this.readyRetryTimer = setTimeout(() => {
        this.readyRetryTimer = null;
        this.dispatchReadyWithRetry();
      }, 1200);
    }
  }

  sendReadyNextHand(): void {
    this.pendingReady = true;
    this.readyRetryCount = 0;
    this.dispatchReadyWithRetry();
  }

  confirmMidGameJoin(targetSeat: Seat): void {
    if (!this.hostPeerId) return;
    this.transport.sendToPeer(this.hostPeerId, {
      type: 'MID_GAME_JOIN_CONFIRM',
      targetSeat
    });
  }

  voteSeatJoinRequest(requestId: string, approve: boolean): void {
    if (!this.hostPeerId) return;
    this.transport.sendToPeer(this.hostPeerId, {
      type: 'SEAT_JOIN_VOTE',
      requestId,
      approve
    });
  }

  /**
   * Detaches guest listeners without destroying the underlying transport so the
   * promoted guest can assume HostTableController synchronously in-place (0ms handover).
   */
  detach(): void {
    if (this.hostLostTimer) {
      clearTimeout(this.hostLostTimer);
      this.hostLostTimer = null;
    }
    this.clearPendingReady();
    for (const u of this.unsubs) u();
    this.unsubs = [];
  }

  destroy(): void {
    this.detach();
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
        this.lastLobby = msg.lobby;
        this.listener.onLobbyChange(msg.lobby);
        if (this.pendingReady) {
          if (msg.lobby.readySeats?.includes(msg.assignedSeat)) {
            this.clearPendingReady();
          } else {
            this.dispatchReadyWithRetry();
          }
        }
        break;
      case 'JOIN_REJECTED':
        // Ignore stray rejections from non-host peers when already connected to a live host
        if (this.hostPeerId && peerId !== this.hostPeerId) break;
        this.clearPendingReady();
        this.listener.onNotice(msg.detail);
        this.listener.onJoinRejected?.(msg.detail);
        break;
      case 'MID_GAME_JOIN_PROMPT':
        this.hostPeerId = peerId;
        this.lastLobby = msg.lobby;
        if (this.listener.onMidGameJoinPrompt) {
          this.listener.onMidGameJoinPrompt(msg);
        } else if (msg.canAutoRejoinSeat !== null) {
          this.confirmMidGameJoin(msg.canAutoRejoinSeat);
        }
        break;
      case 'SEAT_JOIN_REQUEST':
        if (peerId === this.hostPeerId) {
          this.listener.onSeatJoinRequest?.(msg.request);
        }
        break;
      case 'LOBBY_UPDATE':
        if (!this.hostPeerId) {
          if (this.hostLostTimer) {
            clearTimeout(this.hostLostTimer);
            this.hostLostTimer = null;
          }
          // Newly elected or recovering host is active on the live transport — re-attach automatically!
          this.hostPeerId = peerId;
          this.lastLobby = msg.lobby;
          this.listener.onLobbyChange(msg.lobby);
          this.sendJoin(peerId);
          break;
        }
        if (peerId === this.hostPeerId) {
          this.lastLobby = msg.lobby;
          const mySeatEntry = msg.lobby.seats.find((s) => s.playerId === this.identity.playerId);
          if (mySeatEntry) {
            this.assignedSeat = mySeatEntry.seat;
          }
          if (
            this.pendingReady &&
            this.assignedSeat !== null &&
            msg.lobby.readySeats?.includes(this.assignedSeat)
          ) {
            this.clearPendingReady();
          }
          this.listener.onLobbyChange(msg.lobby);
        }
        break;
      case 'STATE_VIEW':
        if (!this.hostPeerId) {
          if (this.hostLostTimer) {
            clearTimeout(this.hostLostTimer);
            this.hostLostTimer = null;
          }
          this.hostPeerId = peerId;
          this.sendJoin(peerId);
        }
        if (peerId === this.hostPeerId) {
          if (msg.view.hand && msg.view.hand.phase !== 'HAND_OVER') {
            this.clearPendingReady();
          }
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
        this.hostPeerId = null;
        if (msg.nextHostPlayerId === this.identity.playerId) {
          this.listener.onNotice(
            msg.reason === 'HOST_IDLE'
              ? 'Previous host was idle — you are now the host!'
              : 'Previous host left — you are now the host!'
          );
          if (this.listener.onBecomeHost) {
            this.listener.onBecomeHost(this.lastCheckpoint, msg.reason, this.lastLobby);
          } else {
            this.listener.onHostLost?.(this.lastCheckpoint);
          }
        } else {
          this.listener.onNotice(
            msg.reason === 'HOST_IDLE'
              ? 'Host was idle — transferring host to another player...'
              : 'Host left — transferring host to another player...'
          );
        }
        break;
      case 'KICKED':
        // Only honor KICKED from the active host peer
        if (this.hostPeerId && peerId !== this.hostPeerId) break;
        this.listener.onNotice(`Removed from table: ${msg.reason}`);
        this.destroy();
        break;
    }
  }
}
