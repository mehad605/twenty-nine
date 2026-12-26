import type { JSX } from 'preact';

/**
 * 100% Non-Living Geometric & Symbolic Arcade Avatars (zero faces, animals, or living figures)
 * plus full support for user-uploaded WebP, PNG, JPG, and animated GIF profile photos.
 */
export const PORTRAIT_IDS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'] as const;
export type PortraitId = (typeof PORTRAIT_IDS)[number];

interface EmblemDef {
  bg: string;
  renderSymbol: () => JSX.Element;
}

const EMBLEMS: Record<PortraitId, EmblemDef> = {
  // 1. Imperial Crown
  p1: {
    bg: '#FFD13B',
    renderSymbol: () => (
      <g>
        <path
          d="M15 43 L13 23 L24 31 L32 17 L40 31 L51 23 L49 43 Z"
          fill="#FF6B2C"
          stroke="#15192B"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <rect x="15" y="43" width="34" height="5" rx="2.5" fill="#FFF7E8" stroke="#15192B" stroke-width="2.6" />
        <circle cx="32" cy="14" r="3" fill="#FFF7E8" stroke="#15192B" stroke-width="2.2" />
      </g>
    )
  },
  // 2. Faceted Diamond Gem
  p2: {
    bg: '#18C27C',
    renderSymbol: () => (
      <g>
        <polygon
          points="32,12 49,27 32,52 15,27"
          fill="#FFF7E8"
          stroke="#15192B"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <polygon
          points="32,12 41,27 32,52 23,27"
          fill="#38BDF8"
          stroke="#15192B"
          stroke-width="2.4"
          stroke-linejoin="round"
        />
        <line x1="15" y1="27" x2="49" y2="27" stroke="#15192B" stroke-width="2.4" />
      </g>
    )
  },
  // 3. Electric Lightning Bolt
  p3: {
    bg: '#7C4DFF',
    renderSymbol: () => (
      <g>
        <polygon
          points="36,11 18,34 30,34 26,53 46,29 34,29"
          fill="#FFD13B"
          stroke="#15192B"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </g>
    )
  },
  // 4. Eight-Point Geometric Star (Khatam / Rub el Hizb)
  p4: {
    bg: '#FF3E7F',
    renderSymbol: () => (
      <g>
        <rect
          x="19"
          y="19"
          width="26"
          height="26"
          rx="2"
          fill="#FFD13B"
          stroke="#15192B"
          stroke-width="2.8"
        />
        <rect
          x="19"
          y="19"
          width="26"
          height="26"
          rx="2"
          fill="#FFD13B"
          stroke="#15192B"
          stroke-width="2.8"
          transform="rotate(45 32 32)"
        />
        <circle cx="32" cy="32" r="6" fill="#FFF7E8" stroke="#15192B" stroke-width="2.6" />
      </g>
    )
  },
  // 5. Heraldic Shield Crest
  p5: {
    bg: '#38BDF8',
    renderSymbol: () => (
      <g>
        <path
          d="M32 12 L48 18 V32 C48 42 40 48 32 52 C24 48 16 42 16 32 V18 Z"
          fill="#FFF7E8"
          stroke="#15192B"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <polygon points="32,20 40,31 32,42 24,31" fill="#FF6B2C" stroke="#15192B" stroke-width="2.4" stroke-linejoin="round" />
      </g>
    )
  },
  // 6. Precision Compass Rose
  p6: {
    bg: '#FFF7E8',
    renderSymbol: () => (
      <g>
        <circle cx="32" cy="32" r="18" fill="none" stroke="#15192B" stroke-width="2.6" />
        <polygon points="32,12 37,27 52,32 37,37 32,52 27,37 12,32 27,27" fill="#FF6B2C" stroke="#15192B" stroke-width="2.5" stroke-linejoin="round" />
        <circle cx="32" cy="32" r="4.5" fill="#FFD13B" stroke="#15192B" stroke-width="2.2" />
      </g>
    )
  },
  // 7. Championship Trophy Cup
  p7: {
    bg: '#1CE8F5',
    renderSymbol: () => (
      <g>
        <path
          d="M21 16 H43 V27 C43 34 38 39 32 39 C26 39 21 34 21 27 Z"
          fill="#FFD13B"
          stroke="#15192B"
          stroke-width="2.8"
          stroke-linejoin="round"
        />
        <path d="M21 20 H15 C15 26 17 29 21 29" fill="none" stroke="#15192B" stroke-width="2.8" stroke-linecap="round" />
        <path d="M43 20 H49 C49 26 47 29 43 29" fill="none" stroke="#15192B" stroke-width="2.8" stroke-linecap="round" />
        <line x1="32" y1="39" x2="32" y2="46" stroke="#15192B" stroke-width="3" />
        <rect x="23" y="45" width="18" height="5" rx="2.5" fill="#FF6B2C" stroke="#15192B" stroke-width="2.6" />
      </g>
    )
  },
  // 8. Geometric Hexagon Prism
  p8: {
    bg: '#FF6B2C',
    renderSymbol: () => (
      <g>
        <polygon
          points="32,12 49,22 49,42 32,52 15,42 15,22"
          fill="#FFF7E8"
          stroke="#15192B"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <polygon
          points="32,20 42,26 42,38 32,44 22,38 22,26"
          fill="#FFD13B"
          stroke="#15192B"
          stroke-width="2.5"
          stroke-linejoin="round"
        />
        <circle cx="32" cy="32" r="4" fill="#15192B" />
      </g>
    )
  }
};

export function resolvePortraitId(avatarKey: string, fallbackIndex = 0): PortraitId {
  if ((PORTRAIT_IDS as readonly string[]).includes(avatarKey)) {
    return avatarKey as PortraitId;
  }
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
          border: '2px solid #15192B'
        }}
      />
    );
  }

  const id = resolvePortraitId(avatarKey, seedIndex);
  const emblem = EMBLEMS[id];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      class="portrait-svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`emblem-clip-${id}-${seedIndex}`}>
          <circle cx="32" cy="32" r="29" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="29.5" fill={emblem.bg} />
      <g clip-path={`url(#emblem-clip-${id}-${seedIndex})`}>
        {emblem.renderSymbol()}
      </g>
      <circle cx="32" cy="32" r="29.5" fill="none" stroke="#15192B" stroke-width="3" />
    </svg>
  );
}
