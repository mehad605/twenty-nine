export type ThemeStyleVariant =
  | 'arcade-pop'
  | 'synthwave'
  | 'horology-brass'
  | 'monsoon'
  | 'risograph';

export type CardStyleId = ThemeStyleVariant;

export type ThemePolarity = 'light' | 'dark' | 'saturated';

export interface ThemeColors {
  tableBg: string;
  tableRadial: string;
  tableBorder: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  danger: string;
  cardFace: string;
  cardBorder: string;
  cardBackBg: string;
  cardBackPattern: string;
  cardBackAccent: string;
  suitBlack: string;
  suitRed: string;
}

export interface ThemeAssets {
  tableBgImage?: string;
  cardBackImage?: string;
  cardFaceBgImage?: string;
  courtArt?: Partial<Record<'K' | 'Q' | 'J' | 'A', string>>;
}

export interface ThemeManifest {
  readonly id: string;
  readonly name: string;
  readonly nameBn: string;
  readonly version: string;
  readonly author: string;
  readonly license: string;
  readonly description: string;
  readonly styleVariant?: ThemeStyleVariant;
  readonly cardStyle?: CardStyleId;
  readonly polarity?: ThemePolarity;
  readonly cardBackStyle:
    | 'lattice'
    | 'geometric'
    | 'nordic'
    | 'ichimatsu'
    | 'arcade'
    | 'synthwave'
    | 'horology'
    | 'monsoon'
    | 'risograph';
  readonly fontDisplay: string;
  readonly fontBody: string;
  readonly colors: ThemeColors;
  readonly assets?: ThemeAssets;
  readonly sounds?: {
    cardPlayHz?: number;
    trickWinHz?: number;
    trumpRevealHz?: number;
  };
}

export interface CardStyleOption {
  readonly id: CardStyleId;
  readonly name: string;
  readonly nameBn: string;
  readonly desc: string;
}

export const CARD_STYLE_OPTIONS: readonly CardStyleOption[] = [
  {
    id: 'arcade-pop',
    name: 'Arcade Pop',
    nameBn: 'আর্কেড পপ',
    desc: 'Crisp bold indices, chunky bevels & playful clean pip art'
  },
  {
    id: 'synthwave',
    name: 'Synthwave',
    nameBn: 'সিন্থওয়েভ',
    desc: 'Cybernetic corner brackets, holographic trim & sharp geometry'
  },
  {
    id: 'horology-brass',
    name: 'Horology Brass',
    nameBn: 'হরোলজি ব্রাস',
    desc: 'Engraved watchmaker hairline frames & classic guilloché crests'
  },
  {
    id: 'monsoon',
    name: 'Monsoon Courtyard',
    nameBn: 'মনসুন কোর্টইয়ার্ড',
    desc: 'Soft ceramic cardstock, botanical calm & airy balanced pips'
  },
  {
    id: 'risograph',
    name: 'Risograph Zine',
    nameBn: 'রিসোগ্রাফ জিন',
    desc: 'Double-ruled zine print frame, condensed display rank & ink-press charm'
  }
];

const VALID_STYLE_VARIANTS = new Set<ThemeStyleVariant>([
  'arcade-pop',
  'synthwave',
  'horology-brass',
  'monsoon',
  'risograph'
]);

const VALID_BACK_STYLES = new Set<ThemeManifest['cardBackStyle']>([
  'lattice',
  'geometric',
  'nordic',
  'ichimatsu',
  'arcade',
  'synthwave',
  'horology',
  'monsoon',
  'risograph'
]);

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/;
const SAFE_FONT_RE = /^[a-zA-Z0-9\s,'"-]+$/;
const SAFE_ID_RE = /^[a-z0-9][a-z0-9-_]{1,39}$/;

function isSafeColor(val: unknown): val is string {
  return typeof val === 'string' && SAFE_COLOR_RE.test(val.trim());
}

function isSafeString(val: unknown, maxLen = 120): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
}

