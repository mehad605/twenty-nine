import { useState } from 'preact/hooks';
import {
  BUILTIN_THEMES,
  CLEAN_CLASSIC_THEME,
  sanitizeThemeManifest,
  type ThemeManifest
} from '@twenty9/themes';
import {
  createFriendCode,
  exportProfileJson,
  importProfileJson,
  parseFriendCode,
  type StoredProfile
} from '@twenty9/net';
import { STRINGS, type Lang } from '../i18n.js';
import { PORTRAIT_IDS, PortraitAvatar } from './Avatars.js';

export function TutorialModal({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = STRINGS[lang];
  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>{t.tutorial}</h3>
        {lang === 'bn' ? (
          <div class="col muted" style={{ color: 'var(--t-text)' }}>
            <p><strong>১. তাস ও পয়েন্ট:</strong> মোট ৩২ তাস (J=৩, ৯=২, A=১, ১০=১, বাকি ০) = ২৮ পয়েন্ট + শেষ হাতের ১ পয়েন্ট = ২৯।</p>
            <p><strong>২. কল ও লুকানো রং:</strong> প্রথমে ৪টি করে তাস দেওয়া হয়। ১৬ থেকে কল শুরু হয়। সর্বোচ্চ কলদাতা গোপনে তুরুপ (রং) বাছেন, এরপর বাকি ৪টি তাস দেওয়া হয়।</p>
            <p><strong>৩. রং খোলা:</strong> কারো হাতে চালানো রঙের তাস না থাকলে তিনি "রং দেখুন" বলতে পারেন। রং দেখলে সেই হাতে তুরুপ খেলা বাধ্যতামূলক (যদি থাকে)।</p>
            <p><strong>৪. পেয়ার (K+Q):</strong> রং খোলার পর তুরুপের K ও Q একসাথে থাকলে পেয়ার ঘোষণা করলে লক্ষ্য ৪ পয়েন্ট কমে বা বাড়ে।</p>
            <p><strong>৫. জয়:</strong> কল পূরণ করলে +১ (ডাবলে +২, রি-ডাবলে +৪), ব্যর্থ হলে −১। আগে +৬ বা প্রতিপক্ষ −৬ হলে ম্যাচ জয়!</p>
          </div>
        ) : (
          <div class="col" style={{ fontSize: '0.88rem' }}>
            <p><strong>1. Deck & Points:</strong> 32 cards. J=3, 9=2, A=1, 10=1 (K, Q, 8, 7 = 0) = 28 card points + 1 for the last trick = 29.</p>
            <p><strong>2. Deal & Bidding:</strong> 4 cards are dealt first. Players bid from 16+. The highest bidder secretly picks the trump suit, then the remaining 4 cards are dealt.</p>
            <p><strong>3. Revealing Trump:</strong> You must follow suit. When void in the led suit, you may ask to reveal trump—if you ask, you must play a trump card if you have one.</p>
            <p><strong>4. Pair (K + Q of Trump):</strong> After trump is revealed and your team has won a trick, declaring Pair reduces bidders' target by 4 (or raises it by 4 if defenders hold it).</p>
            <p><strong>5. Double & Match Score:</strong> Defenders can Double (×2); bidders can Redouble (×4). First team to +6 wins (or −6 loses).</p>
          </div>
        )}
        <button type="button" class="btn btn-primary" onClick={onClose}>
          OK
        </button>
      </div>
    </div>
  );
}

interface ThemesModalProps {
  lang: Lang;
  themes: ThemeManifest[];
  activeThemeId: string;
  fourColor: boolean;
  onSelectTheme: (id: string) => void;
  onToggleFourColor: () => void;
  onImportTheme: (theme: ThemeManifest) => void;
  onClose: () => void;
}

