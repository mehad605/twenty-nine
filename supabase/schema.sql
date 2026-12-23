-- Twenty-Nine (29) — Supabase Schema for Cross-Device Accounts, Live Friends, Invites & Game Sync
-- Run this once in your Supabase project's SQL Editor (Dashboard -> SQL Editor -> New query -> Run).

-- 1. User Profiles (synced across Web & Android, readable by friends for live name/avatar updates)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  friend_code text unique not null check (friend_code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  nickname text not null default 'Player' check (char_length(nickname) <= 32),
  avatar text not null default 'p1' check (octet_length(avatar) <= 700000),
  active_theme_id text not null default 'kantha-obsidian' check (char_length(active_theme_id) <= 64),
  custom_themes jsonb not null default '[]'::jsonb check (octet_length(custom_themes::text) <= 1000000),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_friend_code on public.profiles (upper(friend_code));

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by signed-in users" on public.profiles;
create policy "Profiles are viewable by signed-in users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Friendships (directed rows; adding a friend links your account to their live profile)
create table if not exists public.friendships (
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  constraint friendships_no_self check (user_id <> friend_id)
);

alter table public.friendships enable row level security;

drop policy if exists "Users can view their friendships" on public.friendships;
create policy "Users can view their friendships"
  on public.friendships for select
  to authenticated
  using (auth.uid() = user_id or auth.uid() = friend_id);

drop policy if exists "Users can add friends" on public.friendships;
create policy "Users can add friends"
  on public.friendships for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove friends" on public.friendships;
create policy "Users can remove friends"
  on public.friendships for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Room Invites (real-time accept / reject invitations)
create table if not exists public.room_invites (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  room_code text not null check (char_length(room_code) between 1 and 32),
  room_name text not null default '' check (char_length(room_name) <= 40),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'expired')),
  created_at timestamptz not null default now(),
  constraint room_invites_no_self check (from_user_id <> to_user_id)
);

create index if not exists idx_room_invites_recipient on public.room_invites (to_user_id, status, created_at desc);

alter table public.room_invites enable row level security;

drop policy if exists "Users can view invites sent or received" on public.room_invites;
create policy "Users can view invites sent or received"
  on public.room_invites for select
  to authenticated
  using (auth.uid() = from_user_id or auth.uid() = to_user_id);

drop policy if exists "Users can send invites" on public.room_invites;
create policy "Users can send invites"
  on public.room_invites for insert
  to authenticated
  with check (auth.uid() = from_user_id);

drop policy if exists "Recipients can respond to invites" on public.room_invites;
create policy "Recipients can respond to invites"
  on public.room_invites for update
  to authenticated
  using (auth.uid() = to_user_id)
  with check (auth.uid() = to_user_id);

-- 4. Active Sessions (cross-device game state sync: Phone <-> Web handoff)
create table if not exists public.active_sessions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('bot', 'online')),
  room_code text not null check (char_length(room_code) between 1 and 32),
  room_name text not null default '' check (char_length(room_name) <= 40),
  seat integer not null default 0 check (seat between 0 and 3),
  role text not null default 'host' check (role in ('host', 'guest')),
  device_id text not null check (char_length(device_id) <= 64),
  match_snapshot jsonb check (match_snapshot is null or octet_length(match_snapshot::text) <= 200000),
  updated_at timestamptz not null default now()
);

alter table public.active_sessions enable row level security;

drop policy if exists "Users manage their own active session" on public.active_sessions;
create policy "Users manage their own active session"
  on public.active_sessions for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Enable Supabase Realtime on all 4 tables
do $$
begin
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'friendships'
  ) then
    alter publication supabase_realtime add table public.friendships;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'room_invites'
  ) then
    alter publication supabase_realtime add table public.room_invites;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'active_sessions'
  ) then
    alter publication supabase_realtime add table public.active_sessions;
  end if;
end $$;