function isSafeImageUri(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const s = val.trim();
  if (s.length === 0 || s.length > 450_000) return false;
  // Reject characters that could break out of CSS url("...") or inject styles
  if (/["'\\()\r\n]/.test(s)) return false;
  return (
    s.startsWith('data:image/png;base64,') ||
    s.startsWith('data:image/jpeg;base64,') ||
    s.startsWith('data:image/webp;base64,') ||
    s.startsWith('data:image/gif;base64,') ||
    s.startsWith('data:image/svg+xml;base64,') ||
    s.startsWith('https://')
  );
}

/**
 * Validates an untrusted theme manifest JSON object.
 * Missing or invalid fields fall back to `fallback` so a broken theme never breaks the UI.
 */
export function sanitizeThemeManifest(
  raw: unknown,
  fallback: ThemeManifest
): { ok: true; theme: ThemeManifest; warnings: string[] } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Theme manifest must be a JSON object' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !SAFE_ID_RE.test(obj.id)) {
    return { ok: false, error: 'Theme id must be 2–40 lowercase alphanumeric/hyphen characters' };
  }
  if (!isSafeString(obj.name, 60)) {
    return { ok: false, error: 'Theme name is required' };
  }

  const warnings: string[] = [];
  const rawColors =
    obj.colors && typeof obj.colors === 'object' && !Array.isArray(obj.colors)
      ? (obj.colors as Record<string, unknown>)
      : {};

  const mergedColors: ThemeColors = { ...fallback.colors };
  for (const key of Object.keys(fallback.colors) as (keyof ThemeColors)[]) {
    const candidate = rawColors[key];
    if (isSafeColor(candidate)) {
      mergedColors[key] = candidate.trim();
    } else if (candidate !== undefined) {
      warnings.push(`Invalid color for ${key}; fell back to default.`);
    }
  }

  const styleVariant =
    typeof obj.styleVariant === 'string' && VALID_STYLE_VARIANTS.has(obj.styleVariant as ThemeStyleVariant)
      ? (obj.styleVariant as ThemeStyleVariant)
      : fallback.styleVariant ?? 'arcade-pop';

  const cardStyle =
    typeof obj.cardStyle === 'string' && VALID_STYLE_VARIANTS.has(obj.cardStyle as CardStyleId)
      ? (obj.cardStyle as CardStyleId)
      : fallback.cardStyle ?? styleVariant;

  const polarity: ThemePolarity =
    obj.polarity === 'light' || obj.polarity === 'dark' || obj.polarity === 'saturated'
      ? obj.polarity
      : fallback.polarity ?? 'dark';

  const backStyle =
    typeof obj.cardBackStyle === 'string' && VALID_BACK_STYLES.has(obj.cardBackStyle as ThemeManifest['cardBackStyle'])
      ? (obj.cardBackStyle as ThemeManifest['cardBackStyle'])
      : fallback.cardBackStyle;

  let assets: ThemeAssets | undefined;
  if (obj.assets && typeof obj.assets === 'object' && !Array.isArray(obj.assets)) {
    const rawAssets = obj.assets as Record<string, unknown>;
    const clean: ThemeAssets = {};
    if (isSafeImageUri(rawAssets.tableBgImage)) clean.tableBgImage = rawAssets.tableBgImage.trim();
    if (isSafeImageUri(rawAssets.cardBackImage)) clean.cardBackImage = rawAssets.cardBackImage.trim();
    if (isSafeImageUri(rawAssets.cardFaceBgImage)) clean.cardFaceBgImage = rawAssets.cardFaceBgImage.trim();
    if (rawAssets.courtArt && typeof rawAssets.courtArt === 'object' && !Array.isArray(rawAssets.courtArt)) {
      const ca = rawAssets.courtArt as Record<string, unknown>;
      const cleanCourt: Partial<Record<'K' | 'Q' | 'J' | 'A', string>> = {};
      for (const r of ['K', 'Q', 'J', 'A'] as const) {
        if (isSafeImageUri(ca[r])) cleanCourt[r] = (ca[r] as string).trim();
      }
      if (Object.keys(cleanCourt).length > 0) clean.courtArt = cleanCourt;
    }
    if (Object.keys(clean).length > 0) assets = clean;
  }

  const fontDisplay =
    typeof obj.fontDisplay === 'string' && SAFE_FONT_RE.test(obj.fontDisplay)
      ? obj.fontDisplay
      : fallback.fontDisplay;
  const fontBody =
    typeof obj.fontBody === 'string' && SAFE_FONT_RE.test(obj.fontBody)
      ? obj.fontBody
      : fallback.fontBody;

  return {
    ok: true,
    warnings,
    theme: {
      id: obj.id,
      name: obj.name.trim(),
      nameBn: isSafeString(obj.nameBn, 60) ? obj.nameBn.trim() : obj.name.trim(),
      version: isSafeString(obj.version, 20) ? obj.version.trim() : '1.0.0',
      author: isSafeString(obj.author, 60) ? obj.author.trim() : 'Community',
      license: isSafeString(obj.license, 40) ? obj.license.trim() : 'Unknown',
      description: isSafeString(obj.description, 200) ? obj.description.trim() : '',
      styleVariant,
      cardStyle,
      polarity,
      cardBackStyle: backStyle,
      fontDisplay,
      fontBody,
      colors: mergedColors,
      ...(assets ? { assets } : {})
    }
  };
}

/**
 * Encodes a ThemeManifest into a shareable T29SKIN-... code string.
 */
export function encodeThemeShareCode(theme: ThemeManifest): string {
  const json = JSON.stringify(theme);
  return 'T29SKIN-' + btoa(unescape(encodeURIComponent(json)));
}

/**
 * Decodes either a T29SKIN-... share code or raw JSON string into a validated ThemeManifest.
 */
export function decodeThemeShareCode(
  input: string,
  fallback: ThemeManifest
): { ok: true; theme: ThemeManifest; warnings: string[] } | { ok: false; error: string } {
  const trimmed = input.trim();
  try {
    const rawJson = trimmed.startsWith('T29SKIN-')
      ? decodeURIComponent(escape(atob(trimmed.slice('T29SKIN-'.length))))
      : trimmed;
    const parsed = JSON.parse(rawJson);
    return sanitizeThemeManifest(parsed, fallback);
  } catch {
    return { ok: false, error: 'Invalid skin code or JSON.' };
  }
}
