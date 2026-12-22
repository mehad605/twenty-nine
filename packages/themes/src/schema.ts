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

export interface ThemeManifest {
  readonly id: string;
  readonly name: string;
  readonly nameBn: string;
  readonly version: string;
  readonly author: string;
  readonly license: string;
  readonly description: string;
  readonly cardBackStyle: 'lattice' | 'geometric' | 'nordic';
  readonly fontDisplay: string;
  readonly fontBody: string;
  readonly colors: ThemeColors;
  readonly sounds?: {
    cardPlayHz?: number;
    trickWinHz?: number;
    trumpRevealHz?: number;
  };
}

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/;
const SAFE_FONT_RE = /^[a-zA-Z0-9\s,'"-]+$/;
const SAFE_ID_RE = /^[a-z0-9][a-z0-9-_]{1,39}$/;

function isSafeColor(val: unknown): val is string {
  return typeof val === 'string' && SAFE_COLOR_RE.test(val.trim());
}

function isSafeString(val: unknown, maxLen = 120): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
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

  const backStyle =
    obj.cardBackStyle === 'lattice' ||
    obj.cardBackStyle === 'geometric' ||
    obj.cardBackStyle === 'nordic'
      ? obj.cardBackStyle
      : fallback.cardBackStyle;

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
      cardBackStyle: backStyle,
      fontDisplay,
      fontBody,
      colors: mergedColors
    }
  };
}
