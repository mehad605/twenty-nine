import { useEffect, useRef } from 'preact/hooks';
import {
  DEFAULT_THEME,
  isLightHexColor,
  type CardStyleId,
  type ThemeManifest
} from '@twenty9/themes';
import { playRiffleShuffle } from '../audioFx.js';

export interface ShuffleDeckProps {
  soundOn: boolean;
  theme?: ThemeManifest;
  cardStyle?: CardStyleId;
  onComplete?: () => void;
}

export type RifflePhase = 'stack' | 'split' | 'riffle' | 'bridge' | 'waterfall' | 'square';

/** Authentic 32-card Twenty-Nine (29) deck: 16 left packet + 16 right packet */
export const RIFFLE_CARD_COUNT = 32;

/** Total opening riffle shuffle duration in ms (synced 1:1 with card-shuffle.mp3 riffle + bridge + waterfall) */
export const RIFFLE_DURATION_MS = 1820;

/** Reduced-motion fallback duration in ms */
export const RIFFLE_REDUCED_DURATION_MS = 420;

/** Timestamp (ms) when real playing-card riffle+bridge foley SFX fires (aligns riffle 360-920ms, bridge 920-1180ms, waterfall 1180-1700ms) */
export const RIFFLE_SFX_OFFSET_MS = 360;

const LOGICAL_W = 360;
const LOGICAL_H = 230;
const CENTER_X = LOGICAL_W / 2;
const BASE_Y = 164;
const CARD_W = 104;
const CARD_D = 54;
const STACK_STEP = 1.05;
const EDGE_THICK = 2.1;
const SLICE_COUNT = 10;

const SPLIT_X = 63;
const RIFFLE_X = 55;
const OVERLAP_X = 33;
const BRIDGE_X = 27;
const BRIDGE_LIFT = 48;
const BRIDGE_SPAN = BRIDGE_X + CARD_W * 0.5;

export interface CardPose {
  index: number;
  isLeft: boolean;
  x: number;
  y: number;
  innerCurl: number;
  bridgeAmount: number;
  rot: number;
  drawOrder: number;
  shade: number;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t);

/** Returns the active choreography phase at elapsed milliseconds `tMs`. */
export function getRifflePhase(tMs: number): RifflePhase {
  if (tMs < 90) return 'stack';
  if (tMs < 360) return 'split';
  if (tMs < 920) return 'riffle';
  if (tMs < 1180) return 'bridge';
  if (tMs < 1620) return 'waterfall';
  return 'square';
}

/**
 * Computes the deterministic 3D-projected pose of card `i` (0..31) at elapsed time `tMs`.
 * Faithfully models the 5-phase tabletop riffle shuffle:
 * 1. Stacked deck -> 2. Clean horizontal cut split -> 3. Inner-edge curl & alternating L/R interleave
 * -> 4. Convex rainbow bridge arch -> 5. Bottom-up waterfall cascade & crisp square-up.
 */
