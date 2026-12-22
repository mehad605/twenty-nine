import type { JSX } from 'preact';
import type { Card, Rank, Suit } from '@twenty9/engine';
import { cardPoints } from '@twenty9/engine';
import { FOUR_COLOR_SUITS, type ThemeManifest } from '@twenty9/themes';
import { SuitSvg } from './Icons.js';

interface CardViewProps {
  card: Card;
  theme: ThemeManifest;
  fourColor: boolean;
  playable?: boolean;
  dimmed?: boolean;
  compact?: boolean;
  hiddenSeventh?: boolean;
  winning?: boolean;
  showPointBadge?: boolean;
  tossFrom?: 'top' | 'left' | 'right' | 'bottom';
  fanStyle?: JSX.CSSProperties;
  onClick?: () => void;
}

export function getSuitColor(suit: Suit, theme: ThemeManifest, fourColor: boolean): string {
  if (fourColor) return FOUR_COLOR_SUITS[suit];
  return suit === 'H' || suit === 'D' ? theme.colors.suitRed : theme.colors.suitBlack;
}

/**
 * Symmetrical classic pip coordinates (x, y in 0..100, flip for bottom half)
 * for 7, 8, 9, 10 inside the inner card frame.
 */
const PIP_LAYOUTS: Record<'7' | '8' | '9' | '10', readonly [number, number, boolean][]> = {
  '7': [
    [28, 20, false], [72, 20, false],
    [50, 35, false],
    [28, 50, false], [72, 50, false],
    [28, 80, true], [72, 80, true]
  ],
  '8': [
    [28, 18, false], [72, 18, false],
    [50, 34, false],
    [28, 50, false], [72, 50, false],
    [50, 66, true],
    [28, 82, true], [72, 82, true]
  ],
  '9': [
    [28, 16, false], [72, 16, false],
    [28, 38, false], [72, 38, false],
    [50, 50, false],
    [28, 62, true], [72, 62, true],
    [28, 84, true], [72, 84, true]
  ],
  '10': [
    [28, 15, false], [72, 15, false],
    [50, 27, false],
    [28, 39, false], [72, 39, false],
    [28, 61, true], [72, 61, true],
    [50, 73, true],
    [28, 85, true], [72, 85, true]
  ]
};

