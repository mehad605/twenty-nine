let ctx: AudioContext | null = null;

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

/** Soft Zen wooden/paper card toss sound */
export function playCardToss(baseHz = 220, enabled = true): void {
  if (!enabled) return;
  const audio = ensureCtx();
  if (!audio) return;
  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.45, now + 0.065);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } catch {
    // Ignore
  }
}

/** Warm pentatonic two-note chime when a trick is won */
export function playTrickWin(baseHz = 587, enabled = true): void {
  if (!enabled) return;
  const audio = ensureCtx();
  if (!audio) return;
  try {
    const now = audio.currentTime;
    const notes = [baseHz, baseHz * 1.25];
    notes.forEach((freq, idx) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);
      gain.gain.setValueAtTime(0.001, now + idx * 0.085);
      gain.gain.linearRampToValueAtTime(0.065, now + idx * 0.085 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.28);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.3);
    });
  } catch {
    // Ignore
  }
}

/** Serene singing-bowl harmonic swell when trump is revealed or Pair declared */
export function playTrumpReveal(baseHz = 392, enabled = true): void {
  if (!enabled) return;
  const audio = ensureCtx();
  if (!audio) return;
  try {
    const now = audio.currentTime;
    [baseHz, baseHz * 1.5].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.06 : 0.025, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  } catch {
    // Ignore
  }
}

/** Subtle wooden tap for bids/buttons */
export function playBidTap(enabled = true): void {
  playCardToss(310, enabled);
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
