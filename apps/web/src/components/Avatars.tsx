/**
 * Stylized circular vector portrait avatars for players & bots.
 * Lightweight inline SVG so zero raster images inflate the APK.
 */
export const PORTRAIT_IDS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'] as const;
export type PortraitId = (typeof PORTRAIT_IDS)[number];

interface Palette {
  bg: string;
  skin: string;
  hair: string;
  shirt: string;
  accent: string;
  style: 'bun' | 'short' | 'glasses' | 'turban' | 'bob' | 'beard' | 'hood' | 'crown';
}

const PORTRAITS: Record<PortraitId, Palette> = {
  p1: { bg: '#263f7a', skin: '#e6b89c', hair: '#1d1b26', shirt: '#d8a23e', accent: '#f1e7d0', style: 'short' },
  p2: { bg: '#6e2b32', skin: '#d9a17e', hair: '#18141c', shirt: '#2b5e4b', accent: '#f2ae3d', style: 'bun' },
  p3: { bg: '#234f40', skin: '#c98e68', hair: '#1a1a22', shirt: '#9c3730', accent: '#f1e7d0', style: 'glasses' },
  p4: { bg: '#3e2d5c', skin: '#e8bfa5', hair: '#231b2e', shirt: '#335c9c', accent: '#f2ae3d', style: 'bob' },
  p5: { bg: '#5a3a22', skin: '#c48660', hair: '#181414', shirt: '#24486b', accent: '#f2ae3d', style: 'beard' },
  p6: { bg: '#1e4254', skin: '#e0ad8d', hair: '#221c29', shirt: '#c2463a', accent: '#f1e7d0', style: 'turban' },
  p7: { bg: '#2c303a', skin: '#d29976', hair: '#111318', shirt: '#49566e', accent: '#e2e8f0', style: 'hood' },
  p8: { bg: '#4f1b2b', skin: '#ebcbb5', hair: '#191015', shirt: '#1a1d26', accent: '#f2ae3d', style: 'crown' }
};

export function resolvePortraitId(avatarKey: string, fallbackIndex = 0): PortraitId {
  if ((PORTRAIT_IDS as readonly string[]).includes(avatarKey)) {
    return avatarKey as PortraitId;
  }
  // Deterministic hash for legacy emoji/string keys
  let h = fallbackIndex;
  for (let i = 0; i < avatarKey.length; i++) {
    h = (h * 31 + avatarKey.charCodeAt(i)) >>> 0;
  }
  return PORTRAIT_IDS[h % PORTRAIT_IDS.length]!;
}

export function isCustomImageAvatar(avatarKey: string): boolean {
  return (
    avatarKey.startsWith('data:image/') ||
    avatarKey.startsWith('https://') ||
    avatarKey.startsWith('http://')
  );
}

export function PortraitAvatar({
  avatarKey,
  seedIndex = 0,
  size = 46
}: {
  avatarKey: string;
  seedIndex?: number;
  size?: number;
}) {
  if (isCustomImageAvatar(avatarKey)) {
    return (
      <img
        src={avatarKey}
        width={size}
        height={size}
        alt=""
        class="portrait-svg portrait-img"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'cover',
          borderRadius: '50%',
          border: '1.5px solid var(--t-accent)'
        }}
      />
    );
  }

  const id = resolvePortraitId(avatarKey, seedIndex);
  const p = PORTRAITS[id];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      class="portrait-svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`clip-${id}-${seedIndex}`}>
          <circle cx="32" cy="32" r="30" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="31" fill={p.bg} />
      <g clip-path={`url(#clip-${id}-${seedIndex})`}>
        {/* Subtle kantha stitch ring inside portrait */}
        <circle cx="32" cy="32" r="27" fill="none" stroke={p.accent} stroke-width="0.8" stroke-dasharray="3 3" opacity="0.35" />

        {/* Shoulders / tunic */}
        <path d="M10 64 C12 49, 21 44, 32 44 C43 44, 52 49, 54 64 Z" fill={p.shirt} />
        <path d="M26 44 L32 52 L38 44" fill="none" stroke={p.accent} stroke-width="1.8" opacity="0.8" />

        {/* Neck */}
        <rect x="27" y="36" width="10" height="10" rx="4" fill={p.skin} />

        {/* Hair back for bun/bob */}
        {p.style === 'bun' && <circle cx="32" cy="13" r="7" fill={p.hair} />}
        {p.style === 'bob' && <path d="M18 28 C18 14, 46 14, 46 28 L46 40 L18 40 Z" fill={p.hair} />}
        {p.style === 'hood' && <path d="M13 38 C13 12, 51 12, 51 38 L54 64 L10 64 Z" fill={p.shirt} opacity="0.85" />}

        {/* Face */}
        <ellipse cx="32" cy="28" rx="11.5" ry="13" fill={p.skin} />

        {/* Hair front / headwear */}
        {p.style === 'short' && (
          <path d="M20 26 C20 14, 44 14, 44 26 C40 20, 26 19, 20 26 Z" fill={p.hair} />
        )}
        {p.style === 'bun' && (
          <path d="M20 25 C21 15, 43 15, 44 25 C38 19, 26 19, 20 25 Z" fill={p.hair} />
        )}
        {p.style === 'glasses' && (
          <path d="M20 24 C21 14, 43 14, 44 24 C39 19, 25 19, 20 24 Z" fill={p.hair} />
        )}
        {p.style === 'bob' && (
          <path d="M20 25 C21 15, 43 15, 44 25 C39 19, 25 20, 20 25 Z" fill={p.hair} />
        )}
        {p.style === 'beard' && (
          <>
            <path d="M20 24 C21 14, 43 14, 44 24 C39 19, 25 19, 20 24 Z" fill={p.hair} />
            <path d="M21 31 C22 41, 42 41, 43 31 C40 36, 24 36, 21 31 Z" fill={p.hair} />
          </>
        )}
        {p.style === 'turban' && (
          <path d="M18 24 C18 11, 46 11, 46 24 C39 20, 25 20, 18 24 Z" fill={p.accent} />
        )}
        {p.style === 'crown' && (
          <>
            <path d="M20 25 C21 15, 43 15, 44 25 C38 20, 26 20, 20 25 Z" fill={p.hair} />
            <path d="M22 18 L25 11 L32 15 L39 11 L42 18 Z" fill={p.accent} />
          </>
        )}

        {/* Eyes */}
        <circle cx="27.5" cy="28" r="1.5" fill="#18181f" />
        <circle cx="36.5" cy="28" r="1.5" fill="#18181f" />

        {/* Glasses */}
        {p.style === 'glasses' && (
          <g fill="none" stroke={p.accent} stroke-width="1.4">
            <circle cx="27.5" cy="28" r="3.6" />
            <circle cx="36.5" cy="28" r="3.6" />
            <line x1="31.1" y1="28" x2="32.9" y2="28" />
          </g>
        )}

        {/* Gentle smile */}
        <path d="M28.5 34 Q32 36.8 35.5 34" fill="none" stroke="#6b3e30" stroke-width="1.4" stroke-linecap="round" />
      </g>
      <circle cx="32" cy="32" r="30.5" fill="none" stroke={p.accent} stroke-width="1.5" opacity="0.7" />
    </svg>
  );
}
