import { parseWireMessage, type WireMessage } from '@twenty9/protocol';
import type { GameTransport, TransportDiagnostics } from './transport.js';

export interface DiscoveredLanRoom {
  readonly serviceName: string;
  readonly hostName: string;
  readonly hostIp: string;
  readonly port: number;
  readonly roomCode: string;
}

interface NativeLanPlugin {
  startHost(opts: { roomCode: string; hostName: string }): Promise<{ port: number; hostIp: string }>;
  stopHost(): Promise<void>;
  startDiscovery(): Promise<void>;
  stopDiscovery(): Promise<void>;
  connectToHost(opts: { hostIp: string; port: number }): Promise<void>;
  disconnect(): Promise<void>;
  sendToPeer(opts: { peerId: string; payload: string }): Promise<void>;
  broadcast(opts: { payload: string }): Promise<void>;
  addListener(eventName: string, cb: (data: Record<string, unknown>) => void): Promise<{ remove: () => void }>;
}

function getNativeLanPlugin(): NativeLanPlugin | null {
  const cap = (globalThis as Record<string, unknown>).Capacitor as
    | { Plugins?: Record<string, unknown>; isNativePlatform?: () => boolean }
    | undefined;
  if (!cap?.isNativePlatform?.()) return null;
  const plugin = cap.Plugins?.LanTable as NativeLanPlugin | undefined;
  return plugin ?? null;
}

export function isNativeLanAvailable(): boolean {
  return getNativeLanPlugin() !== null;
}

/**
 * Offline Android LAN Transport using our custom Capacitor Kotlin plugin
 * (Android NsdManager mDNS discovery + local TCP/WebSocket framing).
 * Works on a Wi-Fi hotspot with mobile data OFF with automatic room discovery.
 */
export class NativeLanTransport implements GameTransport {
  readonly kind = 'offline-lan' as const;
  readonly roomCode: string;

  private readonly plugin: NativeLanPlugin;
  private readonly isHost: boolean;
  private connectedPeers = new Set<string>();
  private messageCbs = new Set<(peerId: string, msg: WireMessage) => void>();
  private joinCbs = new Set<(peerId: string) => void>();
  private leaveCbs = new Set<(peerId: string) => void>();
  private listenerHandles: { remove: () => void }[] = [];

  private constructor(plugin: NativeLanPlugin, roomCode: string, isHost: boolean) {
    this.plugin = plugin;
    this.roomCode = roomCode;
    this.isHost = isHost;
  }

  static async discoverRooms(
    onFound: (room: DiscoveredLanRoom) => void
  ): Promise<() => void> {
    const plugin = getNativeLanPlugin();
    if (!plugin) return () => {};
    const handle = await plugin.addListener('roomDiscovered', (data) => {
      onFound({
        serviceName: String(data.serviceName ?? ''),
        hostName: String(data.hostName ?? 'LAN Table'),
        hostIp: String(data.hostIp ?? ''),
        port: Number(data.port ?? 0),
        roomCode: String(data.roomCode ?? 'LAN')
      });
    });
    await plugin.startDiscovery();
    return () => {
      handle.remove();
      void plugin.stopDiscovery().catch(() => {});
    };
  }

  static async createHost(roomCode: string, hostName: string): Promise<NativeLanTransport> {
    const plugin = getNativeLanPlugin();
    if (!plugin) {
      throw new Error('Native Android LAN discovery is only available in the Android APK. Use Offline QR/Code mode in the browser.');
    }
    await plugin.startHost({ roomCode, hostName });
    const t = new NativeLanTransport(plugin, roomCode, true);
    await t.attachListeners();
    return t;
  }

  static async joinHost(room: DiscoveredLanRoom): Promise<NativeLanTransport> {
    const plugin = getNativeLanPlugin();
    if (!plugin) {
      throw new Error('Native Android LAN discovery is only available in the Android APK.');
    }
    const t = new NativeLanTransport(plugin, room.roomCode, false);
    await t.attachListeners();
    await plugin.connectToHost({ hostIp: room.hostIp, port: room.port });
    // Ensure lan_host is recorded even if native peerJoined fired before/during connectToHost resolution
    if (!t.connectedPeers.has('lan_host')) {
      t.connectedPeers.add('lan_host');
      for (const cb of t.joinCbs) cb('lan_host');
    }
    return t;
  }

  private async attachListeners(): Promise<void> {
    const hMsg = await this.plugin.addListener('peerMessage', (data) => {
      const peerId = String(data.peerId ?? 'lan_host');
      try {
        const parsed = parseWireMessage(JSON.parse(String(data.payload ?? '')));
        if (!parsed) return;
        for (const cb of this.messageCbs) cb(peerId, parsed);
      } catch {
        // Ignore malformed
      }
    });
    const hJoin = await this.plugin.addListener('peerJoined', (data) => {
      const peerId = String(data.peerId ?? 'lan_host');
      if (this.connectedPeers.has(peerId)) return;
      this.connectedPeers.add(peerId);
      for (const cb of this.joinCbs) cb(peerId);
    });
    const hLeave = await this.plugin.addListener('peerLeft', (data) => {
      const peerId = String(data.peerId ?? 'lan_host');
      this.connectedPeers.delete(peerId);
      for (const cb of this.leaveCbs) cb(peerId);
    });
    this.listenerHandles.push(hMsg, hJoin, hLeave);
  }

  sendToPeer(peerId: string, msg: WireMessage): void {
    void this.plugin.sendToPeer({ peerId, payload: JSON.stringify(msg) }).catch(() => {});
  }

  broadcast(msg: WireMessage): void {
    void this.plugin.broadcast({ payload: JSON.stringify(msg) }).catch(() => {});
  }

  onMessage(cb: (peerId: string, msg: WireMessage) => void): () => void {
    this.messageCbs.add(cb);
    return () => this.messageCbs.delete(cb);
  }

  onPeerJoin(cb: (peerId: string) => void): () => void {
    this.joinCbs.add(cb);
    // Replay already-connected peers so controllers constructed after joinHost() still trigger JOIN_REQUEST
    for (const peerId of this.connectedPeers) {
      queueMicrotask(() => {
        if (this.joinCbs.has(cb) && this.connectedPeers.has(peerId)) {
          cb(peerId);
        }
      });
    }
    return () => this.joinCbs.delete(cb);
  }

  onPeerLeave(cb: (peerId: string) => void): () => void {
    this.leaveCbs.add(cb);
    return () => this.leaveCbs.delete(cb);
  }

  getDiagnostics(): TransportDiagnostics {
    return {
      kind: 'offline-lan',
      activeStrategy: 'android-nsd-lan'
    };
  }

  destroy(): void {
    for (const h of this.listenerHandles) h.remove();
    this.listenerHandles = [];
    if (this.isHost) {
      void this.plugin.stopHost().catch(() => {});
    } else {
      void this.plugin.disconnect().catch(() => {});
    }
    this.connectedPeers.clear();
    this.messageCbs.clear();
    this.joinCbs.clear();
    this.leaveCbs.clear();
  }
}