export function computeCardPose(i: number, tMs: number): CardPose {
  const isLeft = i % 2 === 0;
  const side = isLeft ? -1 : 1;
  const halfIdx = Math.floor(i / 2); // 0..15 within its packet
  const halfFrac = halfIdx / 15;
  const initialStackIdx = isLeft ? halfIdx : 16 + halfIdx;

  // Phase 1: Stacked deck at center (0..90ms)
  if (tMs < 90) {
    return {
      index: i,
      isLeft,
      x: 0,
      y: initialStackIdx * STACK_STEP,
      innerCurl: 0,
      bridgeAmount: 0,
      rot: 0,
      drawOrder: initialStackIdx,
      shade: 0
    };
  }

  // Phase 2: Clean horizontal cut split (90..360ms)
  if (tMs < 360) {
    const p = easeInOutCubic(clamp01((tMs - 90) / 270));
    const liftArc = !isLeft ? Math.sin(p * Math.PI) * 16 : 0;
    const x = lerp(0, side * SPLIT_X, p);
    const y = lerp(initialStackIdx * STACK_STEP, halfIdx * STACK_STEP, p) + liftArc;
    const rot = side * Math.sin(p * Math.PI) * 0.035;
    return {
      index: i,
      isLeft,
      x,
      y,
      innerCurl: 0,
      bridgeAmount: 0,
      rot,
      drawOrder: initialStackIdx,
      shade: 0
    };
  }

  // Phase 3: Riffle flex & alternating L-R-L-R interleave cascade (360..920ms)
  if (tMs < 920) {
    const prep = easeOutCubic(clamp01((tMs - 360) / 100));
    const readyX = lerp(side * SPLIT_X, side * RIFFLE_X, prep);
    const curlMax = 15 + halfFrac * 19;

    // Slight organic micro-jitter so interleave feels hand-riffled rather than robotic
    const microJitter = ((i * 7) % 3) * 3.5;
    const releaseStart = 420 + i * 11.2 + microJitter;
    const releaseDur = 135;
    const rel = clamp01((tMs - releaseStart) / releaseDur);

    if (rel <= 0) {
      // Waiting in curled packet; inner edge flexes up
      return {
        index: i,
        isLeft,
        x: readyX,
        y: halfIdx * STACK_STEP,
        innerCurl: prep * curlMax,
        bridgeAmount: 0,
        rot: side * prep * -0.025,
        drawOrder: i,
        shade: 0.04 * prep
      };
    }

    const eRel = easeInOutCubic(rel);
    const flickArc = Math.sin(rel * Math.PI) * (10 + halfFrac * 7);
    const x = lerp(readyX, side * OVERLAP_X, eRel);
    const y = lerp(halfIdx * STACK_STEP, i * STACK_STEP, eRel) + flickArc;
    const innerCurl = (1 - easeOutQuad(rel)) * curlMax;
    const rot = side * (1 - eRel) * -0.025;

    return {
      index: i,
      isLeft,
      x,
      y,
      innerCurl,
      bridgeAmount: 0,
      rot,
      drawOrder: i,
      shade: (1 - eRel) * 0.06
    };
  }

  // Phase 4: Interleaved push & convex rainbow bridge lift (920..1180ms)
  if (tMs < 1180) {
    const p = easeInOutCubic(clamp01((tMs - 920) / 260));
    const x = lerp(side * OVERLAP_X, side * BRIDGE_X, p);
    const y = lerp(i * STACK_STEP, i * STACK_STEP * 0.72 + 4, p);
    return {
      index: i,
      isLeft,
      x,
      y,
      innerCurl: 0,
      bridgeAmount: p,
      rot: 0,
      drawOrder: i,
      shade: p * 0.08
    };
  }

  // Phase 5: Bottom-up waterfall cascade / snap-back (1180..1620ms)
  if (tMs < 1620) {
    const dropStart = 1180 + i * 10.2;
    const dropDur = 115;
    const d = clamp01((tMs - dropStart) / dropDur);

    if (d <= 0) {
      // Still arched in the bridge above the growing center stack
      return {
        index: i,
        isLeft,
        x: side * BRIDGE_X,
        y: i * STACK_STEP * 0.72 + 4,
        innerCurl: 0,
        bridgeAmount: 1,
        rot: 0,
        drawOrder: i,
        shade: 0.08
      };
    }

    const eSlide = easeInOutCubic(d);
    const eFlat = easeOutCubic(d);
    const snapDip = Math.sin(d * Math.PI) * 3.5;
    return {
      index: i,
      isLeft,
      x: lerp(side * BRIDGE_X, 0, eSlide),
      y: lerp(i * STACK_STEP * 0.72 + 4, i * STACK_STEP, eFlat) + snapDip,
      innerCurl: 0,
      bridgeAmount: 1 - eFlat,
      rot: 0,
      drawOrder: i,
      shade: (1 - eFlat) * 0.08
    };
  }

  // Phase 6: Crisp square-up settle (1620..1820ms)
  const settle = clamp01((tMs - 1620) / 140);
  const microBounce = Math.sin(settle * Math.PI) * 1.6;
  return {
    index: i,
    isLeft,
    x: 0,
    y: i * STACK_STEP + microBounce,
    innerCurl: 0,
    bridgeAmount: 0,
    rot: 0,
    drawOrder: i,
    shade: 0
  };
}

interface PaletteTokens {
  styleId: CardStyleId;
  backBg: string;
  backPattern: string;
  backAccent: string;
  accent: string;
  cardFace: string;
  cardBorder: string;
  isLightCard: boolean;
}

