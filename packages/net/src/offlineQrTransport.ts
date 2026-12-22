import { parseWireMessage, type WireMessage } from '@twenty9/protocol';
import type { GameTransport, TransportDiagnostics } from './transport.js';

interface CompactSignal {
  t: 'o' | 'a';
  s: string; // raw SDP
}

function encodeSignal(sig: CompactSignal): string {
  const json = JSON.stringify(sig);
  return 'T29-' + btoa(unescape(encodeURIComponent(json)));
}

function decodeSignal(code: string): CompactSignal | null {
  try {
    const trimmed = code.trim();
    const raw = trimmed.startsWith('T29-') ? trimmed.slice(4) : trimmed;
    const json = decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(json) as Partial<CompactSignal>;
    if ((parsed.t === 'o' || parsed.t === 'a') && typeof parsed.s === 'string') {
      return { t: parsed.t, s: parsed.s };
    }
    return null;
  } catch {
    return null;
  }
}

function waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 2500): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', onChange);
        resolve();
      }
    };
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

/**
 * Offline Zero-Internet WebRTC Transport using host ICE candidates only (iceServers: []).
 * Works on the same Wi-Fi or mobile hotspot with mobile data OFF.
 * Exposes compact text codes (T29-...) that can be either scanned as QR codes OR pasted/typed on laptops.
 */
export class OfflineQrTransport implements GameTransport {
  readonly kind = 'offline-qr' as const;
  readonly roomCode = 'OFFLINE-LAN';

  private peers = new Map<string, { pc: RTCPeerConnection; dc: RTCDataChannel | null }>();
  private messageCbs = new Set<(peerId: string, msg: WireMessage) => void>();
  private joinCbs = new Set<(peerId: string) => void>();
  private leaveCbs = new Set<(peerId: string) => void>();
  private streamCbs = new Set<(stream: MediaStream, peerId: string) => void>();
  private nextPeerSeq = 1;
  private lastIceState = 'new';

  /**
   * Host calls this for each joining guest to produce an Offer code (for QR or copy-paste).
   */
  async createOfferForGuest(): Promise<{ peerId: string; offerCode: string }> {
    const peerId = `qr_peer_${this.nextPeerSeq++}`;
    const pc = new RTCPeerConnection({ iceServers: [] });
    const dc = pc.createDataChannel('twenty9-game', { ordered: true });
    this.wirePeer(peerId, pc, dc);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceGathering(pc);

    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create local WebRTC offer');
    return { peerId, offerCode: encodeSignal({ t: 'o', s: local.sdp }) };
  }

  /**
   * Host calls this after scanning or pasting the guest's Answer code.
   */
  async acceptAnswerFromGuest(peerId: string, answerCode: string): Promise<void> {
    const entry = this.peers.get(peerId);
    if (!entry) throw new Error('Unknown pending guest');
    const sig = decodeSignal(answerCode);
    if (!sig || sig.t !== 'a') {
      throw new Error('Invalid answer code. Make sure you copied or scanned the full T29-... answer.');
    }
    await entry.pc.setRemoteDescription({ type: 'answer', sdp: sig.s });
  }

  /**
   * Guest calls this after scanning or pasting the host's Offer code.
   * Returns an Answer code for the host to scan or paste back.
   */
  async acceptOfferFromHost(offerCode: string): Promise<{ peerId: string; answerCode: string }> {
    const sig = decodeSignal(offerCode);
    if (!sig || sig.t !== 'o') {
      throw new Error('Invalid offer code. Make sure you copied or scanned the full T29-... offer.');
    }
    const peerId = 'qr_host';
    const pc = new RTCPeerConnection({ iceServers: [] });
    this.peers.set(peerId, { pc, dc: null });

    pc.ondatachannel = (ev) => {
      this.wirePeer(peerId, pc, ev.channel);
    };
    pc.ontrack = (ev) => {
      if (ev.streams[0]) {
        for (const cb of this.streamCbs) cb(ev.streams[0], peerId);
      }
    };

    await pc.setRemoteDescription({ type: 'offer', sdp: sig.s });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForIceGathering(pc);

    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create local WebRTC answer');
    return { peerId, answerCode: encodeSignal({ t: 'a', s: local.sdp }) };
  }

  addAudioStream(stream: MediaStream): void {
    for (const { pc } of this.peers.values()) {
      for (const track of stream.getTracks()) {
        try {
          pc.addTrack(track, stream);
        } catch {
          // Ignore duplicate track
        }
      }
    }
  }

  onPeerStream(cb: (stream: MediaStream, peerId: string) => void): () => void {
    this.streamCbs.add(cb);
    return () => this.streamCbs.delete(cb);
  }

  sendToPeer(peerId: string, msg: WireMessage): void {
    const entry = this.peers.get(peerId);
    if (entry?.dc && entry.dc.readyState === 'open') {
      entry.dc.send(JSON.stringify(msg));
    }
  }

  broadcast(msg: WireMessage): void {
    const payload = JSON.stringify(msg);
    for (const entry of this.peers.values()) {
      if (entry.dc && entry.dc.readyState === 'open') {
        entry.dc.send(payload);
      }
    }
  }

  onMessage(cb: (peerId: string, msg: WireMessage) => void): () => void {
    this.messageCbs.add(cb);
    return () => this.messageCbs.delete(cb);
  }

  onPeerJoin(cb: (peerId: string) => void): () => void {
    this.joinCbs.add(cb);
    return () => this.joinCbs.delete(cb);
  }

  onPeerLeave(cb: (peerId: string) => void): () => void {
    this.leaveCbs.add(cb);
    return () => this.leaveCbs.delete(cb);
  }

  getDiagnostics(): TransportDiagnostics {
    return {
      kind: 'offline-qr',
      activeStrategy: 'webrtc-host-candidates-only',
      iceState: this.lastIceState,
      failureHint:
        this.lastIceState === 'failed'
          ? 'Local P2P failed. Ensure both devices are on the same Wi-Fi/hotspot and AP/Client Isolation is disabled.'
          : undefined
    };
  }

  destroy(): void {
    for (const { pc, dc } of this.peers.values()) {
      try {
        dc?.close();
        pc.close();
      } catch {
        // Ignore
      }
    }
    this.peers.clear();
    this.messageCbs.clear();
    this.joinCbs.clear();
    this.leaveCbs.clear();
    this.streamCbs.clear();
  }

  private wirePeer(peerId: string, pc: RTCPeerConnection, dc: RTCDataChannel): void {
    this.peers.set(peerId, { pc, dc });

    pc.oniceconnectionstatechange = () => {
      this.lastIceState = pc.iceConnectionState;
      if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
        for (const cb of this.leaveCbs) cb(peerId);
      }
    };

    pc.ontrack = (ev) => {
      if (ev.streams[0]) {
        for (const cb of this.streamCbs) cb(ev.streams[0], peerId);
      }
    };

    dc.onopen = () => {
      for (const cb of this.joinCbs) cb(peerId);
    };

    dc.onclose = () => {
      for (const cb of this.leaveCbs) cb(peerId);
    };

    dc.onmessage = (ev) => {
      try {
        const parsed = parseWireMessage(JSON.parse(String(ev.data)));
        if (!parsed) return;
        for (const cb of this.messageCbs) cb(peerId, parsed);
      } catch {
        // Ignore malformed payloads
      }
    };
  }
}