export function ThemesModal({
  lang,
  themes,
  activeThemeId,
  fourColor,
  onSelectTheme,
  onToggleFourColor,
  onImportTheme,
  onClose
}: ThemesModalProps) {
  const t = STRINGS[lang];
  const [importText, setImportText] = useState('');
  const [status, setStatus] = useState('');

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText);
      const res = sanitizeThemeManifest(parsed, CLEAN_CLASSIC_THEME);
      if (!res.ok) {
        setStatus(res.error);
        return;
      }
      onImportTheme(res.theme);
      setStatus(`Imported "${res.theme.name}"!${res.warnings.length ? ' ' + res.warnings.join(' ') : ''}`);
      setImportText('');
    } catch {
      setStatus('Invalid JSON.');
    }
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>{t.themes}</h3>
        <div class="muted">Themes stay local to your device—other players can use completely different themes.</div>

        <label class="rule-item">
          <span>{t.fourColor} (Colorblind-friendly)</span>
          <input type="checkbox" checked={fourColor} onChange={onToggleFourColor} />
        </label>

        <div class="col">
          {themes.map((th) => (
            <button
              key={th.id}
              type="button"
              class={`btn ${th.id === activeThemeId ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'space-between' }}
              onClick={() => onSelectTheme(th.id)}
            >
              <span>{lang === 'bn' ? th.nameBn : th.name}</span>
              <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>{th.license}</span>
            </button>
          ))}
        </div>

        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Import Custom Theme JSON (Data-only)</summary>
          <div class="col" style={{ marginTop: '0.5rem' }}>
            <textarea
              class="input"
              rows={4}
              placeholder='{"id":"my-theme","name":"My Felt","colors":{"tableBg":"#1a1a2e"}}'
              value={importText}
              onInput={(e) => setImportText((e.target as HTMLTextAreaElement).value)}
            />
            <button type="button" class="btn btn-sm" onClick={handleImport}>
              Import Theme
            </button>
            {status && <div class="notice-bar">{status}</div>}
          </div>
        </details>

        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

interface ProfileModalProps {
  lang: Lang;
  profile: StoredProfile;
  onUpdateProfile: (next: StoredProfile) => void;
  onInviteFriend?: (friendPairSecret: string) => void;
  onClose: () => void;
}

export function ProfileModal({
  lang,
  profile,
  onUpdateProfile,
  onInviteFriend,
  onClose
}: ProfileModalProps) {
  const t = STRINGS[lang];
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [importJson, setImportJson] = useState('');
  const [turnUrl, setTurnUrl] = useState(profile.customTurn?.urls ?? '');
  const [turnUser, setTurnUser] = useState(profile.customTurn?.username ?? '');
  const [turnCred, setTurnCred] = useState(profile.customTurn?.credential ?? '');
  const [msg, setMsg] = useState('');

  const myFriendCode = createFriendCode(profile);

  const handleAddFriend = () => {
    const parsed = parseFriendCode(friendCodeInput);
    if (!parsed) {
      setMsg('Invalid friend code.');
      return;
    }
    if (profile.friends.some((f) => f.playerId === parsed.playerId)) {
      setMsg('Friend already saved.');
      return;
    }
    onUpdateProfile({ ...profile, friends: [...profile.friends, parsed] });
    setFriendCodeInput('');
    setMsg(`Added ${parsed.nickname}!`);
  };

  const handleSaveTurn = () => {
    const customTurn = turnUrl.trim()
      ? { urls: turnUrl.trim(), username: turnUser.trim(), credential: turnCred.trim() }
      : null;
    onUpdateProfile({ ...profile, customTurn });
    setMsg(customTurn ? 'Saved custom TURN server.' : 'Cleared custom TURN (STUN-only).');
  };

  const handleImportProfile = () => {
    const res = importProfileJson(importJson);
    if (!res.ok) {
      setMsg(res.error);
      return;
    }
    onUpdateProfile(res.profile);
    setImportJson('');
    setMsg('Identity restored!');
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>{t.friendsProfile}</h3>
        <div class="notice-bar">{t.p2pNotice}</div>

        <div class="col">
          <span class="muted">Profile Picture</span>
          <div class="row">
            {PORTRAIT_IDS.map((pid, idx) => (
              <button
                key={pid}
                type="button"
                class={`btn btn-sm ${profile.identity.avatar === pid ? 'btn-primary' : ''}`}
                style={{ padding: '3px', borderRadius: '50%' }}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    identity: { ...profile.identity, avatar: pid }
                  })
                }
              >
                <PortraitAvatar avatarKey={pid} seedIndex={idx} size={36} />
              </button>
            ))}
          </div>
        </div>

        <div class="col">
          <strong>Friends ({profile.friends.length})</strong>
          <div class="row">
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(myFriendCode);
                setMsg('Copied your friend code!');
              }}
            >
              Copy My Friend Code
            </button>
          </div>
          <div class="row">
            <input
              class="input"
              style={{ flex: 1 }}
              placeholder="Paste friend's code"
              value={friendCodeInput}
              onInput={(e) => setFriendCodeInput((e.target as HTMLInputElement).value)}
            />
            <button type="button" class="btn btn-sm" onClick={handleAddFriend}>
              Add
            </button>
          </div>
          {profile.friends.map((f) => (
            <div class="rule-item" key={f.playerId}>
              <span>
                {f.avatar} {f.nickname}
              </span>
              <div class="row">
                {onInviteFriend && (
                  <button type="button" class="btn btn-primary btn-sm" onClick={() => onInviteFriend(f.pairSecret)}>
                    Invite
                  </button>
                )}
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      friends: profile.friends.filter((x) => x.playerId !== f.playerId)
                    })
                  }
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>

        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Backup / Restore Identity (Export / Import)</summary>
          <div class="col" style={{ marginTop: '0.5rem' }}>
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(exportProfileJson(profile));
                setMsg('Copied identity JSON backup to clipboard.');
              }}
            >
              Copy Identity Backup JSON
            </button>
            <textarea
              class="input"
              rows={3}
              placeholder="Paste identity backup JSON to restore"
              value={importJson}
              onInput={(e) => setImportJson((e.target as HTMLTextAreaElement).value)}
            />
            <button type="button" class="btn btn-sm" onClick={handleImportProfile}>
              Restore Identity
            </button>
          </div>
        </details>

        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Optional Custom TURN Relay (Strict NAT)</summary>
          <div class="col" style={{ marginTop: '0.5rem' }}>
            <span class="muted">
              Default uses free public STUN only (no secrets shipped). If carrier CGNAT blocks P2P, add your own TURN server here.
            </span>
            <input
              class="input"
              placeholder="turns:your-turn-server:443"
              value={turnUrl}
              onInput={(e) => setTurnUrl((e.target as HTMLInputElement).value)}
            />
            <input
              class="input"
              placeholder="Username (optional)"
              value={turnUser}
              onInput={(e) => setTurnUser((e.target as HTMLInputElement).value)}
            />
            <input
              class="input"
              type="password"
              placeholder="Credential (optional)"
              value={turnCred}
              onInput={(e) => setTurnCred((e.target as HTMLInputElement).value)}
            />
            <button type="button" class="btn btn-sm" onClick={handleSaveTurn}>
              Save TURN Settings
            </button>
          </div>
        </details>

        {msg && <div class="notice-bar">{msg}</div>}

        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export { BUILTIN_THEMES };