function resolvePalette(theme?: ThemeManifest, cardStyle?: CardStyleId): PaletteTokens {
  const t = theme ?? DEFAULT_THEME;
  const styleId: CardStyleId = cardStyle ?? t.cardStyle ?? t.styleVariant ?? 'arcade-pop';
  let backBg = t.colors.cardBackBg;
  let backPattern = t.colors.cardBackPattern;
  let backAccent = t.colors.cardBackAccent;
  let accent = t.colors.accent;
  let cardFace = t.colors.cardFace;
  let cardBorder = t.colors.cardBorder;

  if (!theme && typeof window !== 'undefined' && typeof document !== 'undefined') {
    const cs = getComputedStyle(document.documentElement);
    backBg = cs.getPropertyValue('--t-card-back-bg').trim() || backBg;
    backPattern = cs.getPropertyValue('--t-card-back-pattern').trim() || backPattern;
    backAccent = cs.getPropertyValue('--t-card-back-accent').trim() || backAccent;
    accent = cs.getPropertyValue('--t-accent').trim() || accent;
    cardFace = cs.getPropertyValue('--t-card-face').trim() || cardFace;
    cardBorder = cs.getPropertyValue('--t-card-border').trim() || cardBorder;
  }

  return {
    styleId,
    backBg,
    backPattern,
    backAccent,
    accent,
    cardFace,
    cardBorder,
    isLightCard: isLightHexColor(cardFace)
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Pre-bakes a crisp, theme-authentic horizontal playing-card back onto an offscreen canvas
 * once per mount (zero per-frame pattern overhead).
 */
function bakeCardBackTexture(palette: PaletteTokens): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = 208;
  const h = 112;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  // Outer card rim (crisp cardstock white/ivory or dark synthwave rim)
  const rimColor = palette.styleId === 'synthwave' ? '#120E26' : palette.cardFace;
  drawRoundedRectPath(ctx, 1, 1, w - 2, h - 2, 12);
  ctx.fillStyle = rimColor;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = palette.backAccent;
  ctx.stroke();

  // Inner back panel
  const pad = 7;
  ctx.save();
  drawRoundedRectPath(ctx, pad, pad, w - pad * 2, h - pad * 2, 8);
  ctx.fillStyle = palette.backBg;
  ctx.fill();
  ctx.clip();

  // Theme-specific card back pattern
  if (palette.styleId === 'arcade-pop') {
    // Bold Arcade Pop 29 golden diagonal stripes + dark ink double border + 29 emblem
    ctx.strokeStyle = palette.backPattern;
    ctx.lineWidth = 7;
    for (let x = -h; x < w + h; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }
    // Subtle dark ink micro-outline on inner frame
    drawRoundedRectPath(ctx, pad + 3, pad + 3, w - (pad + 3) * 2, h - (pad + 3) * 2, 6);
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.backAccent;
    ctx.stroke();
  } else if (palette.styleId === 'synthwave') {
    // Cybernetic cyan/magenta neon diamond grid
    ctx.strokeStyle = palette.backPattern;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.6;
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + h, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawRoundedRectPath(ctx, pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2, 5);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = palette.backAccent;
    ctx.stroke();
  } else if (palette.styleId === 'horology-brass') {
    // Guilloché watchmaker crosshatch + brushed brass double hairline
    ctx.strokeStyle = palette.backPattern;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    for (let x = -h; x < w + h; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + h, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawRoundedRectPath(ctx, pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2, 5);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = palette.backAccent;
    ctx.stroke();
  } else if (palette.styleId === 'monsoon') {
    // Botanical woven lattice + warm gold courtyard frame
    ctx.strokeStyle = palette.backPattern;
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + h, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    drawRoundedRectPath(ctx, pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2, 5);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = palette.backAccent;
    ctx.stroke();
  } else {
    // Risograph Zine 29: punchy crimson overprint stripes + bold black frame
    ctx.strokeStyle = palette.backPattern;
    ctx.lineWidth = 6;
    for (let x = -h; x < w + h; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }
    drawRoundedRectPath(ctx, pad + 3, pad + 3, w - (pad + 3) * 2, h - (pad + 3) * 2, 4);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#17130F';
    ctx.stroke();
  }

  // Center Twenty-Nine ("29") medallion emblem
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 29, 21, 0, 0, Math.PI * 2);
  ctx.fillStyle =
    palette.styleId === 'arcade-pop'
      ? '#15192B'
      : palette.styleId === 'risograph'
        ? '#17130F'
        : palette.backBg;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle =
    palette.styleId === 'arcade-pop'
      ? '#FFD13B'
      : palette.styleId === 'risograph'
        ? '#FFD45E'
        : palette.backAccent;
  ctx.stroke();

  ctx.fillStyle =
    palette.styleId === 'arcade-pop'
      ? '#FFD13B'
      : palette.styleId === 'risograph'
        ? '#FFD45E'
        : palette.backAccent;
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('29', 0, 1);
  ctx.restore();

  ctx.restore();
  return off;
}

interface ProjectedPoint {
  tx: number;
  ty: number;
  bx: number;
  by: number;
}

function sampleCardCurve(pose: CardPose, u: number): ProjectedPoint {
  const localX = u * CARD_W;
  const cosR = Math.cos(pose.rot);
  const sinR = Math.sin(pose.rot);

  // Inner-edge upward flex during riffle interleave
  const curlFrac = pose.isLeft ? u + 0.5 : 0.5 - u;
  const curlY = pose.innerCurl * (curlFrac * curlFrac * Math.sqrt(Math.max(0, curlFrac)));

  // Continuous convex rainbow bridge arch spanning both interleaved packets
  const wx = pose.x + localX * cosR;
  const normX = Math.max(-1, Math.min(1, wx / BRIDGE_SPAN));
  const archY = pose.bridgeAmount * BRIDGE_LIFT * (1 - normX * normX);

  const worldY = pose.y + localX * sinR + curlY + archY;

  const frontX = CENTER_X + wx;
  const frontY = BASE_Y - worldY + CARD_D * 0.5;
  const backX = frontX;
  const backY = BASE_Y - worldY - CARD_D * 0.5;

  return { tx: backX, ty: backY, bx: frontX, by: frontY };
}

function drawBentCard(
  ctx: CanvasRenderingContext2D,
  pose: CardPose,
  tex: HTMLCanvasElement,
  palette: PaletteTokens
) {
  const pts: ProjectedPoint[] = [];
  for (let s = 0; s <= SLICE_COUNT; s++) {
    const u = -0.5 + s / SLICE_COUNT;
    pts.push(sampleCardCurve(pose, u));
  }

  // 1. Crisp 3D cardstock front edge thickness (gives authentic thick-deck look)
  ctx.beginPath();
  ctx.moveTo(pts[0]!.bx, pts[0]!.by);
  for (let s = 1; s <= SLICE_COUNT; s++) {
    ctx.lineTo(pts[s]!.bx, pts[s]!.by);
  }
  for (let s = SLICE_COUNT; s >= 0; s--) {
    ctx.lineTo(pts[s]!.bx, pts[s]!.by + EDGE_THICK);
  }
  ctx.closePath();
  ctx.fillStyle = palette.styleId === 'synthwave' ? '#2A2152' : palette.cardFace;
  ctx.fill();
  ctx.strokeStyle =
    palette.styleId === 'synthwave'
      ? 'rgba(28, 232, 245, 0.5)'
      : 'rgba(15, 19, 34, 0.36)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Subtle dark underside shadow when arched in bridge/waterfall for hollow-tunnel depth
  if (pose.bridgeAmount > 0.12) {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.bx, pts[0]!.by + EDGE_THICK + 0.8);
    for (let s = 1; s <= SLICE_COUNT; s++) {
      ctx.lineTo(pts[s]!.bx, pts[s]!.by + EDGE_THICK + 0.8);
    }
    ctx.strokeStyle = `rgba(0, 0, 0, ${(0.24 * pose.bridgeAmount).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // 2. Textured bent card back rendered in perspective-mapped affine strips
  const sliceSrcW = tex.width / SLICE_COUNT;
  const texH = tex.height;

  for (let s = 0; s < SLICE_COUNT; s++) {
    const p0 = pts[s]!;
    const p1 = pts[s + 1]!;
    const a = p1.tx - p0.tx;
    const b = p1.ty - p0.ty;
    const c = p0.bx - p0.tx;
    const d = p0.by - p0.ty;
    const e = p0.tx;
    const f = p0.ty;

    ctx.save();
    ctx.transform(a, b, c, d, e, f);
    // Tiny overlap (+0.025) prevents hairline subpixel gaps between adjacent curved slices
    ctx.drawImage(
      tex,
      s * sliceSrcW,
      0,
      sliceSrcW,
      texH,
      0,
      0,
      1.025,
      1
    );

    // Subtle directional lighting along curved slope
    const slope = (p1.by - p0.by) / Math.max(1, Math.abs(p1.bx - p0.bx));
    const sheen = Math.max(-0.14, Math.min(0.14, -slope * 0.22));
    if (Math.abs(sheen) > 0.015) {
      ctx.fillStyle = sheen > 0 ? `rgba(255,255,255,${sheen.toFixed(3)})` : `rgba(0,0,0,${(-sheen).toFixed(3)})`;
      ctx.fillRect(0, 0, 1.025, 1);
    }
    ctx.restore();
  }
}

function drawTableShadow(
  ctx: CanvasRenderingContext2D,
  tMs: number,
  poses: readonly CardPose[]
) {
  let minX = Infinity;
  let maxX = -Infinity;
  let maxBridge = 0;
  for (const p of poses) {
    if (p.x - CARD_W * 0.5 < minX) minX = p.x - CARD_W * 0.5;
    if (p.x + CARD_W * 0.5 > maxX) maxX = p.x + CARD_W * 0.5;
    if (p.bridgeAmount > maxBridge) maxBridge = p.bridgeAmount;
  }

  const midX = CENTER_X + (minX + maxX) * 0.5;
  const rx = Math.max(56, (maxX - minX) * 0.52);
  const ry = 29 + maxBridge * 5;
  const shadowY = BASE_Y + CARD_D * 0.5 + 4;

  ctx.save();
  const grad = ctx.createRadialGradient(midX, shadowY, rx * 0.15, midX, shadowY, rx * 1.08);
  const alpha = tMs >= 1180 && tMs <= 1620 ? 0.42 : 0.34;
  grad.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
  grad.addColorStop(0.75, `rgba(0, 0, 0, ${(alpha * 0.48).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(midX, shadowY, rx * 1.08, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderRiffleFrame(
  ctx: CanvasRenderingContext2D,
  tMs: number,
  theme?: ThemeManifest,
  cardStyle?: CardStyleId,
  cachedTex?: HTMLCanvasElement | null
): void {
  const palette = resolvePalette(theme, cardStyle);
  const cardTex = cachedTex ?? bakeCardBackTexture(palette);
  if (!cardTex) return;

  const poses: CardPose[] = [];
  for (let i = 0; i < RIFFLE_CARD_COUNT; i++) {
    poses.push(computeCardPose(i, tMs));
  }
  poses.sort((a, b) => a.drawOrder - b.drawOrder);

  drawTableShadow(ctx, tMs, poses);

  for (const pose of poses) {
    drawBentCard(ctx, pose, cardTex, palette);
  }
}

/**
 * 60 FPS GPU-composited Tabletop Riffle Shuffle & Bridge Waterfall animation:
 * - Renders an authentic 32-card Twenty-Nine deck in 3/4 tabletop perspective.
 * - Theme-aware card backs (Arcade Pop 29, Synthwave, Horology Brass, Monsoon, Risograph).
 * - Synced with real playing-card foley SFX (`card-shuffle.mp3`, strictly zero music).
 */
export function ShuffleDeck({ soundOn, theme, cardStyle, onComplete }: ShuffleDeckProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const totalMs = reducedMotion ? RIFFLE_REDUCED_DURATION_MS : RIFFLE_DURATION_MS;
    const sfxOffset = reducedMotion ? 60 : RIFFLE_SFX_OFFSET_MS;

    const sfxTimer = setTimeout(() => {
      playRiffleShuffle(soundOn, reducedMotion ? 1.5 : 1.0);
    }, sfxOffset);

    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      onCompleteRef.current?.();
    };

    const fallbackDoneTimer = setTimeout(finish, totalMs + 60);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    if (!canvas || !ctx) {
      return () => {
        clearTimeout(sfxTimer);
        clearTimeout(fallbackDoneTimer);
      };
    }

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    canvas.width = Math.round(LOGICAL_W * dpr);
    canvas.height = Math.round(LOGICAL_H * dpr);

    const palette = resolvePalette(theme, cardStyle);
    const cardTex = bakeCardBackTexture(palette);
    if (!cardTex) {
      return () => {
        clearTimeout(sfxTimer);
        clearTimeout(fallbackDoneTimer);
      };
    }

    let rafId = 0;
    const startTs = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = now - startTs;
      const tMs = Math.min(elapsed, totalMs);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Gentle handoff fade-out in final 60ms into dealing wave
      const fadeStart = totalMs - 65;
      if (tMs > fadeStart) {
        ctx.globalAlpha = Math.max(0, 1 - (tMs - fadeStart) / 65);
      } else {
        ctx.globalAlpha = 1;
      }

      const sampleTime = reducedMotion ? 0 : tMs;
      renderRiffleFrame(ctx, sampleTime, theme, cardStyle, cardTex);

      ctx.globalAlpha = 1;

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(sfxTimer);
      clearTimeout(fallbackDoneTimer);
    };
  }, [soundOn, theme, cardStyle]);

  return (
    <div class="riffle-stage" aria-hidden="true">
      <canvas
        ref={canvasRef}
        class="riffle-canvas"
        width={LOGICAL_W}
        height={LOGICAL_H}
      />
    </div>
  );
}
