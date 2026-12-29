import { useEffect, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import {
  nextSeat,
  seatOrderFrom,
  type GameAction,
  type GameEvent,
  type PlayerView,
  type Seat,
  type Suit,
  type Trick
} from '@twenty9/engine';
import type { LobbySnapshot, PresetEmoteId } from '@twenty9/protocol';
import type { CardStyleId, ThemeManifest } from '@twenty9/themes';
import type { SavedFriend, VoiceState } from '@twenty9/net';
import { playCardDeal } from '../audioFx.js';
import { STRINGS, suitSymbol, type Lang } from '../i18n.js';
import { PortraitAvatar } from './Avatars.js';
import { CardView, getSuitColor } from './CardView.js';
import type { FriendStatusView } from './Modals.js';
import { ShuffleDeck } from './ShuffleDeck.js';
import {
  IconClose,
  IconCrown,
  IconEye,
  IconHistory,
  IconList,
  IconLogOut,
  IconMic,
  IconMicOff,
  IconQr,
  IconSmile,
  IconVolume,
  IconVolumeOff,
  SuitSvg
} from './Icons.js';

interface TableViewProps {
  lang: Lang;
  lobby: LobbySnapshot;
  view: PlayerView;
  isHost: boolean;
  theme: ThemeManifest;
  cardStyle?: CardStyleId;
  fourColor: boolean;
  soundOn: boolean;
  vibrateOn: boolean;
  turnDeadlineMs: number | null;
  activeEmotes: Partial<Record<Seat, PresetEmoteId>>;
  latestEvents: readonly GameEvent[];
  eventSeq: number;
  voiceState: VoiceState;
  hostLost: boolean;
  votePaused?: boolean;
  friends?: readonly SavedFriend[];
  friendPresence?: Record<string, FriendStatusView>;
  onInviteFriend?: (friend: SavedFriend) => void;
  onAction: (action: GameAction) => void;
  onEmote: (emote: PresetEmoteId) => void;
  onToggleSound: () => void;
  onToggleVibrate: () => void;
  onToggleMic: () => void;
  onToggleMasterMute: () => void;
  onTogglePeerMute: (peerId: string) => void;
  onReadyNextHand: () => void;
  onTakeOverHost: () => void;
  onRematch: () => void;
  onLeave: () => void;
}

interface SeatSpeech {
  text: string;
  tone: 'say' | 'bid' | 'win';
  seq: number;
}

interface LogEntry {
  id: number;
  text: string;
}

const EMOTE_LIST: PresetEmoteId[] = ['NICE', 'OOPS', 'GOOD_LUCK', 'WELL_PLAYED', 'THINKING', 'LAUGH'];

function SixPips({ score }: { score: number }) {
  const abs = Math.min(6, Math.abs(score));
  const glyph = score < 0 ? '♠' : '♥';
  return (
    <div class="six" aria-label={`Score ${score}`}>
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} class={i < abs ? (score > 0 ? 'up' : 'dn') : ''}>
          {glyph}
        </span>
      ))}
    </div>
  );
}

/**
 * Silky 60 FPS SVG countdown ring wrapped directly around the active player's avatar.
 * Shifts smoothly to urgent crimson (#FF3B5C) during the last 25% (last quarter) of the turn.
 */
