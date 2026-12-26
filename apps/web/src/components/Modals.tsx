import { useEffect, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import {
  BUILTIN_THEMES,
  CARD_STYLE_OPTIONS,
  DEFAULT_THEME,
  decodeThemeShareCode,
  encodeThemeShareCode,
  type CardStyleId,
  type ThemeAssets,
  type ThemeManifest,
  type ThemeStyleVariant
} from '@twenty9/themes';
import {
  createFriendCode,
  exportProfileJson,
  importProfileJson,
  type CloudFriendRequest,
  type CloudUser,
  type PresenceStatus,
  type SavedFriend,
  type StoredProfile
} from '@twenty9/net';
import { STRINGS, type Lang } from '../i18n.js';
import { PORTRAIT_IDS, PortraitAvatar } from './Avatars.js';
import { CardView } from './CardView.js';
import { IconClose, IconCopy } from './Icons.js';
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
  activeCardStyle: CardStyleId;
  fourColor: boolean;
  onSelectTheme: (id: string) => void;
  onSelectCardStyle: (style: CardStyleId) => void;
  onToggleFourColor: () => void;
  onImportTheme: (theme: ThemeManifest) => void;
  onClose: () => void;
}

export function ThemesModal({
  lang,
  themes,
  activeThemeId,
  activeCardStyle,
  fourColor,
  onSelectTheme,
  onSelectCardStyle,
  onToggleFourColor,
  onImportTheme,
  onClose
}: ThemesModalProps) {
  const t = STRINGS[lang];
  const [importText, setImportText] = useState('');
  const [status, setStatus] = useState('');

  // Full Custom Theme Studio state
  const [skinName, setSkinName] = useState('');
  const [skinAuthor, setSkinAuthor] = useState('');
  const [baseStyle, setBaseStyle] = useState<ThemeStyleVariant>('arcade-pop');
  const [studioCardStyle, setStudioCardStyle] = useState<CardStyleId>('arcade-pop');
  const [accentColor, setAccentColor] = useState('#FF6B2C');
  const [tableColor, setTableColor] = useState('#1E5EFF');
  const [cardFaceColor, setCardFaceColor] = useState('#FFFFFF');
  const [assets, setAssets] = useState<ThemeAssets>({});

  const activeTheme = themes.find((th) => th.id === activeThemeId) ?? DEFAULT_THEME;

  const handleImport = () => {
    const res = decodeThemeShareCode(importText, DEFAULT_THEME);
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
      const res = decodeThemeShareCode(text, DEFAULT_THEME);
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
    const name = skinName.trim() || 'My Custom Look';
    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28) || 'custom-look';
    const id = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const baseTemplate = BUILTIN_THEMES.find((x) => x.styleVariant === baseStyle) ?? DEFAULT_THEME;
    const newTheme: ThemeManifest = {
      ...baseTemplate,
      id,
      name,
      nameBn: name,
      author: skinAuthor.trim() || 'Custom Creator',
      license: 'Custom',
      description: 'User-created shareable custom look.',
      styleVariant: baseStyle,
      cardStyle: studioCardStyle,
      colors: {
        ...baseTemplate.colors,
        tableBg: tableColor,
        tableRadial: tableColor,
        accent: accentColor,
        cardFace: cardFaceColor,
        tableBorder: `${accentColor}66`,
        cardBorder: `${accentColor}99`
      },
      ...(Object.keys(assets).length > 0 ? { assets } : {})
    };
    onImportTheme(newTheme);
    setStatus(`Created & applied "${name}"! Share it via code or .json below.`);
    setSkinName('');
    setAssets({});
  };

  const handleShareActiveCode = () => {
    const code = encodeThemeShareCode({ ...activeTheme, cardStyle: activeCardStyle });
    void navigator.clipboard?.writeText(code).then(
      () => setStatus(`Copied shareable look code for "${activeTheme.name}"!`),
      () => setStatus('Copy failed—try Export .JSON instead.')
    );
  };

  const handleDownloadActiveJson = () => {
    const blob = new Blob([JSON.stringify({ ...activeTheme, cardStyle: activeCardStyle }, null, 2)], {
      type: 'application/json'
    });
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
      <div class="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="modal-title">{t.themes} &amp; Card Styles</h3>
          <button type="button" class="btn btn-sm btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        <div class="muted" style={{ fontSize: '0.82rem' }}>
          Each theme brings its own curated table &amp; card style. Your look stays local to your screen.
        </div>

        {/* 1. Theme Picker */}
        <div class="col" style={{ gap: '0.45rem' }}>
          <div class="row-between">
            <span class="field-label">Theme &amp; Card Style</span>
            <label class="row" style={{ gap: '0.35rem', fontSize: '0.78rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={fourColor} onChange={onToggleFourColor} />
              <span>{t.fourColor}</span>
            </label>
          </div>
          <div class="card-style-preview-bar">
            <CardView
              card={{ id: 'JS', suit: 'S', rank: 'J' }}
              theme={activeTheme}
              cardStyle={activeCardStyle}
              fourColor={fourColor}
              compact
            />
            <CardView
              card={{ id: '9H', suit: 'H', rank: '9' }}
              theme={activeTheme}
              cardStyle={activeCardStyle}
              fourColor={fourColor}
              compact
            />
            <CardView
              card={{ id: 'AD', suit: 'D', rank: 'A' }}
              theme={activeTheme}
              cardStyle={activeCardStyle}
              fourColor={fourColor}
              compact
            />
          </div>
          <div class="theme-picker-grid">
            {themes.map((th) => {
              const isSelected = th.id === activeThemeId;
              return (
                <button
                  key={th.id}
                  type="button"
                  class={`theme-pick-card ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onSelectTheme(th.id)}
                >
                  <div class="theme-swatches" aria-hidden="true">
                    <span style={{ background: th.colors.tableRadial }} />
                    <span style={{ background: th.colors.accent }} />
                    <span style={{ background: th.colors.cardFace }} />
                  </div>
                  <div class="theme-pick-meta">
                    <strong>{lang === 'bn' ? th.nameBn : th.name}</strong>
                    <span>{th.id === DEFAULT_THEME.id ? 'Default' : th.author}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div class="row">
          <button type="button" class="btn btn-sm" onClick={handleShareActiveCode} style={{ flex: 1 }}>
            Copy Share Code
          </button>
          <button type="button" class="btn btn-sm" onClick={handleDownloadActiveJson} style={{ flex: 1 }}>
            Export .JSON
          </button>
        </div>

        {/* 3. Full Custom Theme Studio */}
        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Create Custom Look (Studio)</summary>
          <div class="col" style={{ marginTop: '0.6rem', gap: '0.5rem' }}>
            <input
              class="input"
              placeholder="Look name (e.g. Midnight Dhaka)"
              value={skinName}
              onInput={(e) => setSkinName((e.target as HTMLInputElement).value)}
            />
            <input
              class="input"
              placeholder="Creator name (optional)"
              value={skinAuthor}
              onInput={(e) => setSkinAuthor((e.target as HTMLInputElement).value)}
            />
            <div class="row" style={{ gap: '0.5rem' }}>
              <label class="col" style={{ flex: 1, gap: '0.2rem' }}>
                <span class="field-label">Base Style</span>
                <select
                  class="input"
                  value={baseStyle}
                  onChange={(e) => setBaseStyle((e.target as HTMLSelectElement).value as ThemeStyleVariant)}
                >
                  {CARD_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </label>
              <label class="col" style={{ flex: 1, gap: '0.2rem' }}>
                <span class="field-label">Card Style</span>
                <select
                  class="input"
                  value={studioCardStyle}
                  onChange={(e) => setStudioCardStyle((e.target as HTMLSelectElement).value as CardStyleId)}
                >
                  {CARD_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <div class="row" style={{ gap: '0.45rem' }}>
              <label class="rule-item" style={{ flex: 1 }}>
                <span>Table</span>
                <input
                  type="color"
                  value={tableColor}
                  onInput={(e) => setTableColor((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="rule-item" style={{ flex: 1 }}>
                <span>Accent</span>
                <input
                  type="color"
                  value={accentColor}
                  onInput={(e) => setAccentColor((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="rule-item" style={{ flex: 1 }}>
                <span>Card</span>
                <input
                  type="color"
                  value={cardFaceColor}
                  onInput={(e) => setCardFaceColor((e.target as HTMLInputElement).value)}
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
            <div class="muted" style={{ fontSize: '0.76rem' }}>Optional Custom Art for Court Cards:</div>
            <div class="row">
              {(['K', 'Q', 'J', 'A'] as const).map((rank) => (
                <label key={rank} class="btn btn-sm" style={{ flex: 1 }}>
                  {assets.courtArt?.[rank] ? `✓ ${rank}` : `+ ${rank}`}
                  <input type="file" accept="image/*" hidden onChange={(e) => void handleUploadAsset(rank, e)} />
                </label>
              ))}
            </div>
            <button type="button" class="btn btn-primary btn-sm" onClick={handleCreateCustomSkin}>
              Save &amp; Apply Custom Look
            </button>
          </div>
        </details>

        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Import Shared Look (Code or .JSON)</summary>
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
  cloudUser?: CloudUser | null;
  cloudConfigured?: boolean;
  cloudFriendCode?: string | null;
  onSignInGoogle?: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignInEmail?: (email: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignUpEmail?: (email: string, password: string, nickname: string) => Promise<{ ok: true; needsEmailConfirm: boolean } | { ok: false; error: string }>;
  onSignOut?: () => Promise<void>;
  onUpdateProfile: (next: StoredProfile) => void;
  onClose: () => void;
}

export function ProfileModal({
  lang,
  profile,
  cloudUser = null,
  cloudConfigured = false,
  cloudFriendCode = null,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onSignOut,
  onUpdateProfile,
  onClose
}: ProfileModalProps) {
  const t = STRINGS[lang];
  const [myQrUrl, setMyQrUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const cameraPickerRef = useRef<HTMLInputElement | null>(null);
  const myFriendCode = cloudFriendCode || createFriendCode(profile);

  useEffect(() => {
    void QRCode.toDataURL(myFriendCode, { width: 184, margin: 1 }).then(setMyQrUrl).catch(() => {});
  }, [myFriendCode]);

  const handleEmailAuth = async (e: Event) => {
    e.preventDefault();
    if (!emailInput.trim() || passwordInput.length < 6) {
      setMsg('Enter a valid email and a password of at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    setMsg('');
    try {
      if (authTab === 'signin' && onSignInEmail) {
        const res = await onSignInEmail(emailInput, passwordInput);
        setMsg(res.ok ? 'Signed in! Syncing your profile & game state...' : res.error);
      } else if (authTab === 'signup' && onSignUpEmail) {
        const res = await onSignUpEmail(emailInput, passwordInput, profile.identity.nickname || 'Player');
        if (!res.ok) {
          setMsg(res.error);
        } else {
          setMsg(
            res.needsEmailConfirm
              ? 'Account created! Check your inbox to confirm your email, then sign in.'
              : 'Account created & synced across devices!'
          );
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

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
    setMsg(file.type === 'image/gif' ? 'Animated GIF profile picture updated!' : 'Profile picture updated!');
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card modal-card-profile" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="modal-title">My Profile</h3>
          <button type="button" class="btn btn-sm btn-ghost profile-close-btn" onClick={onClose} aria-label="Close">
            <IconClose size={15} />
          </button>
        </div>

        {/* Section 1: Full-Height Avatar + Name & Upload/Capture + Always-Visible Default Symbols */}
        <div class="profile-id-section">
          <div class="profile-modal-head">
            <button
              type="button"
              class="profile-avatar-frame"
              onClick={() => filePickerRef.current?.click()}
              title="Upload photo or GIF"
            >
              <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={84} />
            </button>
            <div class="profile-identity-controls">
              <input
                class="input profile-name-input"
                maxLength={18}
                aria-label="Player Name"
                placeholder={t.nicknamePlaceholder}
                value={profile.identity.nickname}
                onInput={(e) =>
                  onUpdateProfile({
                    ...profile,
                    identity: { ...profile.identity, nickname: (e.target as HTMLInputElement).value }
                  })
                }
              />
              <div class="profile-photo-actions">
                <button
                  type="button"
                  class="btn btn-sm btn-primary profile-media-btn"
                  onClick={() => filePickerRef.current?.click()}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>Upload Photo</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm profile-media-btn"
                  onClick={() => cameraPickerRef.current?.click()}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span>Capture</span>
                </button>
              </div>
            </div>
          </div>

          <input
            ref={filePickerRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/*"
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

          <div class="profile-emblem-tray" role="radiogroup" aria-label="Default avatars">
            {PORTRAIT_IDS.map((pid, idx) => {
              const selected = profile.identity.avatar === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`Symbol ${idx + 1}`}
                  class={`profile-emblem-btn ${selected ? 'active' : ''}`}
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      identity: { ...profile.identity, avatar: pid }
                    })
                  }
                >
                  <PortraitAvatar avatarKey={pid} seedIndex={idx} size={34} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Compact Friend QR & Code Strip */}
        <div class="profile-qr-strip">
          {myQrUrl && (
            <div class="qr-box profile-qr-frame">
              <img src={myQrUrl} alt="My Friend QR" width={92} height={92} />
            </div>
          )}
          <div class="profile-qr-meta">
            <span class="profile-section-label">My Friend QR &amp; Code</span>
            <div class="friend-code-pill tabular profile-qr-code-pill">{myFriendCode}</div>
            <div class="profile-qr-actions">
              <button
                type="button"
                class="btn btn-sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(myFriendCode);
                  setMsg('Copied your friend code!');
                }}
              >
                <IconCopy size={13} />
                <span>Copy Code</span>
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
        </div>

        {/* Section 3: Compact Account & Sync Card */}
        <div class="account-sync-card profile-sync-strip">
          <div class="row-between">
            <span class="profile-section-label">Account &amp; Sync</span>
            {cloudUser ? (
              <span class="sync-badge online">
                <span class="online-dot online" /> Synced
              </span>
            ) : (
              <span class="sync-badge">Guest</span>
            )}
          </div>

          {cloudUser ? (
            <div class="profile-signed-in-row">
              <div class="profile-signed-in-info">
                <strong class="profile-signed-in-email">{cloudUser.email || 'Signed-in Account'}</strong>
                <span class="muted profile-signed-in-sub">Synced across Web &amp; Android</span>
              </div>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() => {
                  void onSignOut?.().then(() => setMsg('Signed out. Switched to local guest mode.'));
                }}
              >
                Sign Out
              </button>
            </div>
          ) : cloudConfigured ? (
            <div class="col" style={{ gap: '0.45rem' }}>
              <div class="profile-auth-primary-row">
                <button
                  type="button"
                  class="btn btn-google btn-sm"
                  disabled={authBusy}
                  onClick={async () => {
                    if (!onSignInGoogle) return;
                    setAuthBusy(true);
                    const res = await onSignInGoogle();
                    if (!res.ok) {
                      setMsg(res.error);
                      setAuthBusy(false);
                    }
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.47 0-.71-.06-1.4-.19-2.06H12z" />
                    <path fill="#34A853" d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.72 8.01 22 12 22z" />
                    <path fill="#FBBC05" d="M6.3 13.75A6.01 6.01 0 0 1 5.98 12c0-.61.11-1.2.32-1.75V7.61H2.89A9.99 9.99 0 0 0 2 12c0 1.61.39 3.13 1.07 4.39l3.23-2.64z" />
                    <path fill="#4285F4" d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.74 2 12 2 8.01 2 4.57 4.28 2.89 7.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  onClick={() => setShowEmailForm((v) => !v)}
                >
                  {showEmailForm ? 'Hide Email' : 'Email'}
                </button>
              </div>

              {showEmailForm && (
                <form class="col" style={{ gap: '0.38rem' }} onSubmit={handleEmailAuth}>
                  <div class="seg-pills" style={{ width: '100%', justifyContent: 'center' }}>
                    <button
                      type="button"
                      class={`seg-pill ${authTab === 'signin' ? 'active' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => setAuthTab('signin')}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      class={`seg-pill ${authTab === 'signup' ? 'active' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => setAuthTab('signup')}
                    >
                      Create
                    </button>
                  </div>
                  <div class="profile-email-grid">
                    <input
                      type="email"
                      class="input"
                      placeholder="Email"
                      value={emailInput}
                      onInput={(e) => setEmailInput((e.target as HTMLInputElement).value)}
                      required
                    />
                    <input
                      type="password"
                      class="input"
                      placeholder="Password (6+)"
                      value={passwordInput}
                      onInput={(e) => setPasswordInput((e.target as HTMLInputElement).value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <button type="submit" class="btn btn-primary btn-sm" disabled={authBusy}>
                    {authBusy ? 'Please wait...' : authTab === 'signin' ? 'Sign In & Sync' : 'Create Account'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <span class="muted" style={{ fontSize: '0.76rem', lineHeight: 1.35 }}>
              Local guest mode. Configure Supabase in <code>.env</code> for cloud sync.
            </span>
          )}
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

export interface FriendStatusView {
  readonly online: boolean;
  readonly status?: PresenceStatus;
  readonly roomCode?: string;
}

interface FriendsModalProps {
  profile: StoredProfile;
  friendPresence?: Record<string, FriendStatusView>;
  inRoom?: boolean;
  onAddFriend: (
    code: string
  ) => Promise<{ ok: true; friend: SavedFriend; status?: 'pending' | 'accepted' } | { ok: false; error: string }>;
  onRemoveFriend: (friend: SavedFriend) => void;
  onInviteFriend: (friend: SavedFriend) => void;
  onClose: () => void;
}

function presenceLabel(info?: FriendStatusView): { text: string; dotClass: string } {
  if (!info || !info.online) return { text: 'Offline', dotClass: 'offline' };
  if (info.status === 'in_game') return { text: 'In Game', dotClass: 'busy' };
  if (info.status === 'in_lobby') return { text: 'In Lobby', dotClass: 'busy' };
  return { text: 'Online · Ready to play', dotClass: 'online' };
}

export function FriendsModal({
  profile,
  friendPresence = {},
  inRoom = false,
  onAddFriend,
  onRemoveFriend,
  onInviteFriend,
  onClose
}: FriendsModalProps) {
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState('');
  const [scanningFriendQr, setScanningFriendQr] = useState(false);

  const getStatus = (f: SavedFriend): FriendStatusView | undefined =>
    friendPresence[f.playerId] ?? friendPresence[f.pairSecret];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFriends = normalizedQuery
    ? profile.friends.filter(
        (f) =>
          f.nickname.toLowerCase().includes(normalizedQuery) ||
          f.playerId.toLowerCase().includes(normalizedQuery)
      )
    : profile.friends;

  const totalOnlineCount = profile.friends.filter((f) => Boolean(getStatus(f)?.online)).length;
  const onlineList = filteredFriends.filter((f) => Boolean(getStatus(f)?.online));
  const offlineList = filteredFriends.filter((f) => !getStatus(f)?.online);

  const handleAdd = async (code: string) => {
    if (!code.trim() || adding) return;
    setAdding(true);
    setMsg('');
    try {
      const res = await onAddFriend(code);
      if (!res.ok) {
        setMsg(res.error);
      } else {
        setFriendCodeInput('');
        setMsg(
          res.status === 'pending'
            ? `Friend request sent to ${res.friend.nickname}!`
            : `You and ${res.friend.nickname} are now friends!`
        );
      }
    } finally {
      setAdding(false);
    }
  };

  const triggerInvite = (f: SavedFriend) => {
    onInviteFriend(f);
    setInvitedIds((prev) => ({ ...prev, [f.playerId]: true }));
    setMsg(inRoom ? `Invited ${f.nickname} to your table!` : `Creating table & inviting ${f.nickname}...`);
    setTimeout(() => {
      setInvitedIds((prev) => ({ ...prev, [f.playerId]: false }));
    }, 4000);
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <div class="row" style={{ gap: '0.5rem' }}>
            <h3 class="modal-title">Friends</h3>
            <span class="hud-pill accent">{totalOnlineCount} Online</span>
            {profile.friends.length > 0 && (
              <span class="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                ({profile.friends.length})
              </span>
            )}
          </div>
          <button type="button" class="btn btn-sm btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Clean Add Friend Box: Code Input + 1 Scan QR Button */}
        <div class="social-add-box col" style={{ gap: '0.55rem' }}>
          <span class="field-label">Find Friend by Code or QR (from their Profile)</span>
          <div class="row">
            <input
              class="input"
              style={{ flex: 1 }}
              placeholder="e.g. ABCD-EFGH"
              value={friendCodeInput}
              onInput={(e) => setFriendCodeInput((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleAdd(friendCodeInput);
              }}
            />
            <button
              type="button"
              class="btn btn-primary btn-sm"
              disabled={adding}
              onClick={() => void handleAdd(friendCodeInput)}
            >
              {adding ? '...' : 'Add'}
            </button>
          </div>
          <button type="button" class="btn btn-sm" style={{ width: '100%' }} onClick={() => setScanningFriendQr(true)}>
            Scan Friend QR
          </button>
        </div>

        {profile.friends.length === 0 ? (
          <div class="social-empty">
            <strong>No friends added yet</strong>
            <span class="muted">Scan a friend's QR or enter their code to see when they're online and invite them to your table.</span>
          </div>
        ) : (
          <div class="col" style={{ gap: '0.55rem' }}>
            {/* Quick Friend Search (scales smoothly to 200+ friends) */}
            <div class="friends-search-bar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                class="friends-search-input"
                aria-label="Search friends"
                placeholder={`Search ${profile.friends.length} friends by name...`}
                value={searchQuery}
                onInput={(e) => setSearchQuery((e.target as HTMLInputElement).value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  class="friends-search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </div>

            {filteredFriends.length === 0 ? (
              <div class="social-empty">
                <strong>No friends match &ldquo;{searchQuery.trim()}&rdquo;</strong>
                <span class="muted">Try another name or clear your search.</span>
              </div>
            ) : (
              <div class="friends-scroll-list">
                {onlineList.length > 0 && (
                  <div class="col" style={{ gap: '0.4rem' }}>
                    <span class="social-section-label">ONLINE NOW — {onlineList.length}</span>
                    {onlineList.map((f) => {
                      const st = presenceLabel(getStatus(f));
                      const isInvited = Boolean(invitedIds[f.playerId]);
                      return (
                        <div class="friend-card online" key={f.playerId}>
                          <div class="row" style={{ gap: '0.6rem', minWidth: 0 }}>
                            <div class="friend-avatar-wrap">
                              <PortraitAvatar avatarKey={f.avatar} seedIndex={1} size={40} />
                              <span class={`online-dot ${st.dotClass} friend-status-pin`} />
                            </div>
                            <div class="col" style={{ gap: '0.12rem', minWidth: 0 }}>
                              <strong class="friend-name">{f.nickname}</strong>
                              <span class={`friend-status-pill is-${st.dotClass}`}>
                                <span class={`online-dot ${st.dotClass}`} />
                                {st.text}
                              </span>
                            </div>
                          </div>
                          <div class="row" style={{ gap: '0.35rem', flexShrink: 0 }}>
                            <button
                              type="button"
                              class={`btn btn-sm ${isInvited ? '' : 'btn-primary'}`}
                              disabled={isInvited}
                              onClick={() => triggerInvite(f)}
                            >
                              {isInvited ? 'Invited ✓' : inRoom ? 'Invite' : 'Play'}
                            </button>
                            <button
                              type="button"
                              class="btn btn-ghost btn-sm"
                              title="Remove friend"
                              onClick={() => onRemoveFriend(f)}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })}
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
                            class="btn btn-ghost btn-sm"
                            title="Remove friend"
                            onClick={() => onRemoveFriend(f)}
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
          </div>
        )}

        {msg && <div class="notice-bar">{msg}</div>}

        {scanningFriendQr && (
          <QrScannerModal
            title="Scan Friend QR"
            onScan={(decoded) => {
              setScanningFriendQr(false);
              void handleAdd(decoded);
            }}
            onClose={() => setScanningFriendQr(false)}
          />
        )}
      </div>
    </div>
  );
}

interface NotificationsModalProps {
  cloudUser: CloudUser | null;
  friendRequests: readonly CloudFriendRequest[];
  incomingInvite?: {
    fromNickname: string;
    fromAvatar?: string;
    roomCode: string;
    roomName?: string;
  } | null;
  onRespondFriendRequest: (fromUserId: string, decision: 'accepted' | 'rejected') => Promise<void>;
  onAcceptInvite?: () => void;
  onDeclineInvite?: () => void;
  onOpenProfile?: () => void;
  onClose: () => void;
}

export function NotificationsModal({
  cloudUser,
  friendRequests,
  incomingInvite = null,
  onRespondFriendRequest,
  onAcceptInvite,
  onDeclineInvite,
  onOpenProfile,
  onClose
}: NotificationsModalProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const totalCount = friendRequests.length + (incomingInvite ? 1 : 0);

  const handleDecision = async (req: CloudFriendRequest, decision: 'accepted' | 'rejected') => {
    if (busyId) return;
    setBusyId(req.fromUserId);
    setStatusMsg('');
    try {
      await onRespondFriendRequest(req.fromUserId, decision);
      setStatusMsg(
        decision === 'accepted'
          ? `You and ${req.fromNickname} are now friends!`
          : `Declined friend request from ${req.fromNickname}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card modal-card-notifs" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <div class="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
            <h3 class="modal-title">Notifications</h3>
            {totalCount > 0 && <span class="hud-pill accent">{totalCount}</span>}
          </div>
          <button type="button" class="btn btn-sm btn-ghost profile-close-btn" onClick={onClose} aria-label="Close">
            <IconClose size={15} />
          </button>
        </div>

        {!cloudUser && totalCount === 0 ? (
          <div class="social-empty">
            <strong>Sign in for Notifications</strong>
            <span class="muted">
              Sign in with Google or Email to send and receive mutual friend requests across Web and Android.
            </span>
            {onOpenProfile && (
              <button
                type="button"
                class="btn btn-primary btn-sm"
                style={{ marginTop: '0.35rem', alignSelf: 'center' }}
                onClick={() => {
                  onClose();
                  onOpenProfile();
                }}
              >
                Sign In / My Profile
              </button>
            )}
          </div>
        ) : totalCount === 0 ? (
          <div class="social-empty">
            <strong>All caught up!</strong>
            <span class="muted">New friend requests and game invites will show up right here.</span>
          </div>
        ) : (
          <div class="notif-list">
            {incomingInvite && (
              <div class="notif-card is-invite">
                <div class="row" style={{ gap: '0.6rem', alignItems: 'center', minWidth: 0 }}>
                  <PortraitAvatar avatarKey={incomingInvite.fromAvatar || 'p2'} seedIndex={1} size={40} />
                  <div class="col" style={{ gap: '2px', minWidth: 0 }}>
                    <strong class="friend-name">{incomingInvite.fromNickname}</strong>
                    <span class="muted" style={{ fontSize: '0.76rem' }}>
                      Invited you to table <strong>{incomingInvite.roomCode}</strong>
                    </span>
                  </div>
                </div>
                <div class="notif-actions">
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    onClick={() => {
                      onClose();
                      onAcceptInvite?.();
                    }}
                  >
                    Join
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    onClick={() => onDeclineInvite?.()}
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {friendRequests.map((req, idx) => {
              const isBusy = busyId === req.fromUserId;
              return (
                <div key={req.id} class="notif-card">
                  <div class="row" style={{ gap: '0.6rem', alignItems: 'center', minWidth: 0 }}>
                    <PortraitAvatar avatarKey={req.fromAvatar || 'p1'} seedIndex={idx + 1} size={40} />
                    <div class="col" style={{ gap: '2px', minWidth: 0 }}>
                      <strong class="friend-name">{req.fromNickname}</strong>
                      <span class="muted" style={{ fontSize: '0.76rem' }}>
                        Sent you a friend request{req.fromFriendCode ? ` · ${req.fromFriendCode}` : ''}
                      </span>
                    </div>
                  </div>
                  <div class="notif-actions">
                    <button
                      type="button"
                      class="btn btn-primary btn-sm"
                      disabled={isBusy}
                      onClick={() => void handleDecision(req, 'accepted')}
                    >
                      {isBusy ? '...' : 'Accept'}
                    </button>
                    <button
                      type="button"
                      class="btn btn-ghost btn-sm"
                      disabled={isBusy}
                      onClick={() => void handleDecision(req, 'rejected')}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {statusMsg && <div class="notice-bar">{statusMsg}</div>}
      </div>
    </div>
  );
}

export { BUILTIN_THEMES };
