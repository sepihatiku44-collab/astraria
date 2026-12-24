-- Takes back supabase/migrations/20261224000001_characters.sql.
-- This DELETES all characters. Make a backup first: docs/accounts-and-saving.md.
drop function if exists
  public.game_list_characters(uuid),
  public.game_load_character(uuid, uuid),
  public.game_create_character(uuid, jsonb, integer),
  public.game_commit_character(uuid, jsonb, integer, uuid, jsonb, jsonb),
  public.game_write_parts(jsonb),
  public.game_delete_character(uuid, uuid),
  public.game_take_request(uuid, integer),
  public.game_log_security(uuid, text, jsonb);
drop function if exists public.game_save_of(public.characters);
drop table if exists
  public.request_counts,
  public.security_events,
  public.progress_log,
  public.quest_progress,
  public.inventory_items,
  public.item_definitions,
  public.character_skills,
  public.characters,
  public.profiles;
