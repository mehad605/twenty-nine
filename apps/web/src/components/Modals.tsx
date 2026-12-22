import { useEffect, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import {
  BUILTIN_THEMES,
  CLEAN_CLASSIC_THEME,
  decodeThemeShareCode,
  encodeThemeShareCode,
  type ThemeAssets,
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
import { processAvatarFile } from '../avatarUpload.js';
import { QrScannerModal } from './QrScannerModal.js';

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

  // Custom Skin Studio state
  const [skinName, setSkinName] = useState('');
  const [skinAuthor, setSkinAuthor] = useState('');
  const [accentColor, setAccentColor] = useState('#27d397');
  const [tableColor, setTableColor] = useState('#0b0a14');
  const [assets, setAssets] = useState<ThemeAssets>({});

  const activeTheme = themes.find((th) => th.id === activeThemeId) ?? CLEAN_CLASSIC_THEME;

  const handleImport = () => {
    const res = decodeThemeShareCode(importText, CLEAN_CLASSIC_THEME);
    if (!res.ok) {
      setStatus(res.error);
      return;
    }
    onImportTheme(res.theme);
    setStatus(`Imported "${res.theme.name}"!${res.warnings.length ? ' ' + res.warnings.join(' ') : ''}`);
    setImportText('');
  };

  const handleImportFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = decodeThemeShareCode(text, CLEAN_CLASSIC_THEME);
      if (!res.ok) {
        setStatus(res.error);
        return;
      }
      onImportTheme(res.theme);
      setStatus(`Imported "${res.theme.name}" from file!`);
    } catch {
      setStatus('Could not read skin file.');
    }
  };

  const handleUploadAsset = async (
    target: 'tableBgImage' | 'cardBackImage' | 'K' | 'Q' | 'J' | 'A',
    e: Event
  ) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const res = await processAvatarFile(file);
    if (!res.ok) {
      setStatus(res.error);
      return;
    }
    if (target === 'tableBgImage' || target === 'cardBackImage') {
      setAssets((prev) => ({ ...prev, [target]: res.dataUrl }));
    } else {
      setAssets((prev) => ({
        ...prev,
        courtArt: { ...(prev.courtArt ?? {}), [target]: res.dataUrl }
      }));
    }
    setStatus(`Loaded ${target} artwork!`);
  };

  const handleCreateCustomSkin = () => {
    const name = skinName.trim() || 'My Custom Skin';
    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28) || 'custom-skin';
    const id = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const newTheme: ThemeManifest = {
      ...CLEAN_CLASSIC_THEME,
      id,
      name,
      nameBn: name,
      author: skinAuthor.trim() || 'Community Creator',
      license: 'Custom',
      description: 'User-created shareable custom skin.',
      colors: {
        ...CLEAN_CLASSIC_THEME.colors,
        tableBg: tableColor,
        tableRadial: tableColor,
        accent: accentColor,
        tableBorder: `${accentColor}66`,
        cardBorder: `${accentColor}88`
      },
      ...(Object.keys(assets).length > 0 ? { assets } : {})
    };
    onImportTheme(newTheme);
    setStatus(`Created & applied "${name}"! Use Share below to send it to friends.`);
    setSkinName('');
    setAssets({});
  };

  const handleShareActiveCode = () => {
    const code = encodeThemeShareCode(activeTheme);
    void navigator.clipboard?.writeText(code).then(
      () => setStatus(`Copied shareable skin code for "${activeTheme.name}"!`),
      () => setStatus('Copy failed—try Download .json instead.')
    );
  };

  const handleDownloadActiveJson = () => {
    const blob = new Blob([JSON.stringify(activeTheme, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTheme.id}.twenty9-skin.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${activeTheme.id}.twenty9-skin.json`);
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>{t.themes} &amp; Skins</h3>
        <div class="muted">
          Customize your cards, character art (e.g. anime / Demon Slayer), and table. Share skins with friends!
        </div>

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
              <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>{th.author}</span>
            </button>
          ))}
        </div>

        <div class="row">
          <button type="button" class="btn btn-sm" onClick={handleShareActiveCode} style={{ flex: 1 }}>
            Copy Share Code
          </button>
          <button type="button" class="btn btn-sm" onClick={handleDownloadActiveJson} style={{ flex: 1 }}>
            Export .JSON
          </button>
        </div>

        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Create Custom Skin (Anime / Characters / Art)</summary>
          <div class="col" style={{ marginTop: '0.5rem' }}>
            <input
              class="input"
              placeholder="Skin name (e.g. Demon Slayer Corps)"
              value={skinName}
              onInput={(e) => setSkinName((e.target as HTMLInputElement).value)}
            />
            <input
              class="input"
              placeholder="Creator name (optional)"
              value={skinAuthor}
              onInput={(e) => setSkinAuthor((e.target as HTMLInputElement).value)}
            />
            <div class="row">
              <label class="rule-item" style={{ flex: 1 }}>
                <span>Accent</span>
                <input
                  type="color"
                  value={accentColor}
                  onInput={(e) => setAccentColor((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="rule-item" style={{ flex: 1 }}>
                <span>Table</span>
                <input
                  type="color"
                  value={tableColor}
                  onInput={(e) => setTableColor((e.target as HTMLInputElement).value)}
                />
              </label>
            </div>
            <div class="row">
              <label class="btn btn-sm" style={{ flex: 1 }}>
                {assets.cardBackImage ? '✓ Card Back' : '+ Card Back Art'}
                <input type="file" accept="image/*" hidden onChange={(e) => void handleUploadAsset('cardBackImage', e)} />
              </label>
              <label class="btn btn-sm" style={{ flex: 1 }}>
                {assets.tableBgImage ? '✓ Table BG' : '+ Table BG Art'}
                <input type="file" accept="image/*" hidden onChange={(e) => void handleUploadAsset('tableBgImage', e)} />
              </label>
            </div>
            <div class="muted" style={{ fontSize: '0.76rem' }}>Optional Character Art for Court Cards:</div>
            <div class="row">
              {(['K', 'Q', 'J', 'A'] as const).map((rank) => (
                <label key={rank} class="btn btn-sm" style={{ flex: 1 }}>
                  {assets.courtArt?.[rank] ? `✓ ${rank}` : `+ ${rank}`}
                  <input type="file" accept="image/*" hidden onChange={(e) => void handleUploadAsset(rank, e)} />
                </label>
              ))}
            </div>
            <button type="button" class="btn btn-primary btn-sm" onClick={handleCreateCustomSkin}>
              Save &amp; Apply Custom Skin
            </button>
          </div>
        </details>

        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Import Shared Skin (Code or .JSON)</summary>
          <div class="col" style={{ marginTop: '0.5rem' }}>
            <textarea
              class="input"
              rows={3}
              placeholder="Paste T29SKIN-... share code or JSON here"
              value={importText}
              onInput={(e) => setImportText((e.target as HTMLTextAreaElement).value)}
            />
            <div class="row">
              <button type="button" class="btn btn-sm btn-primary" onClick={handleImport} style={{ flex: 1 }}>
                Import Code
              </button>
              <label class="btn btn-sm" style={{ flex: 1 }}>
                Choose .JSON File
                <input type="file" accept="application/json,.json" hidden onChange={(e) => void handleImportFile(e)} />
              </label>
            </div>
          </div>
        </details>

        {status && <div class="notice-bar">{status}</div>}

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
  onClose: () => void;
}

export function ProfileModal({
  lang,
  profile,
  onUpdateProfile,
  onClose
}: ProfileModalProps) {
  const t = STRINGS[lang];
  const [showAvatarSheet, setShowAvatarSheet] = useState(false);
  const [showMyQr, setShowMyQr] = useState(true);
  const [myQrUrl, setMyQrUrl] = useState('');
  const [msg, setMsg] = useState('');

  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const cameraPickerRef = useRef<HTMLInputElement | null>(null);
  const myFriendCode = createFriendCode(profile);

  useEffect(() => {
    if (showMyQr) {
      void QRCode.toDataURL(myFriendCode, { width: 164, margin: 1 }).then(setMyQrUrl).catch(() => {});
    }
  }, [showMyQr, myFriendCode]);

  const handleAvatarFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const res = await processAvatarFile(file);
    if (!res.ok) {
      setMsg(res.error);
      return;
    }
    onUpdateProfile({
      ...profile,
      identity: { ...profile.identity, avatar: res.dataUrl }
    });
    setShowAvatarSheet(false);
    setMsg(file.type === 'image/gif' ? 'Animated GIF profile picture updated!' : 'Profile picture updated!');
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="modal-title">My Profile</h3>
          <button type="button" class="btn btn-sm btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Centered Profile Avatar (tap to reveal Photo/GIF/Capture/Presets) */}
        <div class="col" style={{ alignItems: 'center', gap: '0.6rem', padding: '0.35rem 0' }}>
          <button
            type="button"
            class="avatar-tap-ring"
            onClick={() => setShowAvatarSheet((v) => !v)}
            title="Tap to change profile picture"
          >
            <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={76} />
            <span class="avatar-edit-badge">Edit</span>
          </button>

          <input
            ref={filePickerRef}
            type="file"
            accept="image/*,image/gif"
            hidden
            onChange={(e) => void handleAvatarFile(e)}
          />
          <input
            ref={cameraPickerRef}
            type="file"
            accept="image/*"
            capture="user"
            hidden
            onChange={(e) => void handleAvatarFile(e)}
          />

          {showAvatarSheet && (
            <div class="avatar-popover-sheet col">
              <div class="row" style={{ justifyContent: 'center' }}>
                <button type="button" class="btn btn-sm btn-primary" onClick={() => filePickerRef.current?.click()}>
                  Photo / GIF
                </button>
                <button type="button" class="btn btn-sm" onClick={() => cameraPickerRef.current?.click()}>
                  Capture
                </button>
              </div>
              <div class="row" style={{ justifyContent: 'center' }}>
                {PORTRAIT_IDS.map((pid, idx) => (
                  <button
                    key={pid}
                    type="button"
                    class={`btn btn-sm ${profile.identity.avatar === pid ? 'btn-primary' : ''}`}
                    style={{ padding: '2px', borderRadius: '50%' }}
                    onClick={() => {
                      onUpdateProfile({
                        ...profile,
                        identity: { ...profile.identity, avatar: pid }
                      });
                      setShowAvatarSheet(false);
                    }}
                  >
                    <PortraitAvatar avatarKey={pid} seedIndex={idx} size={32} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div class="col" style={{ width: '100%', gap: '0.3rem' }}>
            <span class="field-label">{t.nickname}</span>
            <input
              class="input"
              maxLength={24}
              placeholder={t.nicknamePlaceholder}
              value={profile.identity.nickname}
              onInput={(e) =>
                onUpdateProfile({
                  ...profile,
                  identity: { ...profile.identity, nickname: (e.target as HTMLInputElement).value }
                })
              }
            />
          </div>
        </div>

        {/* Clean Stacked Friend QR -> Same-width Code -> Copy & Share Link */}
        <div class="offline-card col" style={{ alignItems: 'center', gap: '0.6rem' }}>
          <span class="field-label">My Friend QR &amp; Code</span>
          {myQrUrl && (
            <div class="qr-box" style={{ padding: '0.55rem' }}>
              <img src={myQrUrl} alt="My Friend QR" width={160} height={160} />
            </div>
          )}
          <div class="friend-code-pill tabular">{myFriendCode}</div>
          <div class="lobby-action-grid cols-2" style={{ width: '100%' }}>
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(myFriendCode);
                setMsg('Copied your friend code!');
              }}
            >
              Copy Code
            </button>
            <button
              type="button"
              class="btn btn-primary btn-sm"
              onClick={() => {
                const shareUrl = `${window.location.origin}${window.location.pathname}#addfriend=${encodeURIComponent(myFriendCode)}`;
                if (navigator.share) {
                  void navigator.share({ title: 'Add me on Twenty-Nine', url: shareUrl }).catch(() => {});
                } else {
                  void navigator.clipboard?.writeText(shareUrl);
                  setMsg('Copied friend invite link!');
                }
              }}
            >
              Share Link
            </button>
          </div>
        </div>

        {msg && <div class="notice-bar">{msg}</div>}
      </div>
    </div>
  );
}

