-- Aetheria Online: accounts and characters.
--
-- Written for Supabase: auth.users, auth.uid() and the roles anon and authenticated are already there.
-- Players may only READ their own rows. All changes are made by the game server, which signs in with
-- its own role (aetheria_server) and has no more rights than it needs.
--
-- After this migration, give the role a password in the SQL editor and never write it into a file:
--   alter role aetheria_server with login password '...';

do $$
begin
  if not exists (select from pg_roles where rolname = 'aetheria_server') then
    create role aetheria_server nologin noinherit;
  end if;
end
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  -- Until then nobody hears what they say. Set by a moderator
  muted_until timestamptz
);

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (name ~ '^[A-Za-z][A-Za-z0-9]{2,15}$'),
  class_id text not null default 'squire',
  look jsonb not null check (jsonb_typeof(look) = 'object'),
  level integer not null default 1 check (level >= 1),
  experience integer not null default 0 check (experience >= 0),
  coins integer not null default 0 check (coins >= 0),
  hp integer not null check (hp >= 0),
  map_id text not null,
  x integer not null check (x >= 0),
  y integer not null check (y >= 0),
  -- Goes up with every save. A save that does not know the newest version is refused
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- "Aina" and "AINA" would look like the same person
create unique index characters_name_key on public.characters (lower(name));
create index characters_account_id_idx on public.characters (account_id);

create table public.inventory_items (
  character_id uuid not null references public.characters (id) on delete cascade,
  item_id text not null,
  count integer not null check (count > 0),
  -- The order in the bag
  place smallint not null check (place >= 0),
  primary key (character_id, item_id)
);

-- Gear that was earned. Clothes that everybody has are not in here
create table public.character_gear (
  character_id uuid not null references public.characters (id) on delete cascade,
  gear_id text not null,
  earned_at timestamptz not null default now(),
  primary key (character_id, gear_id)
);

create table public.equipment_loadouts (
  character_id uuid not null references public.characters (id) on delete cascade,
  slot text not null,
  gear_id text not null,
  primary key (character_id, slot)
);

create table public.character_quests (
  character_id uuid not null references public.characters (id) on delete cascade,
  quest_id text not null,
  completed boolean not null default false,
  counts integer[] not null default '{}',
  primary key (character_id, quest_id)
);

create table public.player_blocks (
  account_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (account_id, blocked_id),
  check (account_id <> blocked_id)
);
create index player_blocks_blocked_id_idx on public.player_blocks (blocked_id);

create table public.player_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('rude', 'spam', 'cheating', 'other')),
  -- What the reported player said last
  lines text[] not null default '{}',
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index player_reports_open_idx on public.player_reports (created_at) where handled_at is null;
create index player_reports_reported_id_idx on public.player_reports (reported_id);
create index player_reports_reporter_id_idx on public.player_reports (reporter_id);

-- What happened to characters. Rows are only ever added, and stay when a character is deleted
create table public.audit_events (
  id bigint generated always as identity primary key,
  account_id uuid references public.profiles (id) on delete cascade,
  character_id uuid,
  kind text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_events_character_id_idx on public.audit_events (character_id, created_at);
create index audit_events_account_id_idx on public.audit_events (account_id);

-- Nobody has any right that is not written down here
revoke all on
  public.profiles, public.characters, public.inventory_items, public.character_gear,
  public.equipment_loadouts, public.character_quests, public.player_blocks, public.player_reports,
  public.audit_events
from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.inventory_items enable row level security;
alter table public.character_gear enable row level security;
alter table public.equipment_loadouts enable row level security;
alter table public.character_quests enable row level security;
alter table public.player_blocks enable row level security;
alter table public.player_reports enable row level security;
alter table public.audit_events enable row level security;

-- Players read what is theirs. Reports and the audit are for moderators only
grant select on
  public.profiles, public.characters, public.inventory_items, public.character_gear,
  public.equipment_loadouts, public.character_quests, public.player_blocks
to authenticated;

create policy "own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "own characters" on public.characters
  for select to authenticated using (account_id = (select auth.uid()));
create policy "own blocks" on public.player_blocks
  for select to authenticated using (account_id = (select auth.uid()));

create policy "own items" on public.inventory_items for select to authenticated
  using (character_id in (select id from public.characters where account_id = (select auth.uid())));
create policy "own gear" on public.character_gear for select to authenticated
  using (character_id in (select id from public.characters where account_id = (select auth.uid())));
create policy "own loadout" on public.equipment_loadouts for select to authenticated
  using (character_id in (select id from public.characters where account_id = (select auth.uid())));
create policy "own quests" on public.character_quests for select to authenticated
  using (character_id in (select id from public.characters where account_id = (select auth.uid())));

-- The game server
grant usage on schema public to aetheria_server;
grant select, insert, update on public.profiles to aetheria_server;
grant select, insert, update, delete on
  public.characters, public.inventory_items, public.character_gear, public.equipment_loadouts,
  public.character_quests, public.player_blocks
to aetheria_server;
grant insert on public.player_reports, public.audit_events to aetheria_server;

create policy "game server" on public.profiles for all to aetheria_server using (true) with check (true);
create policy "game server" on public.characters for all to aetheria_server using (true) with check (true);
create policy "game server" on public.inventory_items for all to aetheria_server using (true) with check (true);
create policy "game server" on public.character_gear for all to aetheria_server using (true) with check (true);
create policy "game server" on public.equipment_loadouts for all to aetheria_server using (true) with check (true);
create policy "game server" on public.character_quests for all to aetheria_server using (true) with check (true);
create policy "game server" on public.player_blocks for all to aetheria_server using (true) with check (true);
create policy "game server" on public.player_reports for insert to aetheria_server with check (true);
create policy "game server" on public.audit_events for insert to aetheria_server with check (true);
