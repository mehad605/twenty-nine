import type { ThemeManifest } from './schema.js';

/** High-contrast metallic 4-color suits for matte-black cards */
export const FOUR_COLOR_SUITS = {
  S: '#eef2f8', // Brushed Silver-White
  H: '#f25c54', // Ruby Red
  D: '#60a5fa', // Sapphire Blue
  C: '#4ade80'  // Emerald Green
} as const;

export const CLEAN_CLASSIC_THEME: ThemeManifest = {
  id: 'clean-classic',
  name: 'Royal Gold & Obsidian',
  nameBn: 'রয়্যাল গোল্ড (ক্লাসিক)',
  version: '2.1.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Deep royal obsidian table with luminous golden-yellow accents and matte-black foil cards.',
  cardBackStyle: 'lattice',
  fontDisplay: '"Cormorant Garamond", Georgia, serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#090a0e',
    tableRadial: '#191b24',
    tableBorder: '#e8b93155',
    surface: '#11131b',
    surfaceMuted: '#1a1d28',
    text: '#f7efd8',
    textMuted: '#bfb49a',
    accent: '#f0c038',
    accentText: '#111217',
    danger: '#e5534b',
    cardFace: '#111318',
    cardBorder: '#464234',
    cardBackBg: '#1c1810',
    cardBackPattern: '#7d5f19',
    cardBackAccent: '#f0c038',
    suitBlack: '#eef2f8',
    suitRed: '#ff5e56'
  },
  sounds: {
    cardPlayHz: 220,
    trickWinHz: 587,
    trumpRevealHz: 392
  }
};

export const DARK_ON_SILVER_THEME: ThemeManifest = {
  id: 'dark-on-silver',
  name: 'Kantha Crimson',
  nameBn: 'কাঁথা লাল',
  version: '2.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Warm stitched crimson cloth with matte-black silver-foil cards.',
  cardBackStyle: 'geometric',
  fontDisplay: '"Cormorant Garamond", Georgia, serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#35100f',
    tableRadial: '#8c3330',
    tableBorder: '#f1e7d066',
    surface: '#3d1514',
    surfaceMuted: '#57201e',
    text: '#f5ead6',
    textMuted: '#dfc0b8',
    accent: '#f2ae3d',
    accentText: '#1e1010',
    danger: '#ff6b6b',
    cardFace: '#121418',
    cardBorder: '#4a3d3d',
    cardBackBg: '#1b2a52',
    cardBackPattern: '#2b4380',
    cardBackAccent: '#f2ae3d',
    suitBlack: '#eef2f8',
    suitRed: '#ff6a5c'
  },
  sounds: {
    cardPlayHz: 196,
    trickWinHz: 523,
    trumpRevealHz: 349
  }
};

export const NORDIC_VAMPIRE_THEME: ThemeManifest = {
  id: 'nordic-vampire',
  name: 'Kantha Moss',
  nameBn: 'কাঁথা সবুজ (জেন)',
  version: '2.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Serene emerald Kantha cloth with matte-black silver-foil cards.',
  cardBackStyle: 'nordic',
  fontDisplay: '"Cormorant Garamond", Georgia, serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#0e241b',
    tableRadial: '#2f6049',
    tableBorder: '#f1e7d066',
    surface: '#122c21',
    surfaceMuted: '#1c4232',
    text: '#f1e7d0',
    textMuted: '#a9cbb9',
    accent: '#f2ae3d',
    accentText: '#101d17',
    danger: '#e5534b',
    cardFace: '#121418',
    cardBorder: '#34473e',
    cardBackBg: '#7a221d',
    cardBackPattern: '#b8372f',
    cardBackAccent: '#f1e7d0',
    suitBlack: '#e8edf5',
    suitRed: '#f25c54'
  },
  sounds: {
    cardPlayHz: 174,
    trickWinHz: 440,
    trumpRevealHz: 311
  }
};

const ICHIMATSU_SVG =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="#0b0f10"/><rect width="12" height="12" fill="#1b9c6e"/><rect x="12" y="12" width="12" height="12" fill="#1b9c6e"/></svg>'
  );

export const SLAYER_CORPS_THEME: ThemeManifest = {
  id: 'slayer-corps',
  name: 'Slayer Corps (Anime)',
  nameBn: 'স্লেয়ার কর্পস (অ্যানিমে)',
  version: '1.0.0',
  author: 'Twenty-Nine Project',
  license: 'MIT',
  description: 'Emerald & obsidian ichimatsu haori card backs with crimson flame & wisteria accents.',
  cardBackStyle: 'ichimatsu',
  fontDisplay: '"Cormorant Garamond", Georgia, serif',
  fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
  colors: {
    tableBg: '#0b0a14',
    tableRadial: '#26183b',
    tableBorder: '#27d39766',
    surface: '#141122',
    surfaceMuted: '#201a36',
    text: '#f5f0ff',
    textMuted: '#b8a8d8',
    accent: '#27d397',
    accentText: '#091410',
    danger: '#ff4d6d',
    cardFace: '#12101c',
    cardBorder: '#27d39788',
    cardBackBg: '#0b0f10',
    cardBackPattern: '#1b9c6e',
    cardBackAccent: '#ff4d6d',
    suitBlack: '#e8fdf5',
    suitRed: '#ff4d6d'
  },
  assets: {
    cardBackImage: ICHIMATSU_SVG
  },
  sounds: {
    cardPlayHz: 260,
    trickWinHz: 660,
    trumpRevealHz: 440
  }
};

export const BUILTIN_THEMES: readonly ThemeManifest[] = [
  CLEAN_CLASSIC_THEME,
  DARK_ON_SILVER_THEME,
  NORDIC_VAMPIRE_THEME,
  SLAYER_CORPS_THEME
];

export function applyThemeCssVars(theme: ThemeManifest, root: HTMLElement = document.documentElement): void {
  const c = theme.colors;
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

  if (theme.assets?.cardBackImage) {
    root.style.setProperty('--t-card-back-image', `url("${theme.assets.cardBackImage}")`);
  } else {
    root.style.removeProperty('--t-card-back-image');
  }

  if (theme.assets?.tableBgImage) {
    root.style.setProperty(
      '--t-table-bg-image',
      `linear-gradient(rgba(8, 9, 14, 0.62), rgba(8, 9, 14, 0.72)), url("${theme.assets.tableBgImage}")`
    );
  } else {
    root.style.removeProperty('--t-table-bg-image');
  }
}
