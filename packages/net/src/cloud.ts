import { createClient, type RealtimeChannel, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { SavedFriend } from './identity.js';

export type PresenceStatus = 'online' | 'in_lobby' | 'in_game';

/** Sentinel room_code in public.room_invites used for mutual friend requests (zero schema migration required). */
export const FRIEND_REQUEST_ROOM_CODE = '__FRIEND_REQ__';

export interface CloudFriendRequest {
  readonly id: string;
  readonly fromUserId: string;
  readonly fromNickname: string;
  readonly fromAvatar: string;
  readonly fromFriendCode: string;
  readonly createdAt: string;
}

export interface CloudUser {
  readonly id: string;
  readonly email: string | null;
  readonly provider: string;
}

export interface CloudProfileRow {
  readonly id: string;
  readonly friend_code: string;
  readonly nickname: string;
  readonly avatar: string;
  readonly active_theme_id: string;
  readonly custom_themes: unknown[];
  readonly updated_at: string;
}

export interface CloudPresenceInfo {
  readonly userId: string;
  readonly friendCode: string;
  readonly nickname: string;
  readonly avatar: string;
  readonly status: PresenceStatus;
  readonly roomCode?: string;
  readonly updatedAt: number;
}

export interface CloudRoomInvite {
  readonly id: string;
  readonly fromUserId: string;
  readonly fromNickname: string;
  readonly fromAvatar: string;
  readonly roomCode: string;
  readonly roomName: string;
  readonly status: 'pending' | 'accepted' | 'rejected' | 'expired';
  readonly createdAt: string;
}

export interface CloudActiveSession {
  readonly user_id: string;
  readonly mode: 'bot' | 'online';
  readonly room_code: string;
  readonly room_name: string;
  readonly seat: number;
  readonly role: 'host' | 'guest';
  readonly device_id: string;
  readonly match_snapshot: unknown | null;
  readonly updated_at: string;
}

export interface CloudSyncCallbacks {
  onAuthChange: (user: CloudUser | null) => void;
  onProfileSynced: (row: CloudProfileRow) => void;
  onFriendsSynced: (friends: SavedFriend[]) => void;
  onFriendRequestsChange?: (requests: CloudFriendRequest[]) => void;
  onPresenceChange: (presenceByKey: Record<string, CloudPresenceInfo>) => void;
  onInviteReceived: (invite: CloudRoomInvite) => void;
  onRemoteSessionChange: (session: CloudActiveSession | null) => void;
}

const DEVICE_ID_KEY = 'twenty9.deviceId.v1';

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const arr = new Uint8Array(8);
    crypto.getRandomValues(arr);
    const id = 'dev_' + Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 10)}`;
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function deriveFriendCodeFromUserId(userId: string): string {
  let hash = 2166136261;
  for (let i = 0; i < userId.length; i++) {
    hash ^= userId.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  let out = '';
  for (let i = 0; i < 8; i++) {
    hash = Math.imul(hash ^ (i + 31), 16777619) >>> 0;
    out += CODE_ALPHABET[hash % CODE_ALPHABET.length];
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export function normalizeFriendCodeInput(raw: string): string | null {
  let trimmed = raw.trim();
  // Support full #addfriend=XXXX-XXXX URLs from QR codes
  const hashIdx = trimmed.indexOf('#addfriend=');
  if (hashIdx >= 0) {
    trimmed = decodeURIComponent(trimmed.slice(hashIdx + '#addfriend='.length));
  }
  const clean = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{8}$/.test(clean)) return null;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
}

export class CloudSyncManager {
  private readonly client: SupabaseClient | null;
  private readonly callbacks: CloudSyncCallbacks;
  public readonly deviceId: string;
  private currentUser: CloudUser | null = null;
  private currentProfileRow: CloudProfileRow | null = null;
  private presenceChannel: RealtimeChannel | null = null;
  private dbChannel: RealtimeChannel | null = null;
  private authSub: { unsubscribe: () => void } | null = null;
  private lastPresencePayload: { status: PresenceStatus; roomCode?: string } = { status: 'online' };

  constructor(url: string | undefined, anonKey: string | undefined, callbacks: CloudSyncCallbacks) {
    this.callbacks = callbacks;
    this.deviceId = getOrCreateDeviceId();
    if (url && anonKey && url.startsWith('http')) {
      this.client = createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        },
        realtime: {
          params: { eventsPerSecond: 4 }
        }
      });
    } else {
      this.client = null;
    }
  }

  get isConfigured(): boolean {
    return this.client !== null;
  }

  get user(): CloudUser | null {
    return this.currentUser;
  }

  get friendCode(): string | null {
    return this.currentProfileRow?.friend_code ?? null;
  }

  async init(localSeed: { nickname: string; avatar: string; activeThemeId: string }): Promise<void> {
    if (!this.client) return;

    const { data } = await this.client.auth.getSession();
    if (data.session?.user) {
      await this.handleSignedIn(data.session.user, localSeed);
    }

    const { data: listener } = this.client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void this.handleSignedIn(session.user, localSeed);
      } else {
        this.handleSignedOut();
      }
    });
    this.authSub = listener.subscription;
  }

  private async handleSignedIn(
    user: User,
    localSeed: { nickname: string; avatar: string; activeThemeId: string }
  ): Promise<void> {
    if (!this.client) return;
    const provider = String(user.app_metadata?.provider ?? 'email');
    this.currentUser = {
      id: user.id,
      email: user.email ?? null,
      provider
    };
    this.callbacks.onAuthChange(this.currentUser);

    // Fetch or provision cloud profile
    const { data: existing } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle<CloudProfileRow>();

    if (existing) {
      this.currentProfileRow = existing;
      this.callbacks.onProfileSynced(existing);
    } else {
      const metaName =
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        localSeed.nickname ||
        'Player';
      const metaAvatar = (user.user_metadata?.avatar_url as string | undefined) || localSeed.avatar || 'p1';
      const newRow = {
        id: user.id,
        friend_code: deriveFriendCodeFromUserId(user.id),
        nickname: metaName.slice(0, 18),
        avatar: metaAvatar,
        active_theme_id: localSeed.activeThemeId || 'kantha-obsidian',
        custom_themes: [] as unknown[]
      };
      const { data: inserted } = await this.client
        .from('profiles')
        .upsert(newRow, { onConflict: 'id' })
        .select('*')
        .single<CloudProfileRow>();
      if (inserted) {
        this.currentProfileRow = inserted;
        this.callbacks.onProfileSynced(inserted);
      }
    }

    await this.refreshFriends();
    await this.refreshFriendRequests();
    await this.loadRemoteSession();
    await this.loadPendingInvites();
    this.setupRealtimeChannels();
  }

  private handleSignedOut(): void {
    this.teardownChannels();
    this.currentUser = null;
    this.currentProfileRow = null;
    this.callbacks.onAuthChange(null);
    this.callbacks.onFriendRequestsChange?.([]);
    this.callbacks.onPresenceChange({});
  }

  async signInWithGoogle(redirectTo?: string): Promise<{ ok: true } | { ok: false; error: string }> {
    if (!this.client) return { ok: false, error: 'Cloud sync is not configured for this build.' };
    const cap = (typeof window !== 'undefined'
      ? (window as unknown as {
          Capacitor?: {
            isNativePlatform?: () => boolean;
            Plugins?: { LanTable?: { openExternalUrl?: (opts: { url: string }) => Promise<void> } };
          };
        }).Capacitor
      : undefined);
    const isNative = Boolean(cap?.isNativePlatform?.());

    if (isNative && cap?.Plugins?.LanTable?.openExternalUrl) {
      const { data, error } = await this.client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'twenty9://auth/callback',
          skipBrowserRedirect: true
        }
      });
      if (error || !data?.url) return { ok: false, error: error?.message ?? 'Could not start Google sign-in.' };
      await cap.Plugins.LanTable.openExternalUrl({ url: data.url });
      return { ok: true };
    }

    const { error } = await this.client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectTo || `${window.location.origin}${window.location.pathname}`
      }
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async handleOAuthCallbackUrl(rawUrl: string): Promise<void> {
    if (!this.client) return;
    try {
      const parsed = new URL(rawUrl);
      const code = parsed.searchParams.get('code');
      if (code) {
        await this.client.auth.exchangeCodeForSession(code);
        return;
      }
      const hash = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
      const hashParams = new URLSearchParams(hash);
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      if (accessToken && refreshToken) {
        await this.client.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
      }
    } catch {
      // Ignore malformed deep links
    }
  }

  async signInWithEmail(email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
    if (!this.client) return { ok: false, error: 'Cloud sync is not configured for this build.' };
    const { error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async signUpWithEmail(
    email: string,
    password: string,
    nickname: string
  ): Promise<{ ok: true; needsEmailConfirm: boolean } | { ok: false; error: string }> {
    if (!this.client) return { ok: false, error: 'Cloud sync is not configured for this build.' };
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { name: nickname.trim().slice(0, 18) || 'Player' }
      }
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, needsEmailConfirm: !data.session };
  }

  async signOut(): Promise<void> {
    if (!this.client) return;
    await this.client.auth.signOut();
    this.handleSignedOut();
  }

  async syncProfile(update: {
    nickname?: string;
    avatar?: string;
    activeThemeId?: string;
    customThemes?: unknown[];
  }): Promise<void> {
    if (!this.client || !this.currentUser) return;
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (update.nickname !== undefined) patch.nickname = update.nickname.slice(0, 18);
    if (update.avatar !== undefined) patch.avatar = update.avatar;
    if (update.activeThemeId !== undefined) patch.active_theme_id = update.activeThemeId;
    if (update.customThemes !== undefined) patch.custom_themes = update.customThemes;

    const { data } = await this.client
      .from('profiles')
      .update(patch)
      .eq('id', this.currentUser.id)
      .select('*')
      .maybeSingle<CloudProfileRow>();
    if (data) {
      this.currentProfileRow = data;
      // Re-track presence so friends see updated nickname/avatar immediately
      void this.trackPresence(this.lastPresencePayload.status, this.lastPresencePayload.roomCode);
    }
  }

  async findAndAddFriendByCode(
    rawCode: string
  ): Promise<{ ok: true; friend: SavedFriend; status: 'pending' | 'accepted' } | { ok: false; error: string }> {
    if (!this.client || !this.currentUser) {
      return { ok: false, error: 'Sign in to send friend requests.' };
    }
    const formatted = normalizeFriendCodeInput(rawCode);
    if (!formatted) {
      return { ok: false, error: 'Enter an 8-character friend code (e.g. ABCD-EFGH) or scan a friend QR.' };
    }

    const { data: target, error } = await this.client
      .from('profiles')
      .select('id, friend_code, nickname, avatar')
      .ilike('friend_code', formatted)
      .maybeSingle<Pick<CloudProfileRow, 'id' | 'friend_code' | 'nickname' | 'avatar'>>();

    if (error) return { ok: false, error: error.message };
    if (!target) {
      return { ok: false, error: `No player found with code ${formatted}. Ask them to check their Profile QR/Code.` };
    }
    if (target.id === this.currentUser.id) {
      return { ok: false, error: 'That is your own friend code!' };
    }

    const uid = this.currentUser.id;
    const friend: SavedFriend = {
      playerId: target.id,
      nickname: target.nickname,
      avatar: target.avatar,
      pairSecret: `t29-friend-${target.friend_code.replace(/[^A-Z0-9]/g, '')}`,
      addedAt: Date.now()
    };

    // Check existing directed links AND active pending friend requests in both directions
    const [{ data: outLink }, { data: inLink }, { data: incomingPendingReq }] = await Promise.all([
      this.client.from('friendships').select('friend_id').eq('user_id', uid).eq('friend_id', target.id).maybeSingle(),
      this.client.from('friendships').select('user_id').eq('user_id', target.id).eq('friend_id', uid).maybeSingle(),
      this.client
        .from('room_invites')
        .select('id')
        .eq('from_user_id', target.id)
        .eq('to_user_id', uid)
        .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
        .eq('status', 'pending')
        .limit(1)
    ]);

    // Check if there's already an outgoing pending request from us -> target
    const { data: existingOutReq } = await this.client
      .from('room_invites')
      .select('id')
      .eq('from_user_id', uid)
      .eq('to_user_id', target.id)
      .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
      .eq('status', 'pending')
      .limit(1);

    if (existingOutReq && existingOutReq.length > 0) {
      return { ok: false, error: `Friend request already sent to ${target.nickname}. Waiting for them to accept.` };
    }

    const hasIncomingPending = Boolean(incomingPendingReq && incomingPendingReq.length > 0);
    if (outLink && inLink && !hasIncomingPending) {
      return { ok: false, error: `You are already friends with ${target.nickname}!` };
    }

    // Record our directed interest row (safe under RLS: auth.uid() = user_id)
    const { error: insertErr } = await this.client
      .from('friendships')
      .upsert({ user_id: uid, friend_id: target.id }, { onConflict: 'user_id,friend_id' });
    if (insertErr) return { ok: false, error: insertErr.message };

    // Auto-accept ONLY if they currently have an active pending friend request to us
    if (hasIncomingPending) {
      await this.client
        .from('room_invites')
        .update({ status: 'accepted' })
        .eq('from_user_id', target.id)
        .eq('to_user_id', uid)
        .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
        .eq('status', 'pending');
      await Promise.all([this.refreshFriends(), this.refreshFriendRequests()]);
      return { ok: true, friend, status: 'accepted' };
    }

    // Always send a pending friend request notification so the recipient must explicitly accept
    const { error: reqErr } = await this.client.from('room_invites').insert({
      from_user_id: uid,
      to_user_id: target.id,
      room_code: FRIEND_REQUEST_ROOM_CODE,
      room_name: 'Friend Request',
      status: 'pending'
    });
    if (reqErr) return { ok: false, error: reqErr.message };

    await this.refreshFriends();
    return { ok: true, friend, status: 'pending' };
  }

  async respondToFriendRequest(
    fromUserId: string,
    decision: 'accepted' | 'rejected'
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    if (!this.client || !this.currentUser) {
      return { ok: false, error: 'Not signed in' };
    }
    const uid = this.currentUser.id;
    const { error: updErr } = await this.client
      .from('room_invites')
      .update({ status: decision })
      .eq('from_user_id', fromUserId)
      .eq('to_user_id', uid)
      .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
      .eq('status', 'pending');
    if (updErr) return { ok: false, error: updErr.message };

    if (decision === 'accepted') {
      const { error: linkErr } = await this.client
        .from('friendships')
        .upsert({ user_id: uid, friend_id: fromUserId }, { onConflict: 'user_id,friend_id' });
      if (linkErr) return { ok: false, error: linkErr.message };
    } else {
      // Remove any stale directed link on our side so a rejected request never shows as a mutual friend
      await this.client
        .from('friendships')
        .delete()
        .eq('user_id', uid)
        .eq('friend_id', fromUserId);
    }

    await Promise.all([this.refreshFriends(), this.refreshFriendRequests()]);
    return { ok: true };
  }

  async refreshFriendRequests(): Promise<void> {
    if (!this.client || !this.currentUser) return;
    const uid = this.currentUser.id;

    const { data: pendingRows } = await this.client
      .from('room_invites')
      .select('id, from_user_id, created_at')
      .eq('to_user_id', uid)
      .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    const dedupBySender = new Map<string, { id: string; from_user_id: string; created_at: string }>();
    for (const row of (pendingRows ?? []) as Array<{ id: string; from_user_id: string; created_at: string }>) {
      if (!dedupBySender.has(row.from_user_id)) {
        dedupBySender.set(row.from_user_id, row);
      }
    }

    if (dedupBySender.size === 0) {
      this.callbacks.onFriendRequestsChange?.([]);
      return;
    }

    const senderIds = [...dedupBySender.keys()];
    const { data: profiles } = await this.client
      .from('profiles')
      .select('id, friend_code, nickname, avatar')
      .in('id', senderIds);

    const byId = new Map<string, Pick<CloudProfileRow, 'id' | 'friend_code' | 'nickname' | 'avatar'>>();
    for (const p of (profiles ?? []) as Array<Pick<CloudProfileRow, 'id' | 'friend_code' | 'nickname' | 'avatar'>>) {
      byId.set(p.id, p);
    }

    const requests: CloudFriendRequest[] = [];
    for (const row of dedupBySender.values()) {
      const p = byId.get(row.from_user_id);
      requests.push({
        id: row.id,
        fromUserId: row.from_user_id,
        fromNickname: p?.nickname ?? 'Player',
        fromAvatar: p?.avatar ?? 'p1',
        fromFriendCode: p?.friend_code ?? '',
        createdAt: row.created_at
      });
    }
    this.callbacks.onFriendRequestsChange?.(requests);
  }

  async removeFriend(friendUserId: string): Promise<void> {
    if (!this.client || !this.currentUser) return;
    await this.client
      .from('friendships')
      .delete()
      .eq('user_id', this.currentUser.id)
      .eq('friend_id', friendUserId);
    await this.refreshFriends();
  }

  async refreshFriends(): Promise<void> {
    if (!this.client || !this.currentUser) return;
    const uid = this.currentUser.id;
    // Mutual friendships require BOTH directed rows AND no unresolved pending friend request between the pair
    const [{ data: outLinks }, { data: inLinks }, { data: pendingOut }, { data: pendingIn }] = await Promise.all([
      this.client.from('friendships').select('friend_id, created_at').eq('user_id', uid),
      this.client.from('friendships').select('user_id').eq('friend_id', uid),
      this.client
        .from('room_invites')
        .select('to_user_id')
        .eq('from_user_id', uid)
        .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
        .eq('status', 'pending'),
      this.client
        .from('room_invites')
        .select('from_user_id')
        .eq('to_user_id', uid)
        .eq('room_code', FRIEND_REQUEST_ROOM_CODE)
        .eq('status', 'pending')
    ]);

    if (!outLinks || outLinks.length === 0 || !inLinks || inLinks.length === 0) {
      this.callbacks.onFriendsSynced([]);
      return;
    }

    const pendingPeerIds = new Set<string>([
      ...(pendingOut ?? []).map((r) => String(r.to_user_id)),
      ...(pendingIn ?? []).map((r) => String(r.from_user_id))
    ]);

    const incomingSet = new Set(inLinks.map((l) => String(l.user_id)));
    const mutualLinks = outLinks.filter(
      (l) => incomingSet.has(String(l.friend_id)) && !pendingPeerIds.has(String(l.friend_id))
    );
    if (mutualLinks.length === 0) {
      this.callbacks.onFriendsSynced([]);
      return;
    }

    const friendIds = mutualLinks.map((l) => l.friend_id as string);
    const { data: profiles } = await this.client
      .from('profiles')
      .select('id, friend_code, nickname, avatar')
      .in('id', friendIds);

    const byId = new Map<string, Pick<CloudProfileRow, 'id' | 'friend_code' | 'nickname' | 'avatar'>>();
    for (const p of (profiles ?? []) as Array<Pick<CloudProfileRow, 'id' | 'friend_code' | 'nickname' | 'avatar'>>) {
      byId.set(p.id, p);
    }

    const friends: SavedFriend[] = [];
    for (const l of mutualLinks) {
      const p = byId.get(l.friend_id as string);
      if (!p) continue;
      friends.push({
        playerId: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        pairSecret: `t29-friend-${p.friend_code.replace(/[^A-Z0-9]/g, '')}`,
        addedAt: Date.parse(String(l.created_at)) || Date.now()
      });
    }
    this.callbacks.onFriendsSynced(friends);
  }

  async sendRoomInvite(
    toUserId: string,
    roomCode: string,
    roomName: string
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    if (!this.client || !this.currentUser) return { ok: false, error: 'Not signed in' };
    const { error } = await this.client.from('room_invites').insert({
      from_user_id: this.currentUser.id,
      to_user_id: toUserId,
      room_code: roomCode,
      room_name: roomName,
      status: 'pending'
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async respondToInvite(inviteId: string, status: 'accepted' | 'rejected'): Promise<void> {
    if (!this.client || !this.currentUser) return;
    await this.client
      .from('room_invites')
      .update({ status })
      .eq('id', inviteId)
      .eq('to_user_id', this.currentUser.id);
  }

  async saveActiveSession(input: {
    mode: 'bot' | 'online';
    roomCode: string;
    roomName: string;
    seat: number;
    role: 'host' | 'guest';
    matchSnapshot?: unknown | null;
  }): Promise<void> {
    if (!this.client || !this.currentUser) return;
    await this.client.from('active_sessions').upsert(
      {
        user_id: this.currentUser.id,
        mode: input.mode,
        room_code: input.roomCode,
        room_name: input.roomName,
        seat: input.seat,
        role: input.role,
        device_id: this.deviceId,
        match_snapshot: input.matchSnapshot ?? null,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id' }
    );
  }

  async clearActiveSession(): Promise<void> {
    if (!this.client || !this.currentUser) return;
    await this.client.from('active_sessions').delete().eq('user_id', this.currentUser.id);
  }

  async trackPresence(status: PresenceStatus, roomCode?: string): Promise<void> {
    this.lastPresencePayload = { status, roomCode };
    if (!this.presenceChannel || !this.currentUser || !this.currentProfileRow) return;
    try {
      await this.presenceChannel.track({
        userId: this.currentUser.id,
        friendCode: this.currentProfileRow.friend_code,
        nickname: this.currentProfileRow.nickname,
        avatar: this.currentProfileRow.avatar,
        status,
        roomCode: roomCode ?? null,
        updatedAt: Date.now()
      });
    } catch {
      // Ignore transient network errors
    }
  }

  private async loadRemoteSession(): Promise<void> {
    if (!this.client || !this.currentUser) return;
    const { data } = await this.client
      .from('active_sessions')
      .select('*')
      .eq('user_id', this.currentUser.id)
      .maybeSingle<CloudActiveSession>();
    if (data) {
      const ageMs = Date.now() - Date.parse(data.updated_at);
      // Online P2P rooms die when the host closes the app; never auto-rejoin a dead host room
      // or an online room older than 30 minutes. Bot games carry full snapshots and stay valid 6h.
      const maxAgeMs = data.mode === 'online' ? 30 * 60 * 1000 : 6 * 60 * 60 * 1000;
      const isStaleHostRoom = data.mode === 'online' && data.role === 'host';
      if (isStaleHostRoom || ageMs >= maxAgeMs) {
        void this.clearActiveSession();
        return;
      }
      this.callbacks.onRemoteSessionChange(data);
    }
  }

  private async loadPendingInvites(): Promise<void> {
    if (!this.client || !this.currentUser) return;
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data } = await this.client
      .from('room_invites')
      .select('id, from_user_id, room_code, room_name, status, created_at')
      .eq('to_user_id', this.currentUser.id)
      .eq('status', 'pending')
      .neq('room_code', FRIEND_REQUEST_ROOM_CODE)
      .gte('created_at', fiveMinAgo)
      .order('created_at', { ascending: false })
      .limit(1);

    if (data && data.length > 0) {
      const row = data[0]!;
      await this.emitInviteWithSender(row);
    }
  }

  private async emitInviteWithSender(row: {
    id: string;
    from_user_id: string;
    room_code: string;
    room_name: string;
    status: string;
    created_at: string;
  }): Promise<void> {
    if (!this.client) return;
    const { data: sender } = await this.client
      .from('profiles')
      .select('nickname, avatar')
      .eq('id', row.from_user_id)
      .maybeSingle<{ nickname: string; avatar: string }>();

    this.callbacks.onInviteReceived({
      id: row.id,
      fromUserId: row.from_user_id,
      fromNickname: sender?.nickname ?? 'Friend',
      fromAvatar: sender?.avatar ?? 'p2',
      roomCode: row.room_code,
      roomName: row.room_name || row.room_code,
      status: row.status as CloudRoomInvite['status'],
      createdAt: row.created_at
    });
  }

  private setupRealtimeChannels(): void {
    if (!this.client || !this.currentUser) return;
    this.teardownChannels();
    const uid = this.currentUser.id;

    // 1. Live Online Presence Channel
    this.presenceChannel = this.client.channel('twenty9:presence', {
      config: { presence: { key: uid } }
    });
    this.presenceChannel
      .on('presence', { event: 'sync' }, () => {
        if (!this.presenceChannel) return;
        const state = this.presenceChannel.presenceState<CloudPresenceInfo>();
        const map: Record<string, CloudPresenceInfo> = {};
        for (const [key, metas] of Object.entries(state)) {
          const latest = metas[metas.length - 1];
          if (!latest) continue;
          map[key] = latest;
          if (latest.friendCode) {
            const pairKey = `t29-friend-${latest.friendCode.replace(/[^A-Z0-9]/g, '')}`;
            map[pairKey] = latest;
          }
        }
        this.callbacks.onPresenceChange(map);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void this.trackPresence(this.lastPresencePayload.status, this.lastPresencePayload.roomCode);
        }
      });

    // 2. Database Realtime Channel (own profile, friends' profiles, friendships, invites, active_sessions)
    this.dbChannel = this.client
      .channel(`twenty9:user:${uid}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          const updated = payload.new as CloudProfileRow;
          if (updated.id === uid) {
            this.currentProfileRow = updated;
            this.callbacks.onProfileSynced(updated);
          } else {
            // A friend may have updated their nickname or avatar -> refresh live list!
            void this.refreshFriends();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friendships', filter: `user_id=eq.${uid}` },
        () => {
          void this.refreshFriends();
          void this.refreshFriendRequests();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friendships', filter: `friend_id=eq.${uid}` },
        () => {
          // Other player accepted or removed mutual friendship -> sync immediately!
          void this.refreshFriends();
          void this.refreshFriendRequests();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_invites', filter: `to_user_id=eq.${uid}` },
        (payload) => {
          const row = payload.new as {
            id?: string;
            from_user_id?: string;
            room_code?: string;
            room_name?: string;
            status?: string;
            created_at?: string;
          };
          if (row?.room_code === FRIEND_REQUEST_ROOM_CODE) {
            void this.refreshFriendRequests();
            void this.refreshFriends();
            return;
          }
          if (payload.eventType === 'INSERT' && row?.status === 'pending' && row.id && row.from_user_id && row.room_code) {
            void this.emitInviteWithSender({
              id: row.id,
              from_user_id: row.from_user_id,
              room_code: row.room_code,
              room_name: row.room_name ?? '',
              status: row.status,
              created_at: row.created_at ?? new Date().toISOString()
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'room_invites', filter: `from_user_id=eq.${uid}` },
        (payload) => {
          const row = payload.new as { room_code?: string };
          if (row?.room_code === FRIEND_REQUEST_ROOM_CODE) {
            void this.refreshFriends();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'active_sessions', filter: `user_id=eq.${uid}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            this.callbacks.onRemoteSessionChange(null);
            return;
          }
          const session = payload.new as CloudActiveSession;
          if (session.device_id !== this.deviceId) {
            this.callbacks.onRemoteSessionChange(session);
          }
        }
      )
      .subscribe();
  }

  private teardownChannels(): void {
    if (this.presenceChannel) {
      void this.client?.removeChannel(this.presenceChannel);
      this.presenceChannel = null;
    }
    if (this.dbChannel) {
      void this.client?.removeChannel(this.dbChannel);
      this.dbChannel = null;
    }
  }

  destroy(): void {
    this.teardownChannels();
    this.authSub?.unsubscribe();
    this.authSub = null;
  }
}