interface SettingsModalProps {
  lang: Lang;
  profile: StoredProfile;
  onToggleLang: () => void;
  onUpdateProfile: (next: StoredProfile) => void;
  onClose: () => void;
}

export function SettingsModal({
  lang,
  profile,
  onToggleLang,
  onUpdateProfile,
  onClose
}: SettingsModalProps) {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [turnUrl, setTurnUrl] = useState(profile.customTurn?.urls ?? '');
  const [turnUser, setTurnUser] = useState(profile.customTurn?.username ?? '');
  const [turnCred, setTurnCred] = useState(profile.customTurn?.credential ?? '');
  const [msg, setMsg] = useState('');
  const restoreFileRef = useRef<HTMLInputElement | null>(null);

  const handleSaveTurn = () => {
    const customTurn = turnUrl.trim()
      ? { urls: turnUrl.trim(), username: turnUser.trim(), credential: turnCred.trim() }
      : null;
    onUpdateProfile({ ...profile, customTurn });
    setMsg(customTurn ? 'Saved Network Relay.' : 'Reset to default STUN.');
  };

  const handleDownloadBackup = () => {
    const json = exportProfileJson(profile);
    const dateTag = new Date().toISOString().slice(0, 10);
    const filename = `twenty9-backup-${dateTag}.json`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg(`Backup file saved (${filename}).`);
  };

  const handleRestoreFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importProfileJson(text);
      if (!res.ok) {
        setMsg(res.error);
        return;
      }
      onUpdateProfile(res.profile);
      setMsg('Profile & friends restored from backup file!');
    } catch {
      setMsg('Could not read that backup file.');
    }
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="modal-title">Settings</h3>
          <button type="button" class="btn btn-sm btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        <div class="rule-item" style={{ position: 'relative' }}>
          <span>Language</span>
          <div class="custom-dropdown">
            <button
              type="button"
              class="btn btn-sm dropdown-trigger"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-expanded={langMenuOpen}
            >
              <span>{lang === 'en' ? 'English' : 'বাংলা'}</span>
              <span class={`dropdown-chevron ${langMenuOpen ? 'open' : ''}`}>▾</span>
            </button>
            {langMenuOpen && (
              <div class="dropdown-menu">
                <button
                  type="button"
                  class={`dropdown-item ${lang === 'en' ? 'active' : ''}`}
                  onClick={() => {
                    if (lang !== 'en') onToggleLang();
                    setLangMenuOpen(false);
                  }}
                >
                  <span>English</span>
                  {lang === 'en' && <span class="dropdown-check">✓</span>}
                </button>
                <button
                  type="button"
                  class={`dropdown-item ${lang === 'bn' ? 'active' : ''}`}
                  onClick={() => {
                    if (lang !== 'bn') onToggleLang();
                    setLangMenuOpen(false);
                  }}
                >
                  <span>বাংলা</span>
                  {lang === 'bn' && <span class="dropdown-check">✓</span>}
                </button>
              </div>
            )}
          </div>
        </div>

        <details class="offline-card">
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Backup &amp; Restore</summary>
          <div class="col" style={{ marginTop: '0.6rem' }}>
            <span class="muted">Save your profile and friends as a backup file, or restore from a saved file.</span>
            <input
              ref={restoreFileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => void handleRestoreFile(e)}
            />
            <div class="lobby-action-grid cols-2">
              <button type="button" class="btn btn-sm" onClick={handleDownloadBackup}>
                Backup (.json)
              </button>
              <button type="button" class="btn btn-sm" onClick={() => restoreFileRef.current?.click()}>
                Restore (.json)
              </button>
            </div>
          </div>
        </details>

        <details class="offline-card">
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Network Relay (TURN)</summary>
          <div class="col" style={{ marginTop: '0.6rem' }}>
            <span class="muted">Optional custom relay for strict mobile networks.</span>
            <input
              class="input"
              placeholder="turns:your-relay:443"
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
              placeholder="Password (optional)"
              value={turnCred}
              onInput={(e) => setTurnCred((e.target as HTMLInputElement).value)}
            />
            <button type="button" class="btn btn-primary btn-sm" onClick={handleSaveTurn}>
              Save Relay
            </button>
          </div>
        </details>

        {msg && <div class="notice-bar">{msg}</div>}
      </div>
    </div>
  );
}

