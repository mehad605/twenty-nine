export interface VoiceState {
  readonly allowedByHost: boolean;
  readonly micEnabled: boolean;
  readonly masterMuted: boolean;
  readonly mutedPeers: readonly string[];
  readonly speakingPeers: readonly string[];
  readonly localSpeaking: boolean;
  readonly lowBandwidthMode: boolean;
  readonly error: string | null;
}

/**
 * Isolated WebRTC Voice Manager tuned for Android WebView, Web, and 2G connections.
 * - Microphone is OFF by default; getUserMedia is requested ONLY when the user toggles mic ON.
 * - Requests ultra-low-bandwidth mono 16kHz audio with echoCancellation & noiseSuppression.
 * - Resumes suspended AudioContext and unlocks remote <audio> playback on user gesture.
 * - Attaches hidden <audio> elements to DOM so mobile browsers/WebViews never GC active streams.
 * - Any permission denial, audio device failure, or WebAudio error is caught and reported cleanly
 *   so voice failures NEVER interrupt gameplay.
 */
export class VoiceManager {
  private allowedByHost = true;
  private micEnabled = false;
  private masterMuted = false;
  private lowBandwidthMode = true;
  private mutedPeers = new Set<string>();
  private speakingPeers = new Set<string>();
  private localSpeaking = false;
  private error: string | null = null;

  private localStream: MediaStream | null = null;
  private audioElements = new Map<string, HTMLAudioElement>();
  private audioContainer: HTMLDivElement | null = null;
  private audioCtx: AudioContext | null = null;
  private analysers = new Map<string, { analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> }>();
  private meterTimer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(state: VoiceState) => void>();
  private onLocalStreamCb: ((stream: MediaStream | null) => void) | null = null;

