import { useEffect, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import type { GameRules, Seat } from '@twenty9/engine';
import type { LobbySnapshot } from '@twenty9/protocol';
import { OfflineQrTransport } from '@twenty9/net';
import { STRINGS, type Lang } from '../i18n.js';
import { PortraitAvatar } from './Avatars.js';
import { IconCopy, IconLock, IconLogOut, IconUnlock } from './Icons.js';

interface LobbyViewProps {
  lang: Lang;
  lobby: LobbySnapshot;
  isHost: boolean;
  mySeat: Seat;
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
      <div class="home-header">
        <div>
          <h2 class="brand-title">{lobby.roomCode}</h2>
          <div class="muted">{t.hostAuthorityNotice}</div>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" onClick={onLeave}>
          <IconLogOut size={14} /> {t.leaveTable}
        </button>
      </div>

      {lobby.roomCode !== 'BOT-TABLE' && lobby.roomCode !== 'OFFLINE-LAN' && (
        <div class="panel col">
          <div class="row" style={{ justifyContent: 'space-between' }}>
            <div class="row">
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
          {qrUrl && (
            <div class="qr-box">
              <img src={qrUrl} alt="Room QR Code" width={132} height={132} />
            </div>
          )}
        </div>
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
              <button type="button" class="btn btn-primary btn-sm" onClick={handleAcceptOfflineAnswer}>
                Connect Guest
              </button>
            </div>
          )}
          {pairStatus && <div class="notice-bar">{pairStatus}</div>}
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

      {/* Host Rules */}
      <div class="panel col">
        <strong>{t.rulesSummary}</strong>
        <div class="rules-grid">
          <label class="rule-item">
            <span>Direction</span>
            <select
              disabled={!isHost}
              value={rules.direction}
              onChange={(e) => onUpdateRules({ direction: (e.target as HTMLSelectElement).value as GameRules['direction'] })}
            >
              <option value="CCW">Counter-CW</option>
              <option value="CW">Clockwise</option>
            </select>
          </label>
          <label class="rule-item">
            <span>Min Bid</span>
            <select
              disabled={!isHost}
              value={rules.minBid}
              onChange={(e) => onUpdateRules({ minBid: Number((e.target as HTMLSelectElement).value) as 15 | 16 })}
            >
              <option value={16}>16</option>
              <option value={15}>15</option>
            </select>
          </label>
          <label class="rule-item">
            <span>Last Trick (+1)</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.lastTrickBonus}
              onChange={(e) => onUpdateRules({ lastTrickBonus: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>Double/Redouble</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.allowDoubleRedouble}
              onChange={(e) => onUpdateRules({ allowDoubleRedouble: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>0-pt Redeal</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.redealZeroPointInitialHand}
              onChange={(e) => onUpdateRules({ redealZeroPointInitialHand: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>4-Jacks Redeal</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.redealFourJacks}
              onChange={(e) => onUpdateRules({ redealFourJacks: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>Must Overtrump</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.mustOvertrump}
              onChange={(e) => onUpdateRules({ mustOvertrump: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>7th-Card Trump</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.allowSeventhCardTrump}
              onChange={(e) => onUpdateRules({ allowSeventhCardTrump: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>Single Hand</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.allowSingleHand}
              onChange={(e) => onUpdateRules({ allowSingleHand: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>Auto-Double ≥21</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.autoDoubleHighBid}
              onChange={(e) => onUpdateRules({ autoDoubleHighBid: (e.target as HTMLInputElement).checked })}
            />
          </label>
          <label class="rule-item">
            <span>Turn Timer</span>
            <select
              disabled={!isHost}
              value={rules.turnTimerSeconds}
              onChange={(e) => onUpdateRules({ turnTimerSeconds: Number((e.target as HTMLSelectElement).value) as GameRules['turnTimerSeconds'] })}
            >
              <option value={0}>Off</option>
              <option value={20}>20s</option>
              <option value={30}>30s</option>
              <option value={45}>45s</option>
            </select>
          </label>
          <label class="rule-item">
            <span>Voice Chat</span>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={rules.voiceAllowed}
              onChange={(e) => onUpdateRules({ voiceAllowed: (e.target as HTMLInputElement).checked })}
            />
          </label>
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