interface FriendsModalProps {
  profile: StoredProfile;
  onlineFriends?: Record<string, boolean>;
  onUpdateProfile: (next: StoredProfile) => void;
  onInviteFriend: (friendPairSecret: string) => void;
  onClose: () => void;
}

export function FriendsModal({
  profile,
  onlineFriends = {},
  onUpdateProfile,
  onInviteFriend,
  onClose
}: FriendsModalProps) {
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [msg, setMsg] = useState('');
  const [scanningFriendQr, setScanningFriendQr] = useState(false);

  const onlineList = profile.friends.filter((f) => Boolean(onlineFriends[f.pairSecret]));
  const offlineList = profile.friends.filter((f) => !onlineFriends[f.pairSecret]);

  const addFriendFromCode = (code: string) => {
    const parsed = parseFriendCode(code);
    if (!parsed) {
      setMsg('Invalid friend code.');
      return;
    }
    if (profile.friends.some((f) => f.playerId === parsed.playerId)) {
      setMsg('Friend already in your list.');
      return;
    }
    onUpdateProfile({ ...profile, friends: [...profile.friends, parsed] });
    setFriendCodeInput('');
    setMsg(`Added ${parsed.nickname} to your friends!`);
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <div class="row" style={{ gap: '0.5rem' }}>
            <h3 class="modal-title">Friends</h3>
            <span class="hud-pill accent">{onlineList.length} Online</span>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Clean Add Friend Box: Code Input + 1 Scan QR Button */}
        <div class="social-add-box col" style={{ gap: '0.55rem' }}>
          <span class="field-label">Add a Friend (get their code from their Profile)</span>
          <div class="row">
            <input
              class="input"
              style={{ flex: 1 }}
              placeholder="Enter friend's code"
              value={friendCodeInput}
              onInput={(e) => setFriendCodeInput((e.target as HTMLInputElement).value)}
            />
            <button type="button" class="btn btn-primary btn-sm" onClick={() => addFriendFromCode(friendCodeInput)}>
              Add
            </button>
          </div>
          <button type="button" class="btn btn-sm" style={{ width: '100%' }} onClick={() => setScanningFriendQr(true)}>
            Scan Friend QR
          </button>
        </div>

        {profile.friends.length === 0 ? (
          <div class="social-empty">
            <strong>No friends added yet</strong>
            <span class="muted">Scan a friend's QR or paste their code to see when they're online and invite them to play!</span>
          </div>
        ) : (
          <div class="col" style={{ gap: '0.65rem' }}>
            {onlineList.length > 0 && (
              <div class="col" style={{ gap: '0.4rem' }}>
                <span class="social-section-label">ONLINE NOW — {onlineList.length}</span>
                {onlineList.map((f) => (
                  <div class="friend-card online" key={f.playerId}>
                    <div class="row" style={{ gap: '0.6rem', minWidth: 0 }}>
                      <div class="friend-avatar-wrap">
                        <PortraitAvatar avatarKey={f.avatar} seedIndex={1} size={40} />
                        <span class="online-dot online friend-status-pin" />
                      </div>
                      <div class="col" style={{ gap: '0.1rem', minWidth: 0 }}>
                        <strong class="friend-name">{f.nickname}</strong>
                        <span class="friend-sub online-text">Online · Ready to play</span>
                      </div>
                    </div>
                    <div class="row" style={{ gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        class="btn btn-primary btn-sm"
                        onClick={() => {
                          onInviteFriend(f.pairSecret);
                          setMsg(`Invited ${f.nickname}!`);
                        }}
                      >
                        Invite
                      </button>
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        title="Remove friend"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            friends: profile.friends.filter((x) => x.playerId !== f.playerId)
                          })
                        }
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {offlineList.length > 0 && (
              <div class="col" style={{ gap: '0.4rem' }}>
                <span class="social-section-label">OFFLINE — {offlineList.length}</span>
                {offlineList.map((f) => (
                  <div class="friend-card" key={f.playerId}>
                    <div class="row" style={{ gap: '0.6rem', minWidth: 0 }}>
                      <div class="friend-avatar-wrap">
                        <PortraitAvatar avatarKey={f.avatar} seedIndex={2} size={38} />
                        <span class="online-dot offline friend-status-pin" />
                      </div>
                      <div class="col" style={{ gap: '0.1rem', minWidth: 0 }}>
                        <strong class="friend-name">{f.nickname}</strong>
                        <span class="friend-sub">Offline</span>
                      </div>
                    </div>
                    <div class="row" style={{ gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        class="btn btn-sm"
                        onClick={() => {
                          onInviteFriend(f.pairSecret);
                          setMsg(`Sent invite to ${f.nickname}.`);
                        }}
                      >
                        Invite
                      </button>
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        title="Remove friend"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            friends: profile.friends.filter((x) => x.playerId !== f.playerId)
                          })
                        }
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {msg && <div class="notice-bar">{msg}</div>}

        {scanningFriendQr && (
          <QrScannerModal
            title="Scan Friend QR"
            onScan={(decoded) => {
              setScanningFriendQr(false);
              addFriendFromCode(decoded);
            }}
            onClose={() => setScanningFriendQr(false)}
          />
        )}
      </div>
    </div>
  );
}

export { BUILTIN_THEMES };
