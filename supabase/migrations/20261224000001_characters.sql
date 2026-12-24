-- Accounts and characters. GAME_DESIGN.md section 15, Phase 3.
--
-- Who may do what:
--   browser (roles anon and authenticated)  reads its own characters. Never writes.
--   game service (role service_role)        changes everything, only through the functions below.
-- Rollback: supabase/rollbacks/20261224000001_characters.sql

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.characters (
  id uuid primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (name ~ '^[A-Za-z][A-Za-z0-9]{2,15}$'),
  class_id text not null,
  appearance_json jsonb not null check (jsonb_typeof(appearance_json) = 'object'),
  level integer not null default 1 check (level between 1 and 200),
  xp integer not null default 0 check (xp >= 0),
  map_id text not null,
  spawn_id text not null,
  -- How many defeats can still be believed. See applyActions in packages/game-rules.
  credit_json jsonb not null check (jsonb_typeof(credit_json) = 'object'),
  -- Goes up with every change, so two devices cannot overwrite each other.
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index characters_name_key on public.characters (lower(name));
create index characters_owner_idx on public.characters (owner_id);

create table public.character_skills (
  character_id uuid not null references public.characters (id) on delete cascade,
  skill_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (character_id, skill_id)
);

-- A copy of packages/content/src/story/items.ts. A test compares them.
create table public.item_definitions (
  id text primary key,
  version integer not null check (version >= 1),
  category text not null,
  data_json jsonb not null
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  item_definition_id text not null references public.item_definitions (id),
  quantity integer not null check (quantity > 0),
  slot integer not null check (slot between 0 and 39),
  instance_data_json jsonb not null default '{}',
  unique (character_id, slot)
);
create index inventory_items_definition_idx on public.inventory_items (item_definition_id);

create table public.quest_progress (
  character_id uuid not null references public.characters (id) on delete cascade,
  quest_id text not null,
  status text not null check (status in ('active', 'done')),
  state_json jsonb not null check (jsonb_typeof(state_json) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (character_id, quest_id)
);

-- Every batch of actions once. It stops double rewards, and shows what happened to a character.
create table public.progress_log (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.characters (id) on delete cascade,
  batch_id uuid not null,
  actions_json jsonb not null,
  refused_json jsonb not null,
  level integer not null,
  xp integer not null,
  created_at timestamptz not null default now(),
  unique (character_id, batch_id)
);

create table public.security_events (
  id bigint generated always as identity primary key,
  account_id uuid references public.profiles (id) on delete cascade,
  category text not null,
  metadata_json jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index security_events_account_idx on public.security_events (account_id, created_at);

create table public.request_counts (
  account_id uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null default now(),
  count integer not null default 0
);

insert into public.item_definitions (id, version, category, data_json) values
  ('sunpetal-potion', 1, 'consumable',
   '{"name": "Sunpetal Potion", "maxStack": 50, "restores": {"hp": 0.4, "mp": 0}}'),
  ('moondew-potion', 1, 'consumable',
   '{"name": "Moondew Potion", "maxStack": 50, "restores": {"hp": 0, "mp": 0.5}}');

-- ---------------------------------------------------------------------------- access

-- New Supabase projects give nothing by default, older ones give everything. Say it exactly.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'characters', 'character_skills', 'item_definitions', 'inventory_items',
    'quest_progress', 'progress_log', 'security_events', 'request_counts'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated, service_role', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end $$;

grant select on public.profiles, public.characters, public.character_skills,
  public.inventory_items, public.quest_progress, public.item_definitions to authenticated;

create policy "Own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Own characters" on public.characters
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Items are public knowledge" on public.item_definitions
  for select to authenticated using (true);
create policy "Skills of own characters" on public.character_skills
  for select to authenticated using (character_id in (
    select id from public.characters where owner_id = (select auth.uid())));
create policy "Bags of own characters" on public.inventory_items
  for select to authenticated using (character_id in (
    select id from public.characters where owner_id = (select auth.uid())));
create policy "Quests of own characters" on public.quest_progress
  for select to authenticated using (character_id in (
    select id from public.characters where owner_id = (select auth.uid())));

-- ---------------------------------------------------------------------------- functions

-- One character in the shape of CharacterSave in packages/shared.
create function public.game_save_of(c public.characters) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'classId', c.class_id,
    'appearance', c.appearance_json,
    'level', c.level,
    'xp', c.xp,
    'mapId', c.map_id,
    'spawnId', c.spawn_id,
    'credit', c.credit_json,
    'version', c.version,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'itemId', i.item_definition_id, 'quantity', i.quantity, 'slot', i.slot) order by i.slot)
      from public.inventory_items i where i.character_id = c.id), '[]'),
    'quests', coalesce((
      select jsonb_agg(q.state_json || jsonb_build_object(
        'questId', q.quest_id, 'status', q.status) order by q.quest_id)
      from public.quest_progress q where q.character_id = c.id), '[]'),
    'unlockedSkillIds', coalesce((
      select jsonb_agg(s.skill_id order by s.unlocked_at, s.skill_id)
      from public.character_skills s where s.character_id = c.id), '[]')
  )
$$;

create function public.game_list_characters(p_owner uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.game_save_of(c) order by c.created_at, c.id), '[]')
  from public.characters c where c.owner_id = p_owner
$$;

-- null when it does not exist, or belongs to someone else
create function public.game_load_character(p_owner uuid, p_character uuid) returns jsonb
language sql stable set search_path = '' as $$
  select public.game_save_of(c)
  from public.characters c where c.id = p_character and c.owner_id = p_owner