function AvatarTimerRing({
  turnDeadlineMs,
  secondsLeft,
  totalSeconds,
  paused
}: {
  turnDeadlineMs: number | null;
  secondsLeft: number | null;
  totalSeconds: number;
  paused: boolean;
}) {
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const arcRef = useRef<SVGCircleElement | null>(null);
  const hasTimer = totalSeconds > 0 && turnDeadlineMs !== null;
  const lastQuarterSec = Math.max(1, Math.ceil(totalSeconds * 0.25));
  const urgent = hasTimer && !paused && secondsLeft !== null && secondsLeft <= lastQuarterSec;

  useEffect(() => {
    const circle = arcRef.current;
    if (!circle) return;
    if (!hasTimer || !turnDeadlineMs) {
      circle.style.strokeDashoffset = '0';
      return;
    }
    let rafId = 0;
    const totalMs = totalSeconds * 1000;
    const frame = () => {
      const remMs = Math.max(0, turnDeadlineMs - Date.now());
      const frac = Math.max(0, Math.min(1, remMs / totalMs));
      circle.style.strokeDashoffset = String(circumference * (1 - frac));
      if (remMs > 0 && !paused) {
        rafId = requestAnimationFrame(frame);
      }
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [turnDeadlineMs, totalSeconds, paused, hasTimer, circumference]);

  if (!hasTimer) return null;

  return (
    <svg
      class={`avatar-timer-ring ${urgent ? 'is-urgent' : ''} ${paused ? 'is-paused' : ''}`}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <circle class="av-timer-track" cx="32" cy="32" r={radius} fill="none" stroke-width="3.5" />
      <circle
        ref={arcRef}
        class="av-timer-arc"
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        stroke-width="3.8"
        stroke-linecap="round"
        stroke-dasharray={circumference}
        stroke-dashoffset={0}
        transform="rotate(-90 32 32)"
      />
    </svg>
  );
}

export function TableView({
  lang,
  lobby,
  view,
  isHost,
  theme,
  cardStyle,
  fourColor,
  soundOn,
  turnDeadlineMs,
  activeEmotes,
  latestEvents,
  eventSeq,
  voiceState,
  hostLost,
  votePaused = false,
  friends = [],
  friendPresence = {},
  onInviteFriend,
  onAction,
  onEmote,
  onToggleSound,
  onToggleMic,
  onToggleMasterMute,
  onTogglePeerMute,
  onReadyNextHand,
  onTakeOverHost,
  onRematch,
  onLeave
}: TableViewProps) {
  const t = STRINGS[lang];
  const hand = view.hand;
  const [showLastTrick, setShowLastTrick] = useState(false);
  const [showHandLog, setShowHandLog] = useState(false);
  const [showRoomInfo, setShowRoomInfo] = useState(false);
  const [roomQrUrl, setRoomQrUrl] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [invitedInGame, setInvitedInGame] = useState<Record<string, boolean>>({});
  const [showEmotes, setShowEmotes] = useState(false);

  useEffect(() => {
    if (!showRoomInfo || lobby.roomCode === 'BOT-TABLE') return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#join=${encodeURIComponent(lobby.roomCode)}`;
    void QRCode.toDataURL(shareUrl, { width: 168, margin: 1 }).then(setRoomQrUrl).catch(() => {});
  }, [showRoomInfo, lobby.roomCode]);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Live animations & "who did what" state
  const [seatSpeeches, setSeatSpeeches] = useState<Partial<Record<Seat, SeatSpeech>>>({});
  const [handLog, setHandLog] = useState<LogEntry[]>([]);
  const [resolvingTrick, setResolvingTrick] = useState<Trick | null>(null);
  const [dismissedTrickKey, setDismissedTrickKey] = useState<string | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const [trumpBurstSuit, setTrumpBurstSuit] = useState<Suit | null>(null);
  const [trumpFlipping, setTrumpFlipping] = useState(false);

  // Shuffling & Card Distribution animation (from Kantha/Claude demo!)
  const [dealingWave, setDealingWave] = useState(0);
  const [shuffling, setShuffling] = useState(false);
  const [flyingDealCards, setFlyingDealCards] = useState(false);
  const [redealToast, setRedealToast] = useState<string>('');
  const [lastHandSummary, setLastHandSummary] = useState<string>('');

  const logIdRef = useRef(1);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const trickTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearTrickTimers = () => {
    for (const id of trickTimersRef.current) clearTimeout(id);
    trickTimersRef.current = [];
  };

  const scheduleTrick = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    trickTimersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) clearTimeout(id);
      timersRef.current = [];
      clearTrickTimers();
    };
  }, []);

  useEffect(() => {
    if (!turnDeadlineMs) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((turnDeadlineMs - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 400);
    return () => clearInterval(id);
  }, [turnDeadlineMs]);

  const triggerDealSounds = () => {
    if (!soundOn) return;
    for (let i = 0; i < 8; i++) {
      schedule(() => playCardDeal(i, true), i * 68);
    }
  };

  const triggerShuffleAndDeal = (withShuffle: boolean) => {
    if (withShuffle) {
      setShuffling(true);
    } else {
      setFlyingDealCards(true);
      setDealingWave((w) => w + 1);
      triggerDealSounds();
      schedule(() => setFlyingDealCards(false), 1350);
    }
  };

  const handleShuffleComplete = () => {
    setShuffling(false);
    setFlyingDealCards(true);
    setDealingWave((w) => w + 1);
    triggerDealSounds();
    schedule(() => setFlyingDealCards(false), 1350);
  };

  useEffect(() => {
    if (!latestEvents.length) return;
    const seatName = (s: Seat) => lobby.seats[s]?.nickname ?? `Seat ${s + 1}`;
    const newLogs: LogEntry[] = [];
    const nextSpeeches: Partial<Record<Seat, SeatSpeech>> = {};

    for (const ev of latestEvents) {
      switch (ev.type) {
        case 'HAND_STARTED':
          setHandLog([]);
          setSeatSpeeches({});
          setResolvingTrick(null);
          setDismissedTrickKey(null);
          setSweeping(false);
          triggerShuffleAndDeal(true);
          newLogs.push({
            id: logIdRef.current++,
            text: `Hand #${ev.handNumber} dealt by ${seatName(ev.dealer)}`
          });
          break;
        case 'ROUND_2_DEALT':
          triggerShuffleAndDeal(false);
          break;
        case 'BID_PLACED':
          nextSpeeches[ev.seat] = {
            text: lang === 'bn' ? `কল ${ev.amount}!` : `Bid ${ev.amount}!`,
            tone: 'bid',
            seq: eventSeq
          };
          newLogs.push({
            id: logIdRef.current++,
            text: `${seatName(ev.seat)} bid ${ev.amount}`
          });
          break;
        case 'BID_PASSED':
          nextSpeeches[ev.seat] = {
            text: lang === 'bn' ? 'পাস' : 'Pass',
            tone: 'say',
            seq: eventSeq
          };
          newLogs.push({
            id: logIdRef.current++,
            text: `${seatName(ev.seat)} passed`
          });
          break;
        case 'TRUMP_CHOSEN':
          nextSpeeches[ev.seat] = {
            text: ev.isSeventhCard ? '7th Card!' : lang === 'bn' ? 'রং সেট!' : 'Secret Trump!',
            tone: 'bid',
            seq: eventSeq
          };
          newLogs.push({
            id: logIdRef.current++,
            text: `${seatName(ev.seat)} set hidden trump`
          });
          break;
        case 'DOUBLED':
          nextSpeeches[ev.seat] = { text: 'Double ×2!', tone: 'bid', seq: eventSeq };
          newLogs.push({ id: logIdRef.current++, text: `${seatName(ev.seat)} doubled (×2)` });
          break;
        case 'REDOUBLED':
          nextSpeeches[ev.seat] = { text: 'Redouble ×4!', tone: 'bid', seq: eventSeq };
          newLogs.push({ id: logIdRef.current++, text: `${seatName(ev.seat)} redoubled (×4)` });
          break;
        case 'SINGLE_HAND_DECLARED':
          nextSpeeches[ev.seat] = { text: 'Single Hand!', tone: 'bid', seq: eventSeq };
          newLogs.push({ id: logIdRef.current++, text: `${seatName(ev.seat)} declared Single Hand` });
          break;
        case 'TRUMP_REVEALED':
          nextSpeeches[ev.bySeat] = {
            text: lang === 'bn' ? `রং খোলো! ${suitSymbol(ev.suit)}` : `Open trump! ${suitSymbol(ev.suit)}`,
            tone: 'bid',
            seq: eventSeq
          };
          newLogs.push({
            id: logIdRef.current++,
            text: `${seatName(ev.bySeat)} opened trump ${suitSymbol(ev.suit)}`
          });
          setTrumpFlipping(true);
          setTrumpBurstSuit(ev.suit);
          schedule(() => setTrumpFlipping(false), 500);
          schedule(() => setTrumpBurstSuit(null), 1150);
          break;
        case 'PAIR_DECLARED':
          nextSpeeches[ev.seat] = {
            text: `Pair K+Q! → ${ev.newTarget}`,
            tone: 'win',
            seq: eventSeq
          };
          newLogs.push({
            id: logIdRef.current++,
            text: `${seatName(ev.seat)} declared Pair (target → ${ev.newTarget})`
          });
          break;
        case 'TRICK_WON':
          nextSpeeches[ev.winner] = {
            text: ev.winner === view.seat ? `Yours, +${ev.points}` : `Mine, +${ev.points}`,
            tone: 'win',
            seq: eventSeq
          };
          newLogs.push({
            id: logIdRef.current++,
            text: `${seatName(ev.winner)} took trick #${ev.trickIndex + 1} (+${ev.points} pts)`
          });
          if (hand?.lastCompletedTrick) {
            const completed = hand.lastCompletedTrick;
            const trickKey = `${hand.handNumber}-${completed.index}`;
            const isEndingHand = hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER';
            clearTrickTimers();
            setResolvingTrick(completed);
            setSweeping(false);
            scheduleTrick(() => setSweeping(true), 1200);
            scheduleTrick(() => {
              setDismissedTrickKey(trickKey);
              setResolvingTrick(null);
              setSweeping(false);
            }, isEndingHand ? 2320 : 2180);
          }
          break;
        case 'HAND_ENDED':
          if (ev.outcome.type === 'SCORED') {
            const who = ev.outcome.biddingTeam === view.team ? 'Us' : 'Them';
            const delta = ev.outcome.gamePointsDelta;
            setLastHandSummary(
              `Last hand: ${who} ${delta > 0 ? `+${delta}` : delta} (${ev.outcome.bidderPoints}/${ev.outcome.effectiveTarget})`
            );
          } else {
            const friendlyReasons: Record<string, string> = {
              ZERO_POINT_INITIAL_HAND: '0-point initial hand',
              FOUR_JACKS: 'All 4 Jacks in one hand',
              BIDDER_NO_TRUMP: 'Bidder had no trump cards',
              SEVENTH_CARD_NO_OTHER_TRUMP_POINT: '7th-card trump had no other trump points',
              ALL_PASS: 'Everyone passed'
            };
            const reasonLabel =
              friendlyReasons[ev.outcome.reason] ?? ev.outcome.reason.replace(/_/g, ' ').toLowerCase();
            setRedealToast(`Redeal · ${reasonLabel}`);
            schedule(() => setRedealToast(''), 3000);
          }
          break;
      }
    }

    if (Object.keys(nextSpeeches).length > 0) {
      setSeatSpeeches((prev) => ({ ...prev, ...nextSpeeches }));
      const capturedSeq = eventSeq;
      schedule(() => {
        setSeatSpeeches((prev) => {
          const copy = { ...prev };
          for (const k of Object.keys(copy)) {
            const seatNum = Number(k) as Seat;
            if (copy[seatNum]?.seq === capturedSeq) {
              delete copy[seatNum];
            }
          }
          return copy;
        });
      }, 2800);
    }

    if (newLogs.length > 0) {
      setHandLog((prev) => [...prev, ...newLogs].slice(-30));
    }
  }, [eventSeq]);

  if (!hand) return null;

  // Clockwise around table: South (seat) -> West (+1, left) -> North (+2, top) -> East (+3, right)
  const bottomSeat = view.seat;
  const leftSeat = ((view.seat + 1) % 4) as Seat;
  const topSeat = ((view.seat + 2) % 4) as Seat;
  const rightSeat = ((view.seat + 3) % 4) as Seat;
  const dealOrder = seatOrderFrom(nextSeat(hand.dealer, view.rules.direction), view.rules.direction);

  const myTeam = view.team;
  const oppTeam = (1 - myTeam) as 0 | 1;

  const isMyTurn = !shuffling && hand.turnSeat === view.seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
  const legal = hand.legalActions;
  const playableCardIds = new Set(
    legal
      .filter((a): a is { readonly type: 'PLAY_CARD'; readonly cardId: string } => a.type === 'PLAY_CARD')
      .map((a) => a.cardId)
  );

  const seatDir = (s: Seat): 'top' | 'left' | 'right' | 'bottom' => {
    if (s === topSeat) return 'top';
    if (s === leftSeat) return 'left';
    if (s === rightSeat) return 'right';
    return 'bottom';
  };

  // Compute each player's latest bid status from bidHistory so during BIDDING you ALWAYS see who bid what!
  const latestBidBySeat: Partial<Record<Seat, number | 'PASS'>> = {};
  for (const b of hand.bidHistory) {
    latestBidBySeat[b.seat] = b.bid;
  }

  const biddingTeam = hand.highestBidder !== null ? ((hand.highestBidder % 2) as 0 | 1) : null;
  const target = hand.effectiveTarget ?? hand.highestBid;
  const bidderPts = biddingTeam !== null ? hand.teamCardPoints[biddingTeam] : 0;
  const progressRatio = target && target > 0 ? Math.min(1, bidderPts / target) : 0;
  const remainingNeeded = target !== null ? Math.max(0, target - bidderPts) : null;

  let callTag = lang === 'bn' ? 'কল চলছে' : 'Auction';
  let needLine = lang === 'bn' ? 'বিড চলছে...' : 'Bidding in progress';

  if (hand.phase === 'BIDDING' && hand.highestBidder !== null && hand.highestBid !== null) {
    const weLead = (hand.highestBidder % 2) === myTeam;
    callTag = `${weLead ? 'WE' : 'THEY'} CALLED ${hand.highestBid}`;
    needLine = `By ${lobby.seats[hand.highestBidder].nickname}`;
  } else if (hand.phase === 'CHOOSE_TRUMP' && hand.highestBidder !== null && hand.highestBid !== null) {
    const weCalled = (hand.highestBidder % 2) === myTeam;
    callTag = `${weCalled ? 'WE' : 'THEY'} CALLED ${hand.highestBid}`;
    needLine =
      hand.highestBidder === view.seat
        ? 'Pick your secret trump'
        : `${lobby.seats[hand.highestBidder].nickname} is picking trump`;
  } else if (hand.phase === 'DOUBLE_REDOUBLE' && hand.highestBidder !== null && hand.highestBid !== null) {
    const weCalled = (hand.highestBidder % 2) === myTeam;
    callTag = `${weCalled ? 'WE' : 'THEY'} CALLED ${hand.highestBid}`;
    needLine = `Double / Redouble?`;
  } else if (hand.phase === 'PLAYING' && target !== null && biddingTeam !== null) {
    const weCalled = biddingTeam === myTeam;
    callTag = `${weCalled ? 'US' : 'THEM'} ${target}${hand.doubleLevel > 1 ? ` ×${hand.doubleLevel}` : ''}`;
    needLine = remainingNeeded === 0 ? `Made · ${bidderPts}/${target}` : `${bidderPts} / ${target}`;
  }

  // Synchronously preserve the just-completed 4-card trick on the exact render frame the 4th card lands
  // so the first 3 cards NEVER unmount/re-animate and ONLY the 4th player's card flies in cleanly!
  // Once the sweep finishes (dismissedTrickKey matches), keep the table clean until the next card is played.
  const lastCompletedKey = hand.lastCompletedTrick
    ? `${hand.handNumber}-${hand.lastCompletedTrick.index}`
    : null;
  const justCompletedTrick =
    hand.currentTrick.plays.length === 0 &&
    hand.lastCompletedTrick !== null &&
    lastCompletedKey !== dismissedTrickKey &&
    latestEvents.some((e) => e.type === 'TRICK_WON')
      ? hand.lastCompletedTrick
      : null;
  const activeResolvedTrick =
    hand.currentTrick.plays.length === 0 ? (resolvingTrick ?? justCompletedTrick) : null;
  const displayedTrick = activeResolvedTrick ?? hand.currentTrick;
  const isShowingResolved = activeResolvedTrick !== null;
  const sweepDir = isShowingResolved && activeResolvedTrick.winner !== null ? seatDir(activeResolvedTrick.winner) : null;

  const latestNews =
    isMyTurn
      ? hand.phase === 'BIDDING'
        ? hand.highestBidder !== null
          ? `Your turn to bid against ${lobby.seats[hand.highestBidder].nickname} (${hand.highestBid})`
          : 'Your turn to open the bid'
        : hand.phase === 'CHOOSE_TRUMP'
          ? 'Choose your secret trump suit'
          : 'Your turn'
      : handLog.length > 0
        ? handLog[handLog.length - 1]!.text
        : `${lobby.seats[hand.turnSeat].nickname}'s turn`;

  const renderRemoteSeat = (s: Seat, slotId: 's1' | 's2' | 's3') => {
    const info = lobby.seats[s];
    const isTurn = !shuffling && hand.turnSeat === s && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
    const speech = seatSpeeches[s];
    const emote = activeEmotes[s];
    const peerKey = info.playerId ?? `seat-${s}`;
    const isSpeaking = voiceState.speakingPeers.includes(peerKey);
    const isMuted = voiceState.mutedPeers.includes(peerKey);
    const isPartner = s === topSeat;
    const seatBid = latestBidBySeat[s];

    return (
      <div class={`k-seat ${isTurn ? 'turn' : ''} ${isSpeaking ? 'speaking' : ''}`} id={slotId}>
        {(emote || speech) && (
          <div
            key={emote ? `em-${emote}` : `sp-${speech?.seq}`}
            class={`say ${emote ? 'say-chat' : speech?.tone === 'bid' ? 'say-bid' : speech?.tone === 'win' ? 'say-win' : ''}`}
          >
            {emote ? t.emotes[emote] : speech?.text}
          </div>
        )}

        <div class="av-wrap">
          {lobby.rules.voiceAllowed && (
            <span
              class={`av-audio-badge ${isSpeaking ? 'mic-live' : ''}`}
              title={isSpeaking ? `${info.nickname} is speaking` : `${info.nickname}'s mic is off`}
              aria-label={isSpeaking ? 'Mic active' : 'Mic off'}
            >
              {isSpeaking ? <IconMic size={11} /> : <IconMicOff size={11} />}
            </span>
          )}

          <div class="av">
            <PortraitAvatar avatarKey={info.avatar} seedIndex={s + 1} size={46} />
            {isTurn && (
              <AvatarTimerRing
                turnDeadlineMs={turnDeadlineMs}
                secondsLeft={secondsLeft}
                totalSeconds={view.rules.turnTimerSeconds || 30}
                paused={votePaused}
              />
            )}
          </div>

          {lobby.rules.voiceAllowed && (
            <button
              type="button"
              class={`av-audio-btn ${isMuted ? 'muted-btn' : ''}`}
              onClick={() => onTogglePeerMute(peerKey)}
              aria-label={isMuted ? `Unmute ${info.nickname}` : `Mute ${info.nickname}`}
              title={isMuted ? 'Unmute player' : 'Mute player'}
            >
              {isMuted ? <IconVolumeOff size={11} /> : <IconVolume size={11} />}
            </button>
          )}
        </div>

        <div class="seat-label">
          <span class="seat-nick">
            {info.nickname}
            {info.isHost && lobby.roomCode !== 'BOT-TABLE' && (
              <span class="host-crown-badge" title="Room Host">
                <IconCrown size={10} /> Host
              </span>
            )}
          </span>
          {isPartner && <span class="seat-sub">partner</span>}

          {/* During BIDDING: persistent badge showing every player's bid or pass */}
          {hand.phase === 'BIDDING' && seatBid !== undefined && (
            <span class={`seat-bid-pill ${seatBid === 'PASS' ? 'pass-pill' : ''}`}>
              {seatBid === 'PASS' ? 'Passed' : `Bid ${seatBid}`}
            </span>
          )}

          {/* After BIDDING: show winning bidder badge */}
          {hand.phase !== 'BIDDING' && hand.highestBidder === s && hand.highestBid !== null && (
            <span class="seat-bid-pill">Bid {hand.highestBid}</span>
          )}
        </div>
      </div>
    );
  };

  const bidActions = legal.filter(
    (a): a is { readonly type: 'PLACE_BID'; readonly amount: number } => a.type === 'PLACE_BID'
  );
  const canPassBid = legal.some((a) => a.type === 'PASS_BID');
  const trumpActions = legal.filter(
    (a): a is { readonly type: 'CHOOSE_TRUMP'; readonly suit: Suit } => a.type === 'CHOOSE_TRUMP'
  );
  const canSeventhTrump = legal.some((a) => a.type === 'CHOOSE_TRUMP_SEVENTH_CARD');
  const canSingleHand = legal.some((a) => a.type === 'DECLARE_SINGLE_HAND');
  const canDouble = legal.some((a) => a.type === 'DOUBLE');
  const canPassDouble = legal.some((a) => a.type === 'PASS_DOUBLE');
  const canRedouble = legal.some((a) => a.type === 'REDOUBLE');
  const canPassRedouble = legal.some((a) => a.type === 'PASS_REDOUBLE');
  const canRevealTrump = legal.some((a) => a.type === 'ASK_REVEAL_TRUMP');
  const canDeclarePair = legal.some((a) => a.type === 'DECLARE_PAIR');

  const myInfo = lobby.seats[bottomSeat];
  const mySpeech = seatSpeeches[bottomSeat];
  const myEmote = activeEmotes[bottomSeat];
  const myBid = latestBidBySeat[bottomSeat];

  return (
    <div class="kantha-table">
      {/* Top Kantha Header: Us (Match Score + Hand Pts) | Contract & Last Game Status | Them */}
      <header class="k-header">
        <div class="k-score-col">
          <span class="k-score-title tabular">
            Us: <strong>{view.teamScores[myTeam] >= 0 ? `+${view.teamScores[myTeam]}` : view.teamScores[myTeam]}</strong>
            <span class="pts-sub"> · {hand.teamCardPoints[myTeam]} pts</span>
          </span>
          <SixPips score={view.teamScores[myTeam]} />
        </div>

        <div class="k-center-info">
          <div class="k-info-line">
            <span class="call-badge">{callTag}</span>
            <span class="need-text tabular">{needLine}</span>
          </div>
          <div class="k-timer-slot">
            {votePaused ? (
              <span class="k-timer tabular paused">Paused</span>
            ) : (
              secondsLeft !== null && <span class="k-timer tabular">{secondsLeft}s</span>
            )}
          </div>
          <div class="k-bar">
            <i style={{ transform: `scaleX(${progressRatio})` }} />
          </div>
          {lastHandSummary && <div class="last-hand-note tabular">{lastHandSummary}</div>}
        </div>

        <div class="k-score-col">
          <span class="k-score-title tabular">
            Them: <strong>{view.teamScores[oppTeam] >= 0 ? `+${view.teamScores[oppTeam]}` : view.teamScores[oppTeam]}</strong>
            <span class="pts-sub"> · {hand.teamCardPoints[oppTeam]} pts</span>
          </span>
          <SixPips score={view.teamScores[oppTeam]} />
        </div>
      </header>

      {/* Main Table Arena with Sleek Stadium/Oval Tabletop (timer lives on active player's avatar!) */}
      <main class="k-arena">
        <div class="arena-table-oval" aria-hidden="true">
          <div class="arena-table-inner" />
        </div>

        {/* Top-left Trump Indicator */}
        <div id="T" class={trumpFlipping ? 'trump-flip' : ''}>
          <span class="t-label">
            {hand.visibleTrumpSuit && !hand.trumpRevealed
              ? `Yours ${suitSymbol(hand.visibleTrumpSuit)}`
              : t.trumpSuit}
          </span>
          {hand.trumpRevealed && hand.visibleTrumpSuit ? (
            <div
              class="t-card t-open"
              style={{ color: getSuitColor(hand.visibleTrumpSuit, theme, fourColor) }}
            >
              <SuitSvg
                suit={hand.visibleTrumpSuit}
                size={20}
                color={getSuitColor(hand.visibleTrumpSuit, theme, fourColor)}
              />
            </div>
          ) : (
            <div class="t-card t-back">?</div>
          )}
        </div>

        {/* Top-right compact table utilities */}
        <div class="k-tools">
          {lobby.roomCode !== 'BOT-TABLE' && (
            <button
              type="button"
              class="k-tool-btn"
              onClick={() => setShowRoomInfo(true)}
              title="Room Code & QR"
              aria-label="Room Code & QR"
            >
              <IconQr size={15} />
            </button>
          )}
          {hand.lastCompletedTrick && (
            <button
              type="button"
              class="k-tool-btn"
              onClick={() => setShowLastTrick(true)}
              title={t.lastTrick}
              aria-label={t.lastTrick}
            >
              <IconHistory size={15} />
            </button>
          )}
          <button
            type="button"
            class="k-tool-btn"
            onClick={() => setShowHandLog(true)}
            title="Hand Log"
            aria-label="Hand Log"
          >
            <IconList size={15} />
          </button>
          <button
            type="button"
            class={`k-tool-btn ${soundOn ? 'is-sound-on' : 'is-sound-off'}`}
            onClick={onToggleSound}
            title={soundOn ? `${t.sound}: On` : `${t.sound}: Off`}
            aria-label={soundOn ? `${t.sound}: On` : `${t.sound}: Off`}
            aria-pressed={soundOn}
          >
            {soundOn ? <IconVolume size={15} /> : <IconVolumeOff size={15} />}
          </button>
          <button
            type="button"
            class="k-tool-btn"
            onClick={onLeave}
            title={t.leaveTable}
            aria-label={t.leaveTable}
          >
            <IconLogOut size={15} />
          </button>
        </div>

        {/* Center Realistic 3D Riffle Shuffle & Card Distribution Animation */}
        {shuffling && (
          <ShuffleDeck
            soundOn={soundOn}
            theme={theme}
            cardStyle={cardStyle}
            onComplete={handleShuffleComplete}
          />
        )}

        {redealToast && (
          <div class="redeal-toast" role="status">
            {redealToast}
          </div>
        )}

        {flyingDealCards && (
          <div class="deal-burst" aria-hidden="true">
            {[0, 1, 2, 3].flatMap((cardIdx) =>
              dealOrder.map((seat, seatIdx) => {
                const dir = seatDir(seat);
                const delayMs = (cardIdx * 4 + seatIdx) * 45;
                return (
                  <div
                    key={`${dir}-${cardIdx}`}
                    class={`deal-fly deal-to-${dir}`}
                    style={{ '--d': `${delayMs}ms` } as Record<string, string>}
                  />
                );
              })
            )}
          </div>
        )}

        {/* Persistent Bidding Board in center during BIDDING so you know exactly who you're bidding against */}
        {hand.phase === 'BIDDING' && !shuffling && (
          <div class="bid-board">
            <div class="bid-board-title">Auction · Min {view.rules.minBid}</div>
            <div class="bid-board-rows">
              {dealOrder.map((s) => {
                const b = latestBidBySeat[s];
                const isHighest = hand.highestBidder === s;
                const isTurnNow = hand.turnSeat === s;
                return (
                  <div
                    key={s}
                    class={`bid-board-row ${isHighest ? 'highest' : ''} ${isTurnNow ? 'active' : ''}`}
                  >
                    <span class="bid-who">
                      {lobby.seats[s].nickname}
                      {s === view.seat ? ' (You)' : s === topSeat ? ' (Partner)' : ''}
                    </span>
                    <span class="bid-val tabular">
                      {b === undefined ? (isTurnNow ? 'Thinking...' : '—') : b === 'PASS' ? 'Pass' : `Bid ${b}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Center 4 Angled Trick Slots (with +3 / +2 / +1 / 0 point badges + sweep to winner!) */}
        <div class={`k-trick-layer ${sweeping && sweepDir ? `sweep-to-${sweepDir}` : ''}`}>
          {displayedTrick.plays.map((p) => {
            const dir = seatDir(p.seat);
            const isWin = isShowingResolved && activeResolvedTrick?.winner === p.seat;
            const slotId = dir === 'bottom' ? 'p0' : dir === 'right' ? 'p1' : dir === 'top' ? 'p2' : 'p3';
            return (
              <div key={`${displayedTrick.index}-${p.seat}-${p.card.id}`} class="k-slot" id={slotId}>
                <CardView
                  card={p.card}
                  theme={theme}
                  cardStyle={cardStyle}
                  fourColor={fourColor}
                  compact
                  winning={isWin}
                  showPointBadge
                  tossFrom={dir}
                />
              </div>
            );
          })}
        </div>

        {isShowingResolved && !sweeping && activeResolvedTrick?.winner !== null && (
          <div class="trick-win-ribbon">
            {lobby.seats[activeResolvedTrick.winner].nickname} takes the trick · +{activeResolvedTrick.points} pts
          </div>
        )}

        {/* Dramatic Kantha Suit Burst on Trump Reveal */}
        {trumpBurstSuit && (
          <div
            class="k-burst"
            style={{ color: getSuitColor(trumpBurstSuit, theme, fourColor) }}
            aria-hidden="true"
          >
            <SuitSvg
              suit={trumpBurstSuit}
              size={180}
              color={getSuitColor(trumpBurstSuit, theme, fourColor)}
            />
          </div>
        )}

        {/* 3 Remote Seats */}
        {renderRemoteSeat(rightSeat, 's1')}
        {renderRemoteSeat(topSeat, 's2')}
        {renderRemoteSeat(leftSeat, 's3')}
      </main>

      {/* Host Lost Takeover Banner */}
      {hostLost && (
        <div class="k-news-banner">
          <button type="button" class="k-btn go" onClick={onTakeOverHost}>
            {t.takeOverHost}
          </button>
        </div>
      )}

      {/* Live News Line */}
      <div id="news" class={isMyTurn ? 'news-my-turn' : ''}>
        {voiceState.error ? voiceState.error : shuffling ? 'Shuffling deck...' : latestNews}
      </div>

      {/* Contextual Action Bar (hidden while shuffling) */}
      <div id="A">
        {!shuffling && bidActions.slice(0, 6).map((b) => (
          <button key={b.amount} type="button" class="k-btn go bid-pop" onClick={() => onAction(b)}>
            {t.bid} {b.amount}
          </button>
        ))}
        {!shuffling && canPassBid && (
          <button type="button" class="k-btn bid-pop" onClick={() => onAction({ type: 'PASS_BID' })}>
            {t.pass}
          </button>
        )}

        {trumpActions.map((a) => {
          const suitCol = getSuitColor(a.suit, theme, fourColor);
          const suitLabel = a.suit === 'S' ? 'Spades' : a.suit === 'H' ? 'Hearts' : a.suit === 'D' ? 'Diamonds' : 'Clubs';
          return (
            <button
              key={a.suit}
              type="button"
              class="trump-pick-btn bid-pop"
              style={{ color: suitCol }}
              onClick={() => onAction(a)}
              aria-label={`Choose ${suitLabel} as trump`}
            >
              <SuitSvg suit={a.suit} size={24} color={suitCol} />
              <span>{suitLabel}</span>
            </button>
          );
        })}
        {canSeventhTrump && (
          <button type="button" class="k-btn bid-pop" onClick={() => onAction({ type: 'CHOOSE_TRUMP_SEVENTH_CARD' })}>
            {t.seventhCard}
          </button>
        )}

        {canSingleHand && (
          <button type="button" class="k-btn go bid-pop" onClick={() => onAction({ type: 'DECLARE_SINGLE_HAND' })}>
            {t.singleHand}
          </button>
        )}
        {canDouble && (
          <button type="button" class="k-btn go bid-pop" onClick={() => onAction({ type: 'DOUBLE' })}>
            {t.double}
          </button>
        )}
        {canPassDouble && (
          <button type="button" class="k-btn bid-pop" onClick={() => onAction({ type: 'PASS_DOUBLE' })}>
            {t.noDouble}
          </button>
        )}
        {canRedouble && (
          <button type="button" class="k-btn go bid-pop" onClick={() => onAction({ type: 'REDOUBLE' })}>
            {t.redouble}
          </button>
        )}
        {canPassRedouble && (
          <button type="button" class="k-btn bid-pop" onClick={() => onAction({ type: 'PASS_REDOUBLE' })}>
            {t.noRedouble}
          </button>
        )}

        {canRevealTrump && (
          <button type="button" class="k-btn go bid-pop" onClick={() => onAction({ type: 'ASK_REVEAL_TRUMP' })}>
            <IconEye size={14} /> {t.revealTrump}
          </button>
        )}
        {canDeclarePair && (
          <button type="button" class="k-btn go bid-pop" onClick={() => onAction({ type: 'DECLARE_PAIR' })}>
            <IconCrown size={14} /> {t.declarePair}
          </button>
        )}
      </div>

      {/* Dedicated Bottom-Right Quick Emote Dock (never shifts #A buttons off-center) */}
      <div class="emote-dock">
        {showEmotes && (
          <div class="emote-drawer">
            {EMOTE_LIST.map((em) => (
              <button
                key={em}
                type="button"
                class="k-btn bid-pop"
                style={{ padding: '6px 11px', fontSize: '12px' }}
                onClick={() => {
                  onEmote(em);
                  setShowEmotes(false);
                }}
              >
                {t.emotes[em]}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          class="k-tool-btn"
          style={{ width: '36px', height: '36px' }}
          onClick={() => setShowEmotes((v) => !v)}
          aria-label="Quick emotes"
          title="Quick emotes"
        >
          <IconSmile size={17} />
        </button>
      </div>

      {/* Bottom Dock: Fanned Hand ABOVE (hidden during shuffle so cards fly in only when dealt!), Your Centered Avatar + Mic/Speaker BELOW */}
      <div class="bottom-dock">
        <div id="H" key={`hand-${hand.handNumber}-${dealingWave}`}>
          {!shuffling && hand.myCards.map((card, i) => {
            const d = i - (hand.myCards.length - 1) / 2;
            const isPlayable = isMyTurn && playableCardIds.has(card.id);
            const isDimmed = isMyTurn && hand.phase === 'PLAYING' && playableCardIds.size > 0 && !isPlayable;
            return (
              <CardView
                key={card.id}
                card={card}
                theme={theme}
                cardStyle={cardStyle}
                fourColor={fourColor}
                playable={isPlayable}
                dimmed={isDimmed}
                hiddenSeventh={hand.myHiddenSeventhCardId === card.id}
                fanStyle={
                  {
                    '--r': `${d * 3.6}deg`,
                    '--y': `${d * d * 1.4}px`,
                    '--deal-delay': `${i * 65}ms`
                  } as Record<string, string>
                }
                onClick={() => onAction({ type: 'PLAY_CARD', cardId: card.id })}
              />
            );
          })}
        </div>

        <div class={`self-center-bar ${isMyTurn ? 'turn' : ''} ${voiceState.localSpeaking ? 'speaking' : ''}`}>
          {(myEmote || mySpeech) && (
            <div
              key={myEmote ? `me-${myEmote}` : `msp-${mySpeech?.seq}`}
              class={`say ${myEmote ? 'say-chat' : mySpeech?.tone === 'bid' ? 'say-bid' : mySpeech?.tone === 'win' ? 'say-win' : ''}`}
            >
              {myEmote ? t.emotes[myEmote] : mySpeech?.text}
            </div>
          )}

          {lobby.rules.voiceAllowed && (
            <button
              type="button"
              class={`av-audio-btn ${voiceState.micEnabled ? 'mic-live' : ''}`}
              onClick={onToggleMic}
              aria-label={voiceState.micEnabled ? t.micOn : t.micOff}
              title={voiceState.micEnabled ? t.micOn : t.micOff}
            >
              {voiceState.micEnabled ? <IconMic size={14} /> : <IconMicOff size={14} />}
            </button>
          )}

          <div class="av av-self">
            <PortraitAvatar avatarKey={myInfo.avatar} seedIndex={0} size={42} />
            {isMyTurn && (
              <AvatarTimerRing
                turnDeadlineMs={turnDeadlineMs}
                secondsLeft={secondsLeft}
                totalSeconds={view.rules.turnTimerSeconds || 30}
                paused={votePaused}
              />
            )}
          </div>

          {lobby.rules.voiceAllowed && (
            <button
              type="button"
              class={`av-audio-btn ${voiceState.masterMuted ? 'muted-btn' : ''}`}
              onClick={onToggleMasterMute}
              aria-label={voiceState.masterMuted ? t.unmuteAll : t.muteAll}
              title={voiceState.masterMuted ? t.unmuteAll : t.muteAll}
            >
              {voiceState.masterMuted ? <IconVolumeOff size={14} /> : <IconVolume size={14} />}
            </button>
          )}

          <div class="self-meta">
            <span class="seat-nick">
              {myInfo.nickname}
              {isHost && lobby.roomCode !== 'BOT-TABLE' && (
                <span class="host-crown-badge" title="You are the Room Host">
                  <IconCrown size={10} /> Host
                </span>
              )}
            </span>
            {hand.phase === 'BIDDING' && myBid !== undefined ? (
              <span class={`seat-bid-pill ${myBid === 'PASS' ? 'pass-pill' : ''}`}>
                {myBid === 'PASS' ? 'Passed' : `Bid ${myBid}`}
              </span>
            ) : isMyTurn ? (
              <span class="my-turn-chip">{t.yourTurn}</span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Last Trick Popover */}
      {showLastTrick && hand.lastCompletedTrick && (
        <div class="modal-backdrop" onClick={() => setShowLastTrick(false)}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">
                {t.lastTrick} (+{hand.lastCompletedTrick.points} pts)
              </h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setShowLastTrick(false)}>
                <IconClose size={16} />
              </button>
            </div>
            <div class="row" style={{ justifyContent: 'center', gap: '0.75rem' }}>
              {hand.lastCompletedTrick.plays.map((p) => (
                <div key={p.seat} class="col" style={{ alignItems: 'center' }}>
                  <span class="muted">{lobby.seats[p.seat].nickname}</span>
                  <CardView
                    card={p.card}
                    theme={theme}
                    cardStyle={cardStyle}
                    fourColor={fourColor}
                    compact
                    showPointBadge
                    winning={hand.lastCompletedTrick?.winner === p.seat}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hand Log Modal */}
      {showHandLog && (
        <div class="modal-backdrop" onClick={() => setShowHandLog(false)}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">Table Log</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setShowHandLog(false)}>
                <IconClose size={16} />
              </button>
            </div>
            <div class="chronicle-list">
              {handLog.length === 0 ? (
                <div class="muted">No actions yet.</div>
              ) : (
                handLog.map((e) => (
                  <div key={e.id} class="chronicle-item">
                    {e.text}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Regal Hand Over / Match Over Scorecard Overlay (waits for final trick sweep to winner first!) */}
      {(hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') &&
        !isShowingResolved &&
        hand.outcome &&
        hand.outcome.type === 'SCORED' && (() => {
          const out = hand.outcome;
          const weBid = out.biddingTeam === myTeam;
          const usHandPts = weBid ? out.bidderPoints : out.defenderPoints;
          const themHandPts = weBid ? out.defenderPoints : out.bidderPoints;
          const ratio = Math.min(1, out.bidderPoints / Math.max(1, out.effectiveTarget));
          return (
            <div class="k-overlay">
              <div class="result-card">
                <div class={`result-badge ${out.madeContract ? 'made' : 'failed'}`}>
                  {out.madeContract ? t.madeContract : t.failedContract} ·{' '}
                  {out.gamePointsDelta > 0 ? `+${out.gamePointsDelta}` : out.gamePointsDelta} match pt
                </div>

                <div class="result-hero">
                  <span class="result-scored tabular">{out.bidderPoints}</span>
                  <span class="result-divider">/</span>
                  <span class="result-target tabular">{out.effectiveTarget}</span>
                </div>

                <p class="result-contract-line">
                  <strong>{weBid ? 'We called' : 'They called'} {out.effectiveTarget}</strong>
                  {hand.visibleTrumpSuit && (
                    <span class="result-trump-chip">
                      Trump{' '}
                      <SuitSvg
                        suit={hand.visibleTrumpSuit}
                        size={14}
                        color={getSuitColor(hand.visibleTrumpSuit, theme, fourColor)}
                      />
                    </span>
                  )}
                </p>

                <div class="result-progress">
                  <i style={{ transform: `scaleX(${ratio})` }} />
                </div>

                <div class="result-teams">
                  <div class={`result-team-box ${weBid ? 'bidder-box' : ''}`}>
                    <span class="rt-name">Us {weBid ? '(Called)' : ''}</span>
                    <strong class="rt-match tabular">
                      {view.teamScores[myTeam] >= 0 ? `+${view.teamScores[myTeam]}` : view.teamScores[myTeam]}
                    </strong>
                    <span class="rt-hand tabular">{usHandPts} card pts</span>
                    <SixPips score={view.teamScores[myTeam]} />
                  </div>
                  <div class={`result-team-box ${!weBid ? 'bidder-box' : ''}`}>
                    <span class="rt-name">Them {!weBid ? '(Called)' : ''}</span>
                    <strong class="rt-match tabular">
                      {view.teamScores[oppTeam] >= 0 ? `+${view.teamScores[oppTeam]}` : view.teamScores[oppTeam]}
                    </strong>
                    <span class="rt-hand tabular">{themHandPts} card pts</span>
                    <SixPips score={view.teamScores[oppTeam]} />
                  </div>
                </div>

                {hand.phase === 'MATCH_OVER' && (
                  <p class="k-overlay-win">
                    {view.winnerTeam === myTeam ? 'We win the match!' : 'They win the match.'}
                  </p>
                )}

                <div class="row" style={{ justifyContent: 'center', marginTop: '4px' }}>
                  {hand.phase === 'MATCH_OVER' ? (
                    isHost ? (
                      <button type="button" class="k-btn go" onClick={onRematch}>
                        {t.rematch}
                      </button>
                    ) : (
                      <span class="muted">{t.waitingHost}</span>
                    )
                  ) : (() => {
                    const connectedHumans = lobby.seats.filter((s) => !s.isBot && s.connected);
                    const connectedSeatSet = new Set(connectedHumans.map((s) => s.seat));
                    const readyList = (lobby.readySeats ?? []).filter((seat) => connectedSeatSet.has(seat));
                    const iAmReady = readyList.includes(view.seat);
                    const multiHuman = connectedHumans.length > 1;
                    return (
                      <>
                        {multiHuman ? (
                          <button
                            type="button"
                            class={`k-btn ${iAmReady ? '' : 'go'}`}
                            disabled={iAmReady}
                            onClick={onReadyNextHand}
                          >
                            {iAmReady
                              ? `✓ Ready (${readyList.length}/${connectedHumans.length})`
                              : `Ready (${readyList.length}/${connectedHumans.length})`}
                          </button>
                        ) : null}
                        {isHost && (
                          <button type="button" class="k-btn go" onClick={() => onAction({ type: 'START_HAND' })}>
                            {multiHuman ? 'Deal Now' : t.nextHand}
                          </button>
                        )}
                      </>
                    );
                  })()}
                  <button type="button" class="k-btn" onClick={onLeave}>
                    {t.leaveTable}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* In-Game Room Code & QR Modal (always accessible to Host & Guests) */}
      {showRoomInfo && lobby.roomCode !== 'BOT-TABLE' && (
        <div class="modal-backdrop" onClick={() => setShowRoomInfo(false)}>
          <div class="modal-card" style={{ alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div class="modal-header" style={{ width: '100%' }}>
              <h3 class="modal-title">Table Code &amp; QR</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setShowRoomInfo(false)}>
                <IconClose size={16} />
              </button>
            </div>
            <div class="room-code-text tabular">{lobby.roomCode}</div>
            {roomQrUrl && (
              <div class="qr-box">
                <img src={roomQrUrl} alt="Table QR Code" width={164} height={164} />
              </div>
            )}
            <div class="lobby-action-grid cols-2" style={{ width: '100%' }}>
              <button
                type="button"
                class="btn btn-sm btn-primary"
                onClick={() => {
                  void navigator.clipboard?.writeText(lobby.roomCode);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1800);
                }}
              >
                {copiedCode ? 'Copied!' : 'Copy Code'}
              </button>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() => {
                  const url = `${window.location.origin}${window.location.pathname}#join=${encodeURIComponent(lobby.roomCode)}`;
                  void navigator.clipboard?.writeText(url);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1800);
                }}
              >
                Copy Link
              </button>
            </div>

            {onInviteFriend && friends.length > 0 && (() => {
              const seatedIds = new Set(
                lobby.seats.filter((s) => !s.isBot && s.connected && s.playerId).map((s) => s.playerId as string)
              );
              const onlineFriends = friends.filter(
                (f) =>
                  !seatedIds.has(f.playerId) &&
                  Boolean((friendPresence[f.playerId] ?? friendPresence[f.pairSecret])?.online)
              );
              return (
                <div class="col" style={{ width: '100%', gap: '0.45rem', marginTop: '0.25rem' }}>
                  <div class="row-between">
                    <span class="field-label">Invite Online Friends</span>
                    <span class="hud-pill accent">{onlineFriends.length} Online</span>
                  </div>
                  {onlineFriends.length === 0 ? (
                    <span class="muted" style={{ fontSize: '0.78rem' }}>
                      No friends online right now — share the code or link above.
                    </span>
                  ) : (
                    <div class="lobby-invite-list">
                      {onlineFriends.map((f) => {
                        const sent = Boolean(invitedInGame[f.playerId]);
                        return (
                          <div key={f.playerId} class="lobby-invite-row online">
                            <div class="row" style={{ gap: '0.5rem', minWidth: 0 }}>
                              <PortraitAvatar avatarKey={f.avatar} seedIndex={1} size={30} />
                              <strong class="friend-name" style={{ fontSize: '0.84rem' }}>{f.nickname}</strong>
                            </div>
                            <button
                              type="button"
                              class={`btn btn-sm ${sent ? '' : 'btn-primary'}`}
                              disabled={sent}
                              onClick={() => {
                                onInviteFriend(f);
                                setInvitedInGame((prev) => ({ ...prev, [f.playerId]: true }));
                                setTimeout(() => {
                                  setInvitedInGame((prev) => ({ ...prev, [f.playerId]: false }));
                                }, 4000);
                              }}
                            >
                              {sent ? 'Invited ✓' : 'Invite'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
