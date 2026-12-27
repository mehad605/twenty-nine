import { useEffect, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import type { GameRules, Seat } from '@twenty9/engine';
import type { LobbySnapshot } from '@twenty9/protocol';
import { OfflineQrTransport, type SavedFriend, type VoiceState } from '@twenty9/net';
import { STRINGS, type Lang } from '../i18n.js';
import { PortraitAvatar } from './Avatars.js';
import {
  IconCopy,
  IconLock,
  IconLogOut,
  IconMic,
  IconMicOff,
  IconUnlock,
  IconUsers,
  IconVolume,
  IconVolumeOff
} from './Icons.js';
import type { FriendStatusView } from './Modals.js';
import { QrScannerModal } from './QrScannerModal.js';

interface LobbyViewProps {
  lang: Lang;
  lobby: LobbySnapshot;
  isHost: boolean;
  mySeat: Seat;
  voiceState?: VoiceState;
  onToggleMic?: () => void;
  onToggleMasterMute?: () => void;
  onTogglePeerMute?: (peerId: string) => void;
  friends?: readonly SavedFriend[];
  friendPresence?: Record<string, FriendStatusView>;
  onInviteFriend?: (friend: SavedFriend) => void;
  onOpenFriends?: () => void;
  offlineQrTransport?: OfflineQrTransport | null;
  onUpdateRules: (partial: Partial<GameRules>) => void;
  onToggleLock: () => void;
  onPickSeat: (seat: Seat) => void;
  onKickSeat: (seat: Seat) => void;
  onStartMatch: () => void;
  onLeave: () => void;
}

export function LobbyView({
  lang,
  lobby,
  isHost,
  mySeat,
  voiceState,
  onToggleMic,
  onToggleMasterMute,
  onTogglePeerMute,
  friends = [],
  friendPresence = {},
  onInviteFriend,
  onOpenFriends,
  offlineQrTransport,
  onUpdateRules,
  onToggleLock,
  onPickSeat,
  onKickSeat,
  onStartMatch,
  onLeave
}: LobbyViewProps) {
  const t = STRINGS[lang];
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copiedMsg, setCopiedMsg] = useState<string>('');
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [scanningAnswerQr, setScanningAnswerQr] = useState(false);
  const [tableTitle, setTableTitle] = useState<string>(lobby.roomCode);
  const [editingTitle, setEditingTitle] = useState<boolean>(false);
  const [rulesExpanded, setRulesExpanded] = useState<boolean>(isHost);
  const [friendSearch, setFriendSearch] = useState<string>('');
  const [showFriendSearch, setShowFriendSearch] = useState<boolean>(false);

  useEffect(() => {
    setRulesExpanded(isHost);
  }, [isHost]);

  useEffect(() => {
    setTableTitle(lobby.roomCode);
  }, [lobby.roomCode]);

  const [pendingPeerId, setPendingPeerId] = useState<string | null>(null);
  const [offerCode, setOfferCode] = useState<string>('');
  const [offerQrUrl, setOfferQrUrl] = useState<string>('');
  const [answerInput, setAnswerInput] = useState<string>('');
  const [pairStatus, setPairStatus] = useState<string>('');

  const shareLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#join=${encodeURIComponent(lobby.roomCode)}`
      : lobby.roomCode;

  useEffect(() => {
    if (lobby.roomCode && lobby.roomCode !== 'BOT-TABLE' && lobby.roomCode !== 'OFFLINE-LAN') {
      void QRCode.toDataURL(shareLink, { width: 140, margin: 1 }).then(setQrUrl).catch(() => {});
    } else {
      setQrUrl('');
    }
  }, [lobby.roomCode, shareLink]);

  const copyText = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedMsg(label);
      setTimeout(() => setCopiedMsg(''), 1800);
    });
  };

  const handleCreateOfflineOffer = async () => {
    if (!offlineQrTransport) return;
    try {
      setPairStatus('Generating local offer...');
      const { peerId, offerCode: code } = await offlineQrTransport.createOfferForGuest();
      setPendingPeerId(peerId);
      setOfferCode(code);
      setAnswerInput('');
      setPairStatus('Share this QR or T29-... text code with the guest, then paste their Answer below.');
      const url = await QRCode.toDataURL(code, { width: 180, margin: 1 }).catch(() => '');
      setOfferQrUrl(url);
    } catch (err) {
      setPairStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleAcceptOfflineAnswer = async () => {
    if (!offlineQrTransport || !pendingPeerId || !answerInput.trim()) return;
    try {
      await offlineQrTransport.acceptAnswerFromGuest(pendingPeerId, answerInput.trim());
      setPairStatus('Guest connected! You can add another guest or start the match.');
      setPendingPeerId(null);
      setOfferCode('');
      setOfferQrUrl('');
      setAnswerInput('');
    } catch (err) {
      setPairStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const rules = lobby.rules;
  const isOnlineRoom = lobby.roomCode !== 'BOT-TABLE' && lobby.roomCode !== 'OFFLINE-LAN';
  const humanCount = lobby.seats.filter((s) => !s.isBot && s.connected).length;
  const isRoomFull = humanCount >= 4;
  const seatedPlayerIds = new Set(
    lobby.seats.filter((s) => !s.isBot && s.connected && s.playerId).map((s) => s.playerId as string)
  );
  const teamASeats = [lobby.seats[0], lobby.seats[2]];
  const teamBSeats = [lobby.seats[1], lobby.seats[3]];

  const renderSeatCard = (s: LobbySnapshot['seats'][number]) => {
    const isMine = s.seat === mySeat;
    const canSit = s.isBot && !isMine;
    const peerKey = s.playerId ?? `seat-${s.seat}`;
    const voiceActive = isOnlineRoom && lobby.rules.voiceAllowed && Boolean(voiceState);
    const isSpeaking =
      voiceActive && (isMine ? voiceState!.localSpeaking : voiceState!.speakingPeers.includes(peerKey));
    const isPeerMuted = Boolean(voiceState?.mutedPeers.includes(peerKey));

    return (
      <div
        key={s.seat}
        role={canSit ? 'button' : undefined}
        tabIndex={canSit ? 0 : undefined}
        class={`lobby-seat-tile ${isMine ? 'is-mine' : ''} ${s.isBot ? 'is-bot' : ''} ${canSit ? 'is-clickable' : ''} ${isSpeaking ? 'is-speaking' : ''}`}
        onClick={canSit ? () => onPickSeat(s.seat) : undefined}
        onKeyDown={
          canSit
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPickSeat(s.seat);
                }
              }
            : undefined
        }
        title={canSit ? `Click to sit in Seat ${s.seat + 1}` : undefined}
      >
        <div class="lobby-seat-av-row">
          {/* Left of avatar: Mic control (interactive for YOU, live status badge for other human players) */}
          {voiceActive && isMine && (
            <button
              type="button"
              class={`lobby-av-audio ${voiceState!.micEnabled ? 'is-live' : ''}`}
              aria-label={voiceState!.micEnabled ? t.micOn : t.micOff}
              title={voiceState!.micEnabled ? 'Mute microphone' : 'Turn on microphone'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMic?.();
              }}
            >
              {voiceState!.micEnabled ? <IconMic size={14} /> : <IconMicOff size={14} />}
            </button>
          )}
          {voiceActive && !isMine && !s.isBot && (
            <span
              class={`lobby-av-audio is-badge ${isSpeaking ? 'is-live' : ''}`}
              title={isSpeaking ? `${s.nickname} is speaking` : `${s.nickname}'s mic`}
            >
              {isSpeaking ? <IconMic size={14} /> : <IconMicOff size={14} />}
            </span>
          )}

          <div class={`lobby-seat-avatar ${isSpeaking ? 'is-speaking' : ''}`}>
            <PortraitAvatar avatarKey={s.avatar} seedIndex={s.seat} size={58} />
          </div>

          {/* Right of avatar: Speaker/Mute control (master mute for YOU, per-player mute for other humans) */}
          {voiceActive && isMine && (
            <button
              type="button"
              class={`lobby-av-audio ${voiceState!.masterMuted ? 'is-muted' : ''}`}
              aria-label={voiceState!.masterMuted ? t.unmuteAll : t.muteAll}
              title={voiceState!.masterMuted ? 'Unmute room audio' : 'Mute room audio'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMasterMute?.();
              }}
            >
              {voiceState!.masterMuted ? <IconVolumeOff size={14} /> : <IconVolume size={14} />}
            </button>
          )}
          {voiceActive && !isMine && !s.isBot && (
            <button
              type="button"
              class={`lobby-av-audio ${isPeerMuted ? 'is-muted' : ''}`}
              aria-label={isPeerMuted ? `Unmute ${s.nickname}` : `Mute ${s.nickname}`}
              title={isPeerMuted ? `Unmute ${s.nickname}` : `Mute ${s.nickname}`}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePeerMute?.(peerKey);
              }}
            >
              {isPeerMuted ? <IconVolumeOff size={14} /> : <IconVolume size={14} />}
            </button>
          )}
        </div>

        <strong class="lobby-seat-name">{s.nickname}</strong>
        <div class="lobby-seat-tags">
          {isMine && <span class="seat-tag tag-you">YOU</span>}
          {s.isHost && <span class="seat-tag tag-host">HOST</span>}
          {s.isBot && <span class="seat-tag tag-bot">BOT</span>}
          {!isMine && !s.isHost && !s.isBot && <span class="seat-tag tag-player">PLAYER</span>}
          {canSit && <span class="seat-tag tag-sit">{t.pickSeat}</span>}
          {isHost && !s.isBot && !s.isHost && (
            <button
              type="button"
              class="seat-tag tag-kick"
              onClick={(e) => {
                e.stopPropagation();
                onKickSeat(s.seat);
              }}
            >
              {t.kick}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div class="home-shell lobby-shell">
      {/* Solo / Offline Table Header (Online rooms integrate Leave & Lock cleanly inside the Room Card) */}
      {!isOnlineRoom && (
        <header class="panel lobby-solo-header">
          <div class="row" style={{ gap: '0.5rem', alignItems: 'center', minWidth: 0 }}>
            {editingTitle && isHost ? (
              <div class="row" style={{ gap: '0.35rem', flexWrap: 'nowrap' }}>
                <input
                  class="input"
                  maxLength={14}
                  value={tableTitle}
                  onInput={(e) => setTableTitle((e.target as HTMLInputElement).value.slice(0, 14))}
                  style={{ padding: '0.28rem 0.55rem', fontSize: '0.9rem', fontWeight: 700, width: '140px' }}
                />
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  onClick={() => {
                    if (!tableTitle.trim()) setTableTitle(lobby.roomCode);
                    setEditingTitle(false);
                  }}
                >
                  Save
                </button>
              </div>
            ) : (
              <>
                <span class="lobby-mode-chip">SOLO</span>
                <strong class="lobby-room-title tabular">{tableTitle}</strong>
                {isHost && (
                  <button
                    type="button"
                    class="btn btn-sm lobby-copy-chip"
                    onClick={() => setEditingTitle(true)}
                  >
                    Edit
                  </button>
                )}
              </>
            )}
          </div>
          <button type="button" class="btn btn-sm lobby-leave-btn" onClick={onLeave}>
            <IconLogOut size={14} /> {t.leaveTable}
          </button>
        </header>
      )}

      {voiceState?.error && <div class="notice-bar" style={{ justifyContent: 'center' }}>{voiceState.error}</div>}
      {copiedMsg && <div class="notice-bar" style={{ justifyContent: 'center' }}>{copiedMsg}</div>}

      {/* Main Equal-Height 2-Column Arcade Lobby Grid: Team A & B (Left) | House Rules (Right) */}
      <div class="lobby-two-col">
        {/* Left Column: Vibrant Team A & Team B Cards (stretches to exact height of House Rules) */}
        <div class="lobby-teams-col">
          <section class="lobby-team-card team-a">
            <div class="lobby-team-head">
              <strong>Team A</strong>
              <span>Seats 1 &amp; 3</span>
            </div>
            <div class="lobby-team-seats">
              {teamASeats.map(renderSeatCard)}
            </div>
          </section>

          <section class="lobby-team-card team-b">
            <div class="lobby-team-head">
              <strong>Team B</strong>
              <span>Seats 2 &amp; 4</span>
            </div>
            <div class="lobby-team-seats">
              {teamBSeats.map(renderSeatCard)}
            </div>
          </section>
        </div>

        {/* Right Column: Clean House Rules Panel (Host: expanded by default; Guests: collapsed by default) */}
        <section class={`panel col lobby-rules-panel ${rulesExpanded ? 'is-expanded' : 'is-collapsed'}`}>
          <button
            type="button"
            class="lobby-rules-head lobby-rules-toggle"
            aria-expanded={rulesExpanded}
            onClick={() => setRulesExpanded((v) => !v)}
          >
            <strong>⚙ House Rules</strong>
            <span class="lobby-rules-head-right">
              {!rulesExpanded && (
                <span class="lobby-rules-summary">
                  Min {rules.minBid} · {rules.direction} · {rules.turnTimerSeconds === 0 ? 'No Timer' : `${rules.turnTimerSeconds}s`}
                </span>
              )}
              <span class={`lobby-rules-chevron-btn ${rulesExpanded ? 'is-open' : ''}`} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </span>
          </button>

          {rulesExpanded && <div class="lobby-rules-list">
            <div class="lobby-rule-row">
              <span>Min Bid</span>
              <div class="seg-pills">
                {([15, 16] as const).map((mb) => (
                  <button
                    key={mb}
                    type="button"
                    disabled={!isHost}
                    class={`seg-pill ${rules.minBid === mb ? 'active' : ''}`}
                    onClick={() => onUpdateRules({ minBid: mb })}
                  >
                    {mb}
                  </button>
                ))}
              </div>
            </div>

            <div class="lobby-rule-row">
              <span>Direction</span>
              <div class="seg-pills">
                {(['CCW', 'CW'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    disabled={!isHost}
                    class={`seg-pill ${rules.direction === dir ? 'active' : ''}`}
                    onClick={() => onUpdateRules({ direction: dir })}
                  >
                    {dir === 'CCW' ? '↺ CCW' : '↻ CW'}
                  </button>
                ))}
              </div>
            </div>

            <div class="lobby-rule-row">
              <span>Turn Timer</span>
              <div class="seg-pills">
                {([0, 20, 30, 45] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={!isHost}
                    class={`seg-pill ${rules.turnTimerSeconds === sec ? 'active' : ''}`}
                    onClick={() => onUpdateRules({ turnTimerSeconds: sec })}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            {(
              [
                ['Last Trick (+1)', 'lastTrickBonus'],
                ['Double / Redouble', 'allowDoubleRedouble'],
                ['7th-Card Trump', 'allowSeventhCardTrump'],
                ['Single Hand', 'allowSingleHand'],
                ['0-pt Redeal', 'redealZeroPointInitialHand'],
                ['4-Jacks Redeal', 'redealFourJacks'],
                ['Must Overtrump', 'mustOvertrump'],
                ['Auto-Double ≥21', 'autoDoubleHighBid'],
                ['Voice Chat', 'voiceAllowed']
              ] as const
            ).map(([label, key]) => {
              const on = Boolean(rules[key]);
              return (
                <div class="lobby-rule-row" key={key}>
                  <span>{label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    disabled={!isHost}
                    class={`toggle-switch ${on ? 'on' : ''}`}
                    onClick={() => onUpdateRules({ [key]: !on })}
                  >
                    <span class="toggle-knob" />
                  </button>
                </div>
              );
            })}
          </div>}
        </section>
      </div>

      {/* Unified Online Room Card: Left Open/Full | Center Room Code | Right Leave -> Centered QR + Copy -> Online Friends */}
      {isOnlineRoom && (
        <section class="panel lobby-invite-banner">
          <div class="lobby-card-topbar">
            <div class="lobby-card-top-left">
              {isHost &&
                (isRoomFull ? (
                  <span class="lobby-lock-chip is-locked" title="Table is full (4/4) — auto-locked">
                    <IconLock size={13} /> Full
                  </span>
                ) : (
                  <button
                    type="button"
                    class={`btn btn-sm lobby-lock-btn ${lobby.locked ? 'is-locked' : ''}`}
                    onClick={onToggleLock}
                    title={lobby.locked ? 'Unlock room so others can join' : 'Lock room to prevent new joins'}
                  >
                    {lobby.locked ? <IconLock size={13} /> : <IconUnlock size={13} />}
                    <span>{lobby.locked ? 'Locked' : 'Open'}</span>
                  </button>
                ))}
            </div>
            <strong class="lobby-card-code tabular">{lobby.roomCode}</strong>
            <div class="lobby-card-top-right">
              <button type="button" class="btn btn-sm lobby-leave-btn" onClick={onLeave}>
                <IconLogOut size={14} /> <span>{t.leaveTable}</span>
              </button>
            </div>
          </div>

          <div class="lobby-invite-qr-col">
            {qrUrl && (
              <div class="qr-box lobby-big-qr">
                <img src={qrUrl} alt="Room QR Code" width={132} height={132} />
              </div>
            )}
            <div class="lobby-qr-actions">
              <button type="button" class="btn btn-sm" onClick={() => copyText(lobby.roomCode, 'Copied code!')}>
                <IconCopy size={13} /> {t.copyCode}
              </button>
              <button type="button" class="btn btn-sm" onClick={() => copyText(shareLink, 'Copied link!')}>
                {t.copyLink}
              </button>
            </div>
          </div>

          {onInviteFriend && (() => {
            const getStatus = (f: SavedFriend) => friendPresence[f.playerId] ?? friendPresence[f.pairSecret];
            // Only show online friends who are NOT already seated in this lobby, sorted alphabetically
            const onlineInviteable = friends
              .filter((f) => !seatedPlayerIds.has(f.playerId) && Boolean(getStatus(f)?.online))
              .sort((a, b) => a.nickname.localeCompare(b.nickname, undefined, { sensitivity: 'base' }));
            const q = friendSearch.trim().toLowerCase();
            const visibleFriends = q
              ? onlineInviteable.filter(
                  (f) =>
                    f.nickname.toLowerCase().includes(q) ||
                    f.playerId.toLowerCase().includes(q)
                )
              : onlineInviteable;
            return (
              <div class="lobby-invite-friends-col">
                <div class="lobby-friends-bar">
                  <div class="row" style={{ gap: '0.45rem', alignItems: 'center' }}>
                    <div class="lobby-friends-label">
                      <IconUsers size={15} />
                      <span>Friends</span>
                    </div>
                    <button
                      type="button"
                      class={`friends-search-toggle ${showFriendSearch ? 'is-active' : ''}`}
                      aria-label="Search online friends"
                      aria-expanded={showFriendSearch}
                      title="Search online friends"
                      onClick={() => {
                        setShowFriendSearch((v) => {
                          if (v) setFriendSearch('');
                          return !v;
                        });
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </button>
                  </div>
                  {onOpenFriends && (
                    <button type="button" class="btn btn-sm btn-primary" onClick={onOpenFriends}>
                      + Add
                    </button>
                  )}
                </div>

                {showFriendSearch && (
                  <div class="friends-search-bar">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="search"
                      class="friends-search-input"
                      aria-label="Search online friends"
                      placeholder="Search online friends..."
                      autoFocus
                      value={friendSearch}
                      onInput={(e) => setFriendSearch((e.target as HTMLInputElement).value)}
                    />
                    {friendSearch && (
                      <button
                        type="button"
                        class="friends-search-clear"
                        aria-label="Clear search"
                        onClick={() => setFriendSearch('')}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )}

                {onlineInviteable.length === 0 ? (
                  <span class="muted lobby-friends-empty">
                    No online friends available.
                  </span>
                ) : visibleFriends.length === 0 ? (
                  <span class="muted lobby-friends-empty">
                    No friends match &ldquo;{friendSearch.trim()}&rdquo;.
                  </span>
                ) : (
                  <div class="lobby-invite-list">
                    {visibleFriends.map((f) => {
                      const info = getStatus(f);
                      const isBusy = info?.status === 'in_game' || info?.status === 'in_lobby';
                      const isInvited = Boolean(invitedIds[f.playerId]);
                      const dotCls = isBusy ? 'busy' : 'online';
                      const busyLabel = info?.status === 'in_game' ? 'In Game' : info?.status === 'in_lobby' ? 'In Lobby' : null;
                      return (
                        <div key={f.playerId} class="lobby-invite-row online">
                          <div class="row" style={{ gap: '0.55rem', minWidth: 0 }}>
                            <div class="friend-avatar-wrap">
                              <PortraitAvatar avatarKey={f.avatar} seedIndex={1} size={34} />
                              <span class={`online-dot ${dotCls} friend-status-pin`} />
                            </div>
                            <div class="col" style={{ gap: '0.05rem', minWidth: 0 }}>
                              <strong class="friend-name" style={{ fontSize: '0.88rem' }}>{f.nickname}</strong>
                              {busyLabel && <span class="friend-sub">{busyLabel}</span>}
                            </div>
                          </div>
                          <button
                            type="button"
                            class={`btn btn-sm ${!isInvited ? 'btn-primary' : ''}`}
                            disabled={isInvited}
                            onClick={() => {
                              onInviteFriend(f);
                              setInvitedIds((prev) => ({ ...prev, [f.playerId]: true }));
                              setTimeout(() => {
                                setInvitedIds((prev) => ({ ...prev, [f.playerId]: false }));
                              }, 4000);
                            }}
                          >
                            {isInvited ? 'Invited ✓' : 'Invite'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </section>
      )}

      {isHost && offlineQrTransport && (
        <div class="panel col">
          <strong>{t.offlineHostQr}</strong>
          <div class="muted">{t.offlineTip}</div>
          <button type="button" class="btn btn-primary btn-sm" onClick={handleCreateOfflineOffer}>
            Generate Offer for Guest (QR / Code)
          </button>
          {offerCode && (
            <div class="col">
              {offerQrUrl && (
                <div class="qr-box">
                  <img src={offerQrUrl} alt="Offline Offer QR" width={170} height={170} />
                </div>
              )}
              <div class="row">
                <input class="input" value={offerCode} readOnly style={{ flex: 1 }} />
                <button type="button" class="btn btn-sm" onClick={() => copyText(offerCode, 'Offer copied')}>
                  Copy
                </button>
              </div>
              <textarea
                class="input"
                rows={3}
                placeholder="Paste guest's T29-... Answer code here"
                value={answerInput}
                onInput={(e) => setAnswerInput((e.target as HTMLTextAreaElement).value)}
              />
              <div class="row">
                <button type="button" class="btn btn-primary btn-sm" onClick={handleAcceptOfflineAnswer} style={{ flex: 1 }}>
                  Connect Guest
                </button>
                <button type="button" class="btn btn-sm" onClick={() => setScanningAnswerQr(true)}>
                  Scan Answer QR
                </button>
              </div>
            </div>
          )}
          {pairStatus && <div class="notice-bar">{pairStatus}</div>}
          {scanningAnswerQr && (
            <QrScannerModal
              title="Scan Guest Answer QR"
              onScan={(decoded) => {
                setScanningAnswerQr(false);
                setAnswerInput(decoded);
              }}
              onClose={() => setScanningAnswerQr(false)}
            />
          )}
        </div>
      )}

      {/* Centered Chunky Emerald Green Start Match CTA */}
      <div class="lobby-start-row">
        {isHost ? (
          <button type="button" class="btn lobby-start-btn" onClick={onStartMatch}>
            {t.startMatch}
          </button>
        ) : (
          <div class="notice-bar" style={{ textAlign: 'center' }}>
            {t.waitingHost}
          </div>
        )}
      </div>
    </div>
  );
}