  constructor(onLocalStream?: (stream: MediaStream | null) => void) {
    this.onLocalStreamCb = onLocalStream ?? null;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      document.addEventListener('pointerdown', this.unlockPlayback, { passive: true });
    }
  }

  getState(): VoiceState {
    return {
      allowedByHost: this.allowedByHost,
      micEnabled: this.micEnabled,
      masterMuted: this.masterMuted,
      mutedPeers: [...this.mutedPeers],
      speakingPeers: [...this.speakingPeers],
      localSpeaking: this.localSpeaking,
      lowBandwidthMode: this.lowBandwidthMode,
      error: this.error
    };
  }

  subscribe(cb: (state: VoiceState) => void): () => void {
    this.listeners.add(cb);
    cb(this.getState());
    return () => this.listeners.delete(cb);
  }

  setAllowedByHost(allowed: boolean): void {
    this.allowedByHost = allowed;
    if (!allowed) {
      this.disableMic();
      this.setMasterMuted(true);
    }
    this.emit();
  }

  async toggleMic(): Promise<void> {
    this.unlockPlayback();
    if (!this.allowedByHost) {
      this.error = 'Voice chat is disabled by the host for this table.';
      this.emit();
      return;
    }
    if (this.micEnabled) {
      this.disableMic();
      return;
    }
    try {
      this.error = null;
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone API is unavailable in this browser context.');
      }
      // 2G-friendly mono 16kHz voice constraints with fallback to basic audio:true
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
      this.localStream = stream;
      this.micEnabled = true;
      this.attachAnalyser('__local__', stream);
      this.onLocalStreamCb?.(stream);
      this.startMetering();
      this.emit();
    } catch (err) {
      this.micEnabled = false;
      this.error =
        err instanceof Error
          ? `Mic unavailable: ${err.message}`
          : 'Microphone permission denied.';
      this.emit();
    }
  }

  disableMic(): void {
    if (this.localStream) {
      for (const t of this.localStream.getTracks()) t.stop();
      this.localStream = null;
    }
    this.analysers.delete('__local__');
    this.micEnabled = false;
    this.localSpeaking = false;
    this.onLocalStreamCb?.(null);
    this.emit();
  }

  setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    for (const [peerId, audio] of this.audioElements.entries()) {
      audio.muted = muted || this.mutedPeers.has(peerId);
    }
    this.emit();
  }

  toggleMasterMute(): void {
    this.unlockPlayback();
    this.setMasterMuted(!this.masterMuted);
  }

  togglePeerMute(peerId: string): void {
    this.unlockPlayback();
    if (this.mutedPeers.has(peerId)) {
      this.mutedPeers.delete(peerId);
    } else {
      this.mutedPeers.add(peerId);
    }
    const audio = this.audioElements.get(peerId);
    if (audio) {
      audio.muted = this.masterMuted || this.mutedPeers.has(peerId);
    }
    this.emit();
  }

  attachRemoteStream(peerId: string, stream: MediaStream): void {
    try {
      let audio = this.audioElements.get(peerId);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.setAttribute('playsinline', 'true');
        audio.style.display = 'none';
        this.ensureAudioContainer()?.appendChild(audio);
        this.audioElements.set(peerId, audio);
      }
      audio.srcObject = stream;
      audio.muted = !this.allowedByHost || this.masterMuted || this.mutedPeers.has(peerId);
      void audio.play().catch(() => {
        // Will auto-retry on next pointerdown via unlockPlayback
      });
      this.attachAnalyser(peerId, stream);
      this.startMetering();
    } catch {
      // Never throw into gameplay
    }
  }

  removeRemoteStream(peerId: string): void {
    const audio = this.audioElements.get(peerId);
    if (audio) {
      audio.srcObject = null;
      audio.remove();
      this.audioElements.delete(peerId);
    }
    this.analysers.delete(peerId);
    this.speakingPeers.delete(peerId);
    this.emit();
  }

  destroy(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      document.removeEventListener('pointerdown', this.unlockPlayback);
    }
    if (this.meterTimer) clearInterval(this.meterTimer);
    this.meterTimer = null;
    this.disableMic();
    for (const audio of this.audioElements.values()) {
      audio.srcObject = null;
      audio.remove();
    }
    this.audioElements.clear();
    this.audioContainer?.remove();
    this.audioContainer = null;
    this.analysers.clear();
    void this.audioCtx?.close().catch(() => {});
    this.audioCtx = null;
    this.listeners.clear();
  }

  private ensureAudioContainer(): HTMLDivElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.audioContainer) {
      const div = document.createElement('div');
      div.setAttribute('aria-hidden', 'true');
      div.style.display = 'none';
      document.body.appendChild(div);
      this.audioContainer = div;
    }
    return this.audioContainer;
  }

  private unlockPlayback = (): void => {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    for (const audio of this.audioElements.values()) {
      if (audio.paused && audio.srcObject) {
        void audio.play().catch(() => {});
      }
    }
  };

  private handleVisibilityChange = (): void => {
    // Mute local mic track while app is backgrounded so pocket noise doesn't leak
    if (this.localStream) {
      const hidden = document.visibilityState === 'hidden';
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !hidden && this.micEnabled;
      }
    }
  };

  private attachAnalyser(key: string, stream: MediaStream): void {
    try {
      if (!this.audioCtx) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
      const source = this.audioCtx.createMediaStreamSource(stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      this.analysers.set(key, { analyser, data: new Uint8Array(analyser.frequencyBinCount) });
    } catch {
      // Ignore WebAudio errors
    }
  }

  private startMetering(): void {
    if (this.meterTimer) return;
    this.meterTimer = setInterval(() => {
      let changed = false;
      for (const [key, { analyser, data }] of this.analysers.entries()) {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i]!;
        const avg = sum / data.length;
        const speaking = avg > 16;
        if (key === '__local__') {
          if (this.localSpeaking !== speaking) {
            this.localSpeaking = speaking;
            changed = true;
          }
        } else {
          const had = this.speakingPeers.has(key);
          if (speaking && !had) {
            this.speakingPeers.add(key);
            changed = true;
          } else if (!speaking && had) {
            this.speakingPeers.delete(key);
            changed = true;
          }
        }
      }
      if (changed) this.emit();
    }, 220);
  }

  private emit(): void {
    const snap = this.getState();
    for (const cb of this.listeners) cb(snap);
  }
}
