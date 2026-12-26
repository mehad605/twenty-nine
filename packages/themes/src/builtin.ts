import type { CardStyleId, ThemeManifest } from './schema.js';

/** High-contrast 4-color suits for dark card faces */
export const FOUR_COLOR_SUITS = {
  S: '#eef2f8', // Brushed Silver-White
  H: '#f25c54', // Ruby Red
  D: '#60a5fa', // Sapphire Blue
  C: '#4ade80'  // Emerald Green
} as const;

/** High-contrast 4-color suits for light/white/cream card faces */
export const FOUR_COLOR_SUITS_LIGHT = {
  S: '#15192b', // Deep Ink
  H: '#d92d3a', // Crimson Red
  D: '#1e5eff', // Royal Cobalt
  C: '#0f8a54'  // Botanical Emerald
} as const;

export const ARCADE_POP_THEME: ThemeManifest = {
  id: 'arcade-pop',
  name: 'Arcade Pop 29',
  nameBn: 'আর্কেড পপ ২৯',
  version: '3.1.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Vibrant arcade pop colors on a sleek dark charcoal-slate arena with chunky tactile cards.',
  styleVariant: 'arcade-pop',
  cardStyle: 'arcade-pop',
  polarity: 'saturated',
  cardBackStyle: 'arcade',
  fontDisplay: '"Fredoka", "Nunito", system-ui, sans-serif',
  fontBody: '"Nunito", "DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#191D3A',
    tableRadial: '#282F5E',
    tableBorder: '#15192B',
    surface: '#FFF7E8',
    surfaceMuted: '#FCEFD6',
    text: '#15192B',
    textMuted: '#3D4566',
    accent: '#FF6B2C',
    accentText: '#FFFFFF',
    danger: '#E63946',
    cardFace: '#FFFFFF',
    cardBorder: '#15192B',
    cardBackBg: '#FF6B2C',
    cardBackPattern: '#FFD13B',
    cardBackAccent: '#15192B',
    suitBlack: '#15192B',
    suitRed: '#E63946'
  },
  sounds: {
    cardPlayHz: 280,
    trickWinHz: 620,
    trumpRevealHz: 440
  }
};

export const SYNTHWAVE_THEME: ThemeManifest = {
  id: 'synthwave',
  name: 'Synthwave Card Club',
  nameBn: 'সিন্থওয়েভ ক্লাব',
  version: '3.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'After-hours plum-indigo esports tabletop with holographic cyan & magenta neon foil.',
  styleVariant: 'synthwave',
  cardStyle: 'synthwave',
  polarity: 'dark',
  cardBackStyle: 'synthwave',
  fontDisplay: '"Chakra Petch", "DM Sans", system-ui, sans-serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#090717',
    tableRadial: '#1C143D',
    tableBorder: '#1CE8F566',
    surface: '#161130',
    surfaceMuted: '#221B46',
    text: '#F4F1FF',
    textMuted: '#BFB7E6',
    accent: '#1CE8F5',
    accentText: '#090717',
    danger: '#FF3CAC',
    cardFace: '#120E26',
    cardBorder: '#1CE8F588',
    cardBackBg: '#1A1038',
    cardBackPattern: '#FF3CAC',
    cardBackAccent: '#1CE8F5',
    suitBlack: '#1CE8F5',
    suitRed: '#FF3CAC'
  },
  sounds: {
    cardPlayHz: 245,
    trickWinHz: 660,
    trumpRevealHz: 415
  }
};

export const HOROLOGY_BRASS_THEME: ThemeManifest = {
  id: 'horology-brass',
  name: 'Horology Brass Salon',
  nameBn: 'হরোলজি ব্রাস',
  version: '3.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Swiss watchmaker slate, brushed aged brass chronograph bezel, and engraved ivory cards.',
  styleVariant: 'horology-brass',
  cardStyle: 'horology-brass',
  polarity: 'dark',
  cardBackStyle: 'horology',
  fontDisplay: '"Cormorant Garamond", Georgia, serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#101215',
    tableRadial: '#22262E',
    tableBorder: '#D4A85366',
    surface: '#1A1D23',
    surfaceMuted: '#252932',
    text: '#EFE9DA',
    textMuted: '#B3AA99',
    accent: '#D4A853',
    accentText: '#141618',
    danger: '#D45252',
    cardFace: '#F7F1E3',
    cardBorder: '#B88F42',
    cardBackBg: '#1A1D24',
    cardBackPattern: '#8E6D2F',
    cardBackAccent: '#D4A853',
    suitBlack: '#181A1F',
    suitRed: '#B53838'
  },
  sounds: {
    cardPlayHz: 210,
    trickWinHz: 554,
    trumpRevealHz: 370
  }
};

export const MONSOON_COURTYARD_THEME: ThemeManifest = {
  id: 'monsoon',
  name: 'Monsoon Courtyard',
  nameBn: 'মনসুন কোর্টইয়ার্ড',
  version: '3.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Sun-washed celadon limestone, botanical pine ink, lotus rose, and calm courtyard ripples.',
  styleVariant: 'monsoon',
  cardStyle: 'monsoon',
  polarity: 'light',
  cardBackStyle: 'monsoon',
  fontDisplay: '"Cormorant Garamond", Georgia, serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#DCE3D2',
    tableRadial: '#EDF0E6',
    tableBorder: '#1F423733',
    surface: '#FAFBF6',
    surfaceMuted: '#E5EADC',
    text: '#1F4237',
    textMuted: '#496358',
    accent: '#1F4237',
    accentText: '#F6F8F2',
    danger: '#C8525E',
    cardFace: '#FAFBF6',
    cardBorder: '#B9C7B1',
    cardBackBg: '#1F4237',
    cardBackPattern: '#3B6353',
    cardBackAccent: '#D4A853',
    suitBlack: '#1F4237',
    suitRed: '#C8525E'
  },
  sounds: {
    cardPlayHz: 196,
    trickWinHz: 523,
    trumpRevealHz: 349
  }
};

