import { useEffect, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import type { GameRules, Seat } from '@twenty9/engine';
import type { LobbySnapshot } from '@twenty9/protocol';
import { OfflineQrTransport, type SavedFriend } from '@twenty9/net';
import { STRINGS, type Lang } from '../i18n.js';
import { PortraitAvatar } from './Avatars.js';
import { IconCopy, IconLock, IconLogOut, IconUnlock, IconUsers } from './Icons.js';
import type { FriendStatusView } from './Modals.js';
import { QrScannerModal } from './QrScannerModal.js';

interface LobbyViewProps {
  lang: Lang;
  lobby: LobbySnapshot;
  isHost: boolean;
  mySeat: Seat;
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

  return (
    <div class="home-shell">
      <div class="home-header" style={{ alignItems: 'center' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          {editingTitle && isHost ? (
            <div class="row" style={{ gap: '0.4rem', flexWrap: 'nowrap' }}>
              <input
                class="input"
                maxLength={14}
                value={tableTitle}
                onInput={(e) => setTableTitle((e.target as HTMLInputElement).value.slice(0, 14))}
                style={{ padding: '0.35rem 0.6rem', fontSize: '0.95rem', fontWeight: 700 }}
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
            <div class="row" style={{ gap: '0.45rem', alignItems: 'center', flexWrap: 'nowrap' }}>
              <h2 class="brand-title" style={{ fontSize: '1.35rem', whiteSpace: 'nowrap' }}>
                {tableTitle}
              </h2>
              {isHost && (
                <button
                  type="button"
                  class="btn btn-sm btn-ghost"
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                  onClick={() => setEditingTitle(true)}
                  title="Edit table name"
                >
                  Edit
                </button>
              )}
            </div>
          )}
        </div>
        <button type="button" class="btn btn-sm btn-ghost" onClick={onLeave}>
          <IconLogOut size={14} /> {t.leaveTable}
        </button>
      </div>

      {lobby.roomCode !== 'BOT-TABLE' && lobby.roomCode !== 'OFFLINE-LAN' && (
        <div class="panel col" style={{ alignItems: 'center', gap: '0.75rem' }}>
          <div class="room-code-display">
            <span class="field-label">ROOM CODE</span>
            <strong class="room-code-text tabular">{lobby.roomCode}</strong>
          </div>

          {qrUrl && (
            <div class="qr-box">
              <img src={qrUrl} alt="Room QR Code" width={138} height={138} />
            </div>
          )}

          <div class={`lobby-action-grid ${isHost ? 'cols-3' : 'cols-2'}`}>
            <button type="button" class="btn btn-sm" onClick={() => copyText(lobby.roomCode, 'Copied code')}>
              <IconCopy size={13} /> {t.copyCode}
            </button>
            <button type="button" class="btn btn-sm" onClick={() => copyText(shareLink, 'Copied link')}>
              {t.copyLink}
            </button>
            {isHost && (
              <button type="button" class="btn btn-sm" onClick={onToggleLock}>
                {lobby.locked ? <IconUnlock size={13} /> : <IconLock size={13} />}
                {lobby.locked ? t.unlockRoom : t.lockRoom}
              </button>
            )}
          </div>
          {copiedMsg && <span class="hud-pill accent">{copiedMsg}</span>}
        </div>
      )}

      {/* Dedicated Invite Friends Card right inside the Online Room Lobby */}
      {lobby.roomCode !== 'BOT-TABLE' && lobby.roomCode !== 'OFFLINE-LAN' && onInviteFriend && (() => {
        const getStatus = (f: SavedFriend) => friendPresence[f.playerId] ?? friendPresence[f.pairSecret];
        const sortedFriends = [...friends].sort((a, b) => {
          const ao = getStatus(a)?.online ? 1 : 0;
          const bo = getStatus(b)?.online ? 1 : 0;
          return bo - ao;
        });
        const onlineCount = sortedFriends.filter((f) => getStatus(f)?.online).length;
        return (
          <div class="panel col" style={{ gap: '0.6rem' }}>
            <div class="row-between">
              <div class="row" style={{ gap: '0.45rem' }}>
                <IconUsers size={15} />
                <strong>Invite Friends</strong>
                <span class="hud-pill accent">{onlineCount} Online</span>
              </div>
              {onOpenFriends && (
                <button type="button" class="btn btn-sm btn-ghost" onClick={onOpenFriends}>
                  + Find Friends
                </button>
              )}
            </div>

            {sortedFriends.length === 0 ? (
              <div class="lobby-invite-empty">
                <span class="muted">Add friends by QR or code to see who's online and invite them in one tap.</span>
              </div>
            ) : (
              <div class="lobby-invite-list">
                {sortedFriends.map((f) => {
                  const info = getStatus(f);
                  const isOnline = Boolean(info?.online);
                  const isInvited = Boolean(invitedIds[f.playerId]);
                  const dotCls = !isOnline ? 'offline' : info?.status === 'in_game' || info?.status === 'in_lobby' ? 'busy' : 'online';
                  const subText = !isOnline ? 'Offline' : info?.status === 'in_game' ? 'In Game' : info?.status === 'in_lobby' ? 'In Lobby' : 'Online';
                  return (
                    <div key={f.playerId} class={`lobby-invite-row ${isOnline ? 'online' : ''}`}>
                      <div class="row" style={{ gap: '0.55rem', minWidth: 0 }}>
                        <div class="friend-avatar-wrap">
                          <PortraitAvatar avatarKey={f.avatar} seedIndex={1} size={34} />
                          <span class={`online-dot ${dotCls} friend-status-pin`} />
                        </div>
                        <div class="col" style={{ gap: '0.05rem', minWidth: 0 }}>
                          <strong class="friend-name" style={{ fontSize: '0.88rem' }}>{f.nickname}</strong>
                          <span class={`friend-sub ${isOnline ? 'online-text' : ''}`}>{subText}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        class={`btn btn-sm ${isOnline && !isInvited ? 'btn-primary' : ''}`}
                        disabled={!isOnline || isInvited}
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

      {/* Seats & Teams */}
      <div class="panel col">
        <div class="row" style={{ justifyContent: 'space-between' }}>
          <strong>{t.teamA}</strong>
          <span class="muted">{t.teamB}</span>
        </div>
        <div class="muted">Empty seats are automatically played by smart bots.</div>
        <div class="seat-grid">
          {lobby.seats.map((s) => {
            const isMine = s.seat === mySeat;
            const teamLabel = s.seat % 2 === 0 ? 'Team A' : 'Team B';
            return (
              <div class="rule-item" key={s.seat} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div class="row" style={{ justifyContent: 'space-between' }}>
                  <span class="row" style={{ gap: '0.45rem' }}>
                    <PortraitAvatar avatarKey={s.avatar} seedIndex={s.seat} size={30} />
                    <strong>{s.nickname}</strong>
                  </span>
                  <span class="muted">{teamLabel}</span>
                </div>
                <div class="row" style={{ justifyContent: 'space-between' }}>
                  <span class="muted">
                    {t.seat} {s.seat + 1} · {s.isHost ? t.host : s.isBot ? t.bot : isMine ? t.you : 'Player'}
                  </span>
                  <div class="row">
                    {s.isBot && !isMine && (
                      <button type="button" class="btn btn-sm" onClick={() => onPickSeat(s.seat)}>
                        {t.pickSeat}
                      </button>
                    )}
                    {isHost && !s.isBot && !s.isHost && (
                      <button type="button" class="btn btn-danger btn-sm" onClick={() => onKickSeat(s.seat)}>
                        {t.kick}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Host Rules (Modernized Segmented Pills & Toggle Switches) */}
      <div class="panel col" style={{ gap: '0.65rem' }}>
        <strong>{t.rulesSummary}</strong>
        <div class="col" style={{ gap: '0.45rem' }}>
          <div class="rule-item">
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

          <div class="rule-item">
            <span>Min Bid</span>
            <div class="seg-pills">
              {([16, 15] as const).map((mb) => (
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

          <div class="rule-item">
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
        </div>

        <div class="rules-grid">
          {(
            [
              ['Last Trick (+1)', 'lastTrickBonus'],
              ['Double / Redouble', 'allowDoubleRedouble'],
              ['0-pt Redeal', 'redealZeroPointInitialHand'],
              ['4-Jacks Redeal', 'redealFourJacks'],
              ['Must Overtrump', 'mustOvertrump'],
              ['7th-Card Trump', 'allowSeventhCardTrump'],
              ['Single Hand', 'allowSingleHand'],
              ['Auto-Double ≥21', 'autoDoubleHighBid'],
              ['Voice Chat', 'voiceAllowed']
            ] as const
          ).map(([label, key]) => {
            const on = Boolean(rules[key]);
            return (
              <div class="rule-item" key={key}>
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
        </div>
      </div>

      {isHost ? (
        <button type="button" class="btn btn-primary" onClick={onStartMatch} style={{ width: '100%', padding: '0.85rem' }}>
          {t.startMatch}
        </button>
      ) : (
        <div class="notice-bar" style={{ textAlign: 'center' }}>
          {t.waitingHost}
        </div>
      )}
    </div>
  );
}