$$;

-- Bag, quests and skills. The caller has locked the row of the character.
create function public.game_write_parts(p_save jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  v_id uuid := (p_save ->> 'id')::uuid;
begin
  delete from public.inventory_items i
  where i.character_id = v_id and not exists (
    select 1 from jsonb_array_elements(p_save -> 'items') e where (e ->> 'slot')::integer = i.slot);
  insert into public.inventory_items (character_id, item_definition_id, quantity, slot)
  select v_id, e ->> 'itemId', (e ->> 'quantity')::integer, (e ->> 'slot')::integer
  from jsonb_array_elements(p_save -> 'items') e
  on conflict (character_id, slot) do update
    set item_definition_id = excluded.item_definition_id, quantity = excluded.quantity;

  insert into public.quest_progress (character_id, quest_id, status, state_json)
  select v_id, e ->> 'questId', e ->> 'status', e - 'questId' - 'status'
  from jsonb_array_elements(p_save -> 'quests') e
  on conflict (character_id, quest_id) do update
    set status = excluded.status, state_json = excluded.state_json, updated_at = now()
    where (quest_progress.status, quest_progress.state_json)
      is distinct from (excluded.status, excluded.state_json);

  insert into public.character_skills (character_id, skill_id)
  select v_id, e from jsonb_array_elements_text(p_save -> 'unlockedSkillIds') e
  on conflict do nothing;
end $$;

-- 'ok', 'name-taken' or 'too-many'
create function public.game_create_character(p_owner uuid, p_save jsonb, p_limit integer)
returns text
language plpgsql set search_path = '' as $$
begin
  insert into public.profiles (id) values (p_owner) on conflict do nothing;
  -- Two requests at the same time wait here for each other, so the limit cannot be passed
  perform 1 from public.profiles where id = p_owner for update;
  if (select count(*) from public.characters where owner_id = p_owner) >= p_limit then
    return 'too-many';
  end if;
  insert into public.characters (
    id, owner_id, name, class_id, appearance_json, level, xp, map_id, spawn_id, credit_json, version
  ) values (
    (p_save ->> 'id')::uuid, p_owner, p_save ->> 'name', p_save ->> 'classId',
    p_save -> 'appearance', (p_save ->> 'level')::integer, (p_save ->> 'xp')::integer,
    p_save ->> 'mapId', p_save ->> 'spawnId', p_save -> 'credit', (p_save ->> 'version')::integer
  ) on conflict (lower(name)) do nothing;
  if not found then
    return 'name-taken';
  end if;
  perform public.game_write_parts(p_save);
  return 'ok';
end $$;

-- Saves everything or nothing: 'ok', 'duplicate' (this batch was already saved), 'conflict' (someone
-- else saved first: load again) or 'not-found'.
create function public.game_commit_character(
  p_owner uuid, p_save jsonb, p_expected_version integer,
  p_batch uuid, p_actions jsonb, p_refused jsonb
) returns text
language plpgsql set search_path = '' as $$
declare
  v_id uuid := (p_save ->> 'id')::uuid;
  v_version integer;
begin
  select version into v_version from public.characters
  where id = v_id and owner_id = p_owner for update;
  if not found then
    return 'not-found';
  end if;
  if exists (
    select 1 from public.progress_log where character_id = v_id and batch_id = p_batch
  ) then
    return 'duplicate';
  end if;
  if v_version <> p_expected_version then
    return 'conflict';
  end if;

  update public.characters set
    level = (p_save ->> 'level')::integer,
    xp = (p_save ->> 'xp')::integer,
    map_id = p_save ->> 'mapId',
    spawn_id = p_save ->> 'spawnId',
    credit_json = p_save -> 'credit',
    version = v_version + 1,
    updated_at = now()
  where id = v_id;
  perform public.game_write_parts(p_save);

  insert into public.progress_log (character_id, batch_id, actions_json, refused_json, level, xp)
  values (v_id, p_batch, p_actions, p_refused,
    (p_save ->> 'level')::integer, (p_save ->> 'xp')::integer);
  delete from public.progress_log
  where character_id = v_id and created_at < now() - interval '30 days';
  return 'ok';
end $$;

create function public.game_delete_character(p_owner uuid, p_character uuid) returns boolean
language plpgsql set search_path = '' as $$
begin
  delete from public.characters where id = p_character and owner_id = p_owner;
  return found;
end $$;

-- False when this account asks too often.
create function public.game_take_request(p_account uuid, p_limit integer) returns boolean
language sql set search_path = '' as $$
  insert into public.request_counts as r (account_id, count) values (p_account, 1)
  on conflict (account_id) do update set
    window_start = case when r.window_start < now() - interval '1 minute' then now() else r.window_start end,
    count = case when r.window_start < now() - interval '1 minute' then 1 else r.count + 1 end
  returning count <= p_limit
$$;

-- Never put names, mail addresses or tokens into the metadata.
create function public.game_log_security(p_account uuid, p_category text, p_metadata jsonb)
returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.profiles (id) values (p_account) on conflict do nothing;
  delete from public.security_events
  where account_id = p_account and created_at < now() - interval '90 days';
  -- Someone who tries a thousand times must not fill the database
  if (select count(*) from public.security_events
      where account_id = p_account and created_at > now() - interval '1 hour') < 50 then
    insert into public.security_events (account_id, category, metadata_json)
    values (p_account, p_category, p_metadata);
  end if;
end $$;

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and starts_with(p.proname, 'game_')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
