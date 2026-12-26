import type { JSX } from 'preact';
import type { Card, Suit } from '@twenty9/engine';
import { cardPoints } from '@twenty9/engine';
import {
  FOUR_COLOR_SUITS,
  FOUR_COLOR_SUITS_LIGHT,
  isLightHexColor,
  type CardStyleId,
  type ThemeManifest
} from '@twenty9/themes';
import { SuitSvg } from './Icons.js';

interface CardViewProps {
  card: Card;
  theme: ThemeManifest;
  cardStyle?: CardStyleId;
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
  if (fourColor) {
    return isLightHexColor(theme.colors.cardFace)
      ? FOUR_COLOR_SUITS_LIGHT[suit]
      : FOUR_COLOR_SUITS[suit];
  }
  return suit === 'H' || suit === 'D' ? theme.colors.suitRed : theme.colors.suitBlack;
}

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

/** Horology Brass / Classic engraved court artwork (no redundant letter pill) */
function HorologyCourtArt({
  rank,
  suit,
  color,
  cardFace
}: {
  rank: 'K' | 'Q' | 'J';
  suit: Suit;
  color: string;
  cardFace: string;
}) {
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="2" y="2" width="56" height="88" rx="3" fill="none" stroke={color} stroke-width="0.9" opacity="0.52" />
      <rect x="4.5" y="4.5" width="51" height="83" rx="2" fill="none" stroke={color} stroke-width="0.45" opacity="0.32" />
      <path d="M5 10 L10 5 M50 5 L55 10 M5 82 L10 87 M50 87 L55 82" stroke={color} stroke-width="0.8" opacity="0.48" />
      <line x1="6" y1="46" x2="54" y2="46" stroke={color} stroke-width="0.55" stroke-dasharray="2 2" opacity="0.35" />

      <g transform="translate(30, 23)">
        {rank === 'K' && (
          <>
            <path d="M-12 6 L-14 -6 L-6 0 L0 -10 L6 0 L14 -6 L12 6 Z" fill={color} fill-opacity="0.18" stroke={color} stroke-width="1.2" stroke-linejoin="round" />
            <circle cx="0" cy="-12" r="1.4" fill={color} />
            <line x1="-11" y1="9.5" x2="11" y2="9.5" stroke={color} stroke-width="1.1" />
          </>
        )}
        {rank === 'Q' && (
          <>
            <path d="M-11 6 C-12 -1, -6 -2, -5 -6 C-3 -2, -1 -4, 0 -10 C1 -4, 3 -2, 5 -6 C6 -2, 12 -1, 11 6 Z" fill={color} fill-opacity="0.18" stroke={color} stroke-width="1.15" stroke-linejoin="round" />
            <circle cx="0" cy="-12" r="1.5" fill={color} />
            <path d="M-9 9.5 Q0 12.5 9 9.5" fill="none" stroke={color} stroke-width="1" />
          </>
        )}
        {rank === 'J' && (
          <>
            <path d="M0 -11 L10 -3 L7 9 L0 13 L-7 9 L-10 -3 Z" fill={color} fill-opacity="0.16" stroke={color} stroke-width="1.15" stroke-linejoin="round" />
            <path d="M0 -7 L5 -1 L0 7 L-5 -1 Z" fill={color} opacity="0.65" />
          </>
        )}
      </g>

      <g transform="translate(30, 69) rotate(180)">
        {rank === 'K' && (
          <path d="M-12 6 L-14 -6 L-6 0 L0 -10 L6 0 L14 -6 L12 6 Z" fill={color} fill-opacity="0.18" stroke={color} stroke-width="1.2" stroke-linejoin="round" />
        )}
        {rank === 'Q' && (
          <path d="M-11 6 C-12 -1, -6 -2, -5 -6 C-3 -2, -1 -4, 0 -10 C1 -4, 3 -2, 5 -6 C6 -2, 12 -1, 11 6 Z" fill={color} fill-opacity="0.18" stroke={color} stroke-width="1.15" stroke-linejoin="round" />
        )}
        {rank === 'J' && (
          <path d="M0 -11 L10 -3 L7 9 L0 13 L-7 9 L-10 -3 Z" fill={color} fill-opacity="0.16" stroke={color} stroke-width="1.15" stroke-linejoin="round" />
        )}
      </g>

      <circle cx="30" cy="46" r="10.5" fill={cardFace} stroke={color} stroke-width="0.95" />
      <g transform="translate(22, 38) scale(0.66)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

/** Arcade Pop: Crisp clean single center suit emblem (exact design thread look, ZERO letter pill) */
function ArcadePopBody({ suit, color }: { suit: Suit; color: string }) {
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <g transform="translate(12, 28) scale(1.5)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

/** Synthwave: Cybernetic HUD corner brackets + hexagonal geometric core */
function SynthwaveBody({ rank, suit, color }: { rank: Card['rank']; suit: Suit; color: string }) {
  const isCourt = rank === 'K' || rank === 'Q' || rank === 'J' || rank === 'A';
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      {/* Cyber corner brackets */}
      <path d="M3 12 V3 H12 M48 3 H57 V12 M3 80 V89 H12 M48 89 H57 V80" fill="none" stroke={color} stroke-width="1.35" opacity="0.72" />
      {/* Geometric diamond/hex reticle */}
      {isCourt ? (
        <polygon points="30,18 50,33 50,59 30,74 10,59 10,33" fill={color} fill-opacity="0.1" stroke={color} stroke-width="1.1" opacity="0.85" />
      ) : (
        <circle cx="30" cy="46" r="19" fill="none" stroke={color} stroke-width="0.9" stroke-dasharray="4 3" opacity="0.45" />
      )}
      <g transform="translate(15, 31) scale(1.25)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

/** Monsoon Courtyard: Calm botanical double hairline + pressed-leaf flourishes */
function MonsoonBody({ rank, suit, color }: { rank: Card['rank']; suit: Suit; color: string }) {
  const isHigh = rank === 'J' || rank === '9' || rank === 'A' || rank === 'K' || rank === 'Q';
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="3" y="3" width="54" height="86" rx="5" fill="none" stroke={color} stroke-width="0.7" opacity="0.28" />
      {isHigh && (
        <>
          <circle cx="30" cy="46" r="20" fill="none" stroke={color} stroke-width="0.75" opacity="0.24" />
          <circle cx="30" cy="46" r="15" fill="none" stroke={color} stroke-width="0.6" opacity="0.18" />
        </>
      )}
      <g transform="translate(15, 31) scale(1.25)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

/** Risograph Zine: Iconic double-ruled broadsheet frame + clean bold ink pip (no extra letter clutter) */
function RisographBody({ rank, suit, color }: { rank: Card['rank']; suit: Suit; color: string }) {
  const isCourt = rank === 'K' || rank === 'Q' || rank === 'J';
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="2" y="2" width="56" height="88" rx="2" fill="none" stroke={color} stroke-width="1.15" opacity="0.45" />
      {isCourt && (
        <>
          <line x1="8" y1="14" x2="52" y2="14" stroke={color} stroke-width="1" opacity="0.35" />
          <line x1="8" y1="78" x2="52" y2="78" stroke={color} stroke-width="1" opacity="0.35" />
        </>
      )}
      <g transform="translate(13.5, 29.5) scale(1.38)">
        <SuitPath suit={suit} color={color} />
      </g>
    </svg>
  );
}

function AceArtwork({ suit, color }: { suit: Suit; color: string }) {
  return (
    <svg class="fc-art-svg" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="2" y="2" width="56" height="88" rx="3" fill="none" stroke={color} stroke-width="0.8" opacity="0.38" />
      <circle cx="30" cy="46" r="19" fill="none" stroke={color} stroke-width="0.7" stroke-dasharray="2.5 2.5" opacity="0.48" />
      <polygon points="30,22 33,28 30,30 27,28" fill={color} opacity="0.52" />
      <polygon points="30,70 33,64 30,62 27,64" fill={color} opacity="0.52" />
      <polygon points="8,46 14,43 16,46 14,49" fill={color} opacity="0.52" />
      <polygon points="52,46 46,43 44,46 46,49" fill={color} opacity="0.52" />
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
      <rect x="2" y="2" width="56" height="88" rx="3" fill="none" stroke={color} stroke-width="0.65" opacity="0.25" />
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

/**
 * Adaptive Playing Card Component supporting all 5 mix-and-match card styles
 * (`arcade-pop`, `synthwave`, `horology-brass`, `monsoon`, `risograph`),
 * automatically harmonized to the active theme's color palette.
 */
export function CardView({
  card,
  theme,
  cardStyle,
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
  const resolvedStyle: CardStyleId = cardStyle ?? theme.cardStyle ?? theme.styleVariant ?? 'arcade-pop';

  const renderBody = () => {
    if (
      (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J' || card.rank === 'A') &&
      theme.assets?.courtArt?.[card.rank]
    ) {
      return (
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
      );
    }

    switch (resolvedStyle) {
      case 'arcade-pop':
        return <ArcadePopBody suit={card.suit} color={color} />;
      case 'synthwave':
        return <SynthwaveBody rank={card.rank} suit={card.suit} color={color} />;
      case 'monsoon':
        return <MonsoonBody rank={card.rank} suit={card.suit} color={color} />;
      case 'risograph':
        return <RisographBody rank={card.rank} suit={card.suit} color={color} />;
      case 'horology-brass':
      default:
        if (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J') {
          return <HorologyCourtArt rank={card.rank} suit={card.suit} color={color} cardFace={theme.colors.cardFace} />;
        }
        if (card.rank === 'A') return <AceArtwork suit={card.suit} color={color} />;
        return <PipArtwork rank={card.rank as '7' | '8' | '9' | '10'} suit={card.suit} color={color} />;
    }
  };

  return (
    <button
      type="button"
      class={`foil-card style-${resolvedStyle} ${compact ? 'compact' : ''} ${playable ? 'ok' : ''} ${dimmed ? 'no' : ''} ${winning ? 'win' : ''} ${tossClass}`}
      onClick={playable ? onClick : undefined}
      disabled={!playable && Boolean(onClick)}
      aria-label={`${card.rank} of ${card.suit}`}
      style={{ ...fanStyle, color }}
    >
      {/* Top-left stacked index (scales proportionally, never overlaps inner frame) */}
      <span class="fc-index fc-tl">
        <span class={`fc-rank ${card.rank === '10' ? 'is-ten' : ''}`}>{card.rank}</span>
        <span class="fc-suit"><SuitSvg suit={card.suit} size={11} color={color} /></span>
      </span>

      {/* Center artistic field */}
      <span class="fc-body">{renderBody()}</span>

      {/* Mirrored bottom-right index */}
      <span class="fc-index fc-br">
        <span class={`fc-rank ${card.rank === '10' ? 'is-ten' : ''}`}>{card.rank}</span>
        <span class="fc-suit"><SuitSvg suit={card.suit} size={11} color={color} /></span>
      </span>

      {/* Point value tag (+3, +2, +1, 0) — only when explicitly enabled (e.g. played trick cards) */}
      {showPointBadge && (
        <span class={`card-pts-tag ${pts > 0 ? 'has-pts' : 'zero-pts'}`}>
          {pts > 0 ? `+${pts}` : '0'}
        </span>
      )}

      {hiddenSeventh && <span class="seventh-badge">7th</span>}
    </button>
  );
}

const HERO_CARDS: readonly { card: Card; pts: number; badgeSide: 'left' | 'right' }[] = [
  { card: { id: 'JS', suit: 'S', rank: 'J' }, pts: 3, badgeSide: 'left' },
  { card: { id: '9H', suit: 'H', rank: '9' }, pts: 2, badgeSide: 'left' },
  { card: { id: 'AD', suit: 'D', rank: 'A' }, pts: 1, badgeSide: 'right' },
  { card: { id: '10C', suit: 'C', rank: '10' }, pts: 1, badgeSide: 'right' }
];

/**
 * Signature Home Hero Card Fan:
 * - Each point badge (+3, +2, +1, +1) floats cleanly ABOVE the card's top rim so
 *   zero pixels of the rank or suit are ever obscured.
 * - Adapts live to the player's chosen Theme + Card Style.
 */
export function HeroCardFan({
  theme,
  cardStyle,
  fourColor
}: {
  theme: ThemeManifest;
  cardStyle: CardStyleId;
  fourColor: boolean;
}) {
  return (
    <div class="hero-card-fan" aria-label="Twenty-Nine key scoring cards: Jack 3 points, Nine 2 points, Ace 1 point, Ten 1 point">
      {HERO_CARDS.map((item, idx) => (
        <div key={item.card.id} class={`hero-fan-slot hero-slot-${idx}`}>
          <span class={`hero-pts-badge ${item.badgeSide === 'left' ? 'pos-left' : 'pos-right'}`}>
            +{item.pts}
          </span>
          <CardView
            card={item.card}
            theme={theme}
            cardStyle={cardStyle}
            fourColor={fourColor}
            compact
          />
        </div>
      ))}
    </div>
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
