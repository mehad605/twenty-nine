/**
 * Authentic playing-card foley sound effects (CC0 Public Domain: Freesound CC0 riffle+bridge & deal flicks + Kenney Casino Audio).
 * Strictly real card/table foley SFX — ZERO music or melodies.
 * Preloaded into WebAudio AudioBuffers for instant zero-latency playback offline on Web & Android.
 */

type SfxKey = 'shuffle' | 'fan' | 'deal1' | 'deal2' | 'place' | 'sweep';

const SFX_FILES: Record<SfxKey, string> = {
  shuffle: 'sfx/card-shuffle.mp3',
  fan: 'sfx/card-fan.mp3',
  deal1: 'sfx/card-deal-1.mp3',
  deal2: 'sfx/card-deal-2.mp3',
  place: 'sfx/card-place.mp3',
  sweep: 'sfx/card-sweep.mp3'
};

let ctx: AudioContext | null = null;
const decodedBuffers = new Map<SfxKey, AudioBuffer>();
const inflightLoads = new Map<SfxKey, Promise<AudioBuffer | null>>();

function getBaseUrl(): string {
  try {
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL;
    if (base) return base.endsWith('/') ? base : `${base}/`;
  } catch {
    // ignore
  }
  return './';
}

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const C =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

async function loadSfxBuffer(key: SfxKey, audio: AudioContext): Promise<AudioBuffer | null> {
  const cached = decodedBuffers.get(key);
  if (cached) return cached;
  const existing = inflightLoads.get(key);
  if (existing) return existing;

  const url = `${getBaseUrl()}${SFX_FILES[key]}`;
  const promise = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((arr) => (arr ? audio.decodeAudioData(arr.slice(0)) : null))
    .then((buf) => {
      if (buf) decodedBuffers.set(key, buf);
      return buf;
    })
    .catch(() => null);

  inflightLoads.set(key, promise);
  return promise;
}

/** Pre-warm all real card foley samples on first user interaction */
export function preloadCardSfx(): void {
  const audio = ensureCtx();
  if (!audio) return;
  for (const key of Object.keys(SFX_FILES) as SfxKey[]) {
    void loadSfxBuffer(key, audio);
  }
}

function playSample(key: SfxKey, volume = 0.72, playbackRate = 1.0, enabled = true): void {
  if (!enabled) return;
  const audio = ensureCtx();
  if (!audio) return;

  const startBuf = (buf: AudioBuffer | null) => {
    if (!buf) return;
    try {
      const src = audio.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(playbackRate, audio.currentTime);
      const gain = audio.createGain();
      gain.gain.setValueAtTime(volume, audio.currentTime);
      src.connect(gain);
      gain.connect(audio.destination);
      src.start(0);
    } catch {
      // Ignore
    }
  };

  const cached = decodedBuffers.get(key);
  if (cached) {
    startBuf(cached);
  } else {
    void loadSfxBuffer(key, audio).then(startBuf);
  }
}

/** Authentic studio-recorded riffle shuffle sound */
export function playRiffleShuffle(enabled = true, playbackRate = 1.0): void {
  preloadCardSfx();
  playSample('shuffle', 0.85, playbackRate, enabled);
}

/** Backwards-compatible alias for ShuffleDeck */
export function playRiffleTick(stepIndex = 0, enabled = true): void {
  if (stepIndex === 0) {
    playRiffleShuffle(enabled);
  }
}

/** Authentic alternating cardstock flicks when dealing cards out (subtle pitch/gain jitter for organic feel) */
export function playCardDeal(stepIndex = 0, enabled = true): void {
  const key: SfxKey = stepIndex % 2 === 0 ? 'deal1' : 'deal2';
  const jitter = ((stepIndex * 7) % 5 - 2) * 0.02; // -4%..+4%
  const rate = 1.0 + jitter;
  const vol = 0.56 + (stepIndex % 2 === 0 ? 0.03 : -0.03);
  playSample(key, vol, rate, enabled);
}

/** Authentic crisp playing card placement snap onto the table */
export function playCardToss(_baseHz = 220, enabled = true): void {
  const rate = 0.96 + Math.random() * 0.08;
  playSample('place', 0.75, rate, enabled);
}

/** Authentic card-sweep gather sound when a trick is won */
export function playTrickWin(_baseHz = 587, enabled = true): void {
  playSample('sweep', 0.78, 1.0, enabled);
}

/** Authentic crisp card-fan flip sound when trump is revealed or Pair declared */
export function playTrumpReveal(_baseHz = 392, enabled = true): void {
  playSample('fan', 0.82, 1.02, enabled);
}

/** Crisp light card tap for bids & controls */
export function playBidTap(enabled = true): void {
  playSample('place', 0.42, 1.22, enabled);
}

export function triggerHaptic(ms = 14, enabled = true): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore
  }
}