export const RISOGRAPH_ZINE_THEME: ThemeManifest = {
  id: 'risograph',
  name: 'Risograph Zine 29',
  nameBn: 'রিসোগ্রাফ জিন ২৯',
  version: '3.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Newsprint broadsheet energy with fluorescent crimson & cobalt risograph overprint cards.',
  styleVariant: 'risograph',
  cardStyle: 'risograph',
  polarity: 'light',
  cardBackStyle: 'risograph',
  fontDisplay: '"Anton", "DM Sans", sans-serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#E4D6BD',
    tableRadial: '#F1E7D3',
    tableBorder: '#17130F',
    surface: '#FBF5E8',
    surfaceMuted: '#EAE0CC',
    text: '#17130F',
    textMuted: '#5A4F43',
    accent: '#C8261C',
    accentText: '#FBF5E8',
    danger: '#C8261C',
    cardFace: '#FBF5E8',
    cardBorder: '#17130F',
    cardBackBg: '#C8261C',
    cardBackPattern: '#97180F',
    cardBackAccent: '#FFD45E',
    suitBlack: '#17130F',
    suitRed: '#C8261C'
  },
  sounds: {
    cardPlayHz: 235,
    trickWinHz: 587,
    trumpRevealHz: 392
  }
};

/** Default theme for new & returning players */
export const DEFAULT_THEME: ThemeManifest = ARCADE_POP_THEME;

/** Backwards-compatible alias for legacy imports/tests */
export const CLEAN_CLASSIC_THEME: ThemeManifest = DEFAULT_THEME;

export const BUILTIN_THEMES: readonly ThemeManifest[] = [
  ARCADE_POP_THEME,
  SYNTHWAVE_THEME,
  HOROLOGY_BRASS_THEME,
  MONSOON_COURTYARD_THEME,
  RISOGRAPH_ZINE_THEME
];

/** Returns true when a hex color is perceived as light (for choosing 4-color suit contrast) */
export function isLightHexColor(hex: string): boolean {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1]!, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 150;
}

export function applyThemeCssVars(
  theme: ThemeManifest,
  cardStyleOverride?: CardStyleId | null,
  root: HTMLElement = document.documentElement
): void {
  const c = theme.colors;
  const styleVariant = theme.styleVariant ?? 'arcade-pop';
  const cardStyle = cardStyleOverride ?? theme.cardStyle ?? styleVariant;
  const polarity = theme.polarity ?? (isLightHexColor(c.surface) ? 'light' : 'dark');

  root.dataset.themeStyle = styleVariant;
  root.dataset.cardStyle = cardStyle;
  root.dataset.polarity = polarity;

  root.style.setProperty('--t-table-bg', c.tableBg);
  root.style.setProperty('--t-table-radial', c.tableRadial);
  root.style.setProperty('--t-table-border', c.tableBorder);
  root.style.setProperty('--t-surface', c.surface);
  root.style.setProperty('--t-surface-muted', c.surfaceMuted);
  root.style.setProperty('--t-text', c.text);
  root.style.setProperty('--t-text-muted', c.textMuted);
  root.style.setProperty('--t-accent', c.accent);
  root.style.setProperty('--t-accent-text', c.accentText);
  root.style.setProperty('--t-danger', c.danger);
  root.style.setProperty('--t-card-face', c.cardFace);
  root.style.setProperty('--t-card-border', c.cardBorder);
  root.style.setProperty('--t-card-back-bg', c.cardBackBg);
  root.style.setProperty('--t-card-back-pattern', c.cardBackPattern);
  root.style.setProperty('--t-card-back-accent', c.cardBackAccent);
  root.style.setProperty('--t-suit-black', c.suitBlack);
  root.style.setProperty('--t-suit-red', c.suitRed);
  root.style.setProperty('--t-font-display', theme.fontDisplay);
  root.style.setProperty('--t-font-body', theme.fontBody);

  // Adaptive table ink (for elements floating directly on the table canvas)
  const tableIsLight = isLightHexColor(c.tableRadial) || isLightHexColor(c.tableBg);
  root.style.setProperty('--t-table-ink', tableIsLight ? '#17130F' : '#FFF7E8');
  root.style.setProperty('--t-table-ink-muted', tableIsLight ? 'rgba(23, 19, 15, 0.72)' : 'rgba(255, 247, 232, 0.76)');
  root.style.setProperty(
    '--t-table-chip-bg',
    tableIsLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(12, 16, 30, 0.62)'
  );
  root.style.setProperty(
    '--t-table-chip-border',
    tableIsLight ? 'rgba(23, 19, 15, 0.24)' : 'rgba(255, 255, 255, 0.22)'
  );

  if (theme.assets?.cardBackImage) {
    root.style.setProperty('--t-card-back-image', `url("${theme.assets.cardBackImage}")`);
  } else {
    root.style.removeProperty('--t-card-back-image');
  }

  if (theme.assets?.tableBgImage) {
    root.style.setProperty(
      '--t-table-bg-image',
      `linear-gradient(rgba(8, 9, 14, 0.56), rgba(8, 9, 14, 0.68)), url("${theme.assets.tableBgImage}")`
    );
  } else {
    root.style.removeProperty('--t-table-bg-image');
  }
}