function CourtArtwork({ rank, suit, color }: { rank: 'K' | 'Q' | 'J'; suit: Suit; color: string }) {
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      {/* Double-line Victorian metallic border with corner diamonds */}
      <rect x="2" y="2" width="56" height="88" rx="3" fill="none" stroke={color} stroke-width="0.9" opacity="0.55" />
      <rect x="4.5" y="4.5" width="51" height="83" rx="2" fill="none" stroke={color} stroke-width="0.45" opacity="0.35" />
      {/* Corner filigree dots */}
      <path d="M5 10 L10 5 M50 5 L55 10 M5 82 L10 87 M50 87 L55 82" stroke={color} stroke-width="0.8" opacity="0.5" />

      {/* Center diagonal royal sash */}
      <line x1="6" y1="46" x2="54" y2="46" stroke={color} stroke-width="0.55" stroke-dasharray="2 2" opacity="0.4" />

      {/* Top Royal Crest */}
      <g transform="translate(30, 24)">
        {rank === 'K' && (
          <>
            {/* Imperial 5-point crown + crossed sceptre diamond */}
            <path
              d="M-12 6 L-14 -6 L-6 0 L0 -10 L6 0 L14 -6 L12 6 Z"
              fill={color}
              fill-opacity="0.2"
              stroke={color}
              stroke-width="1.2"
              stroke-linejoin="round"
            />
            <circle cx="0" cy="-12" r="1.4" fill={color} />
            <circle cx="-14" cy="-7.5" r="1.1" fill={color} />
            <circle cx="14" cy="-7.5" r="1.1" fill={color} />
            <line x1="-11" y1="9.5" x2="11" y2="9.5" stroke={color} stroke-width="1.1" />
          </>
        )}
        {rank === 'Q' && (
          <>
            {/* Ornate Queen tiara + lotus filigree */}
            <path
              d="M-11 6 C-12 -1, -6 -2, -5 -6 C-3 -2, -1 -4, 0 -10 C1 -4, 3 -2, 5 -6 C6 -2, 12 -1, 11 6 Z"
              fill={color}
              fill-opacity="0.2"
              stroke={color}
              stroke-width="1.15"
              stroke-linejoin="round"
            />
            <circle cx="0" cy="-12" r="1.5" fill={color} />
            <path d="M-9 9.5 Q0 12.5 9 9.5" fill="none" stroke={color} stroke-width="1" />
          </>
        )}
        {rank === 'J' && (
          <>
            {/* Noble Jack chevron shield + plume */}
            <path
              d="M0 -11 L10 -3 L7 9 L0 13 L-7 9 L-10 -3 Z"
              fill={color}
              fill-opacity="0.18"
              stroke={color}
              stroke-width="1.15"
              stroke-linejoin="round"
            />
            <path d="M0 -7 L5 -1 L0 7 L-5 -1 Z" fill={color} opacity="0.7" />
          </>
        )}
      </g>

      {/* Mirrored Bottom Royal Crest (double-headed symmetry) */}
      <g transform="translate(30, 68) rotate(180)">
        {rank === 'K' && (
          <>
            <path
              d="M-12 6 L-14 -6 L-6 0 L0 -10 L6 0 L14 -6 L12 6 Z"
              fill={color}
              fill-opacity="0.2"
              stroke={color}
              stroke-width="1.2"
              stroke-linejoin="round"
            />
            <circle cx="0" cy="-12" r="1.4" fill={color} />
            <line x1="-11" y1="9.5" x2="11" y2="9.5" stroke={color} stroke-width="1.1" />
          </>
        )}
        {rank === 'Q' && (
          <>
            <path
              d="M-11 6 C-12 -1, -6 -2, -5 -6 C-3 -2, -1 -4, 0 -10 C1 -4, 3 -2, 5 -6 C6 -2, 12 -1, 11 6 Z"
              fill={color}
              fill-opacity="0.2"
              stroke={color}
              stroke-width="1.15"
              stroke-linejoin="round"
            />
            <circle cx="0" cy="-12" r="1.5" fill={color} />
          </>
        )}
        {rank === 'J' && (
          <>
            <path
              d="M0 -11 L10 -3 L7 9 L0 13 L-7 9 L-10 -3 Z"
              fill={color}
              fill-opacity="0.18"
              stroke={color}
              stroke-width="1.15"
              stroke-linejoin="round"
            />
            <path d="M0 -7 L5 -1 L0 7 L-5 -1 Z" fill={color} opacity="0.7" />
          </>
        )}
      </g>

      {/* Center Medallion with suit */}
      <circle cx="30" cy="46" r="10.5" fill="#101217" stroke={color} stroke-width="0.9" opacity="0.95" />
      <g transform="translate(22, 38) scale(0.66)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

function AceArtwork({ suit, color }: { suit: Suit; color: string }) {
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="2" y="2" width="56" height="88" rx="3" fill="none" stroke={color} stroke-width="0.8" opacity="0.4" />
      {/* Filigree compass ring */}
      <circle cx="30" cy="46" r="19" fill="none" stroke={color} stroke-width="0.7" stroke-dasharray="2.5 2.5" opacity="0.5" />
      <polygon points="30,22 33,28 30,30 27,28" fill={color} opacity="0.55" />
      <polygon points="30,70 33,64 30,62 27,64" fill={color} opacity="0.55" />
      <polygon points="8,46 14,43 16,46 14,49" fill={color} opacity="0.55" />
      <polygon points="52,46 46,43 44,46 46,49" fill={color} opacity="0.55" />
      <g transform="translate(17, 33) scale(1.08)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

function PipArtwork({ rank, suit, color }: { rank: '7' | '8' | '9' | '10'; suit: Suit; color: string }) {
  const coords = PIP_LAYOUTS[rank];
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="2" y="2" width="56" height="88" rx="3" fill="none" stroke={color} stroke-width="0.65" opacity="0.28" />
      {coords.map(([xPct, yPct, flip], idx) => {
        const x = (xPct / 100) * 50 + 5;
        const y = (yPct / 100) * 80 + 6;
        return (
          <g
            key={idx}
            transform={`translate(${x}, ${y}) ${flip ? 'rotate(180)' : ''} translate(-7.5, -7.5) scale(0.62)`}
          >
            <SuitPath suit={suit} color={color} />
          </g>
        );
      })}
    </svg>
  );
}

function SuitPath({ suit, color }: { suit: Suit; color: string }) {
  if (suit === 'S') {
    return <path fill={color} d="M12 2.5C12 2.5 4.5 9.6 4.5 14a4.2 4.2 0 0 0 6.5 3.5c-.2 1.6-.9 3-2.5 4h7c-1.6-1-2.3-2.4-2.5-4A4.2 4.2 0 0 0 19.5 14C19.5 9.6 12 2.5 12 2.5Z" />;
  }
  if (suit === 'H') {
    return <path fill={color} d="M12 21.2s-8.2-5.4-8.2-11.2A4.8 4.8 0 0 1 12 6.8 4.8 4.8 0 0 1 20.2 10c0 5.8-8.2 11.2-8.2 11.2Z" />;
  }
  if (suit === 'D') {
    return <path fill={color} d="M12 2.5 19.5 12 12 21.5 4.5 12 12 2.5Z" />;
  }
  return <path fill={color} d="M12 3a3.8 3.8 0 0 0-3.3 5.6A3.8 3.8 0 1 0 9.6 16c-.3 1.8-1 3.3-2.6 4.5h10c-1.6-1.2-2.3-2.7-2.6-4.5a3.8 3.8 0 1 0 .9-7.4A3.8 3.8 0 0 0 12 3Z" />;
}

/**
 * Prim, proper, artistic matte-black silver-foil luxury playing card.
 */
export function CardView({
  card,
  theme,
  fourColor,
  playable = false,
  dimmed = false,
  compact = false,
  hiddenSeventh = false,
  winning = false,
  showPointBadge = false,
  tossFrom,
  fanStyle,
  onClick
}: CardViewProps) {
  const color = getSuitColor(card.suit, theme, fourColor);
  const pts = cardPoints(card);
  const tossClass = tossFrom ? `toss-from-${tossFrom}` : '';

  return (
    <button
      type="button"
      class={`foil-card ${compact ? 'compact' : ''} ${playable ? 'ok' : ''} ${dimmed ? 'no' : ''} ${winning ? 'win' : ''} ${tossClass}`}
      onClick={playable ? onClick : undefined}
      disabled={!playable && Boolean(onClick)}
      aria-label={`${card.rank} of ${card.suit}`}
      style={{ ...fanStyle, color }}
    >
      {/* Top-left stacked index (scales proportionally, never overlaps inner frame) */}
      <span class="fc-index fc-tl">
        <span class="fc-rank">{card.rank}</span>
        <span class="fc-suit"><SuitSvg suit={card.suit} size={12} color={color} /></span>
      </span>

      {/* Center artistic foil field */}
      <span class="fc-body">
        {(card.rank === 'K' || card.rank === 'Q' || card.rank === 'J' || card.rank === 'A') &&
        theme.assets?.courtArt?.[card.rank] ? (
          <img
            src={theme.assets.courtArt[card.rank]}
            alt=""
            class="fc-custom-art"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '5px',
              border: `1px solid ${color}`
            }}
          />
        ) : card.rank === 'K' || card.rank === 'Q' || card.rank === 'J' ? (
          <CourtArtwork rank={card.rank} suit={card.suit} color={color} />
        ) : card.rank === 'A' ? (
          <AceArtwork suit={card.suit} color={color} />
        ) : (
          <PipArtwork rank={card.rank as '7' | '8' | '9' | '10'} suit={card.suit} color={color} />
        )}
      </span>

      {/* Mirrored bottom-right index */}
      <span class="fc-index fc-br">
        <span class="fc-rank">{card.rank}</span>
        <span class="fc-suit"><SuitSvg suit={card.suit} size={12} color={color} /></span>
      </span>

      {/* Point value tag (+3, +2, +1, 0) when displayed on played trick cards */}
      {showPointBadge && (
        <span class={`card-pts-tag ${pts > 0 ? 'has-pts' : 'zero-pts'}`}>
          {pts > 0 ? `+${pts}` : '0'}
        </span>
      )}

      {hiddenSeventh && <span class="seventh-badge">7th</span>}
    </button>
  );
}

export function CardBack({ theme, small = false }: { theme: ThemeManifest; small?: boolean }) {
  const { cardBackBg, cardBackPattern, cardBackAccent } = theme.colors;
  const bg = theme.assets?.cardBackImage
    ? `url("${theme.assets.cardBackImage}") center / cover no-repeat`
    : `repeating-linear-gradient(45deg, ${cardBackPattern} 0 4px, ${cardBackBg} 4px 8px)`;
  return (
    <div
      class={`card-back ${small ? 'small' : ''}`}
      style={{
        background: bg,
        borderColor: cardBackAccent
      }}
      aria-hidden="true"
    />
  );
}
