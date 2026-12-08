-- Two things for the DM. Run this once in the Supabase SQL editor.
--
-- 1. DM notes: the DM's own organised notebook for a table (people, places,
--    plot threads, session prep, loot).
-- 2. The DM can put an item in a player's gift box (the item generator).
--
-- Who can do what with the notes:
--   The DM     read, add, change and delete the notes for their table.
--   A player   nothing at all. A player's browser never receives these.

create table if not exists public.dm_notes (
  id         uuid primary key default gen_random_uuid(),
  table_id   uuid not null references public.game_tables (id) on delete cascade,
  category   text not null default 'other'
             check (category in ('npcs', 'places', 'plot', 'prep', 'loot', 'other')),
  title      text not null check (char_length(trim(title)) between 1 and 120),
  body       text not null default '' check (char_length(body) <= 20000),
  pinned     boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists dm_notes_table_idx on public.dm_notes (table_id, updated_at desc);

alter table public.dm_notes enable row level security;

drop policy if exists "Only the DM reads and writes DM notes" on public.dm_notes;
create policy "Only the DM reads and writes DM notes"
  on public.dm_notes for all to authenticated
  using ((select public.is_table_dm(table_id)))
  with check ((select public.is_table_dm(table_id)));

revoke all on public.dm_notes from anon;
grant select, insert, update, delete on public.dm_notes to authenticated;

-- 2. The DM gives an item: it waits in the player's gift box like a gift from
--    another player, signed "DM". The DM has no character, so from_character_id
--    is empty.
create or replace function public.dm_give_item(p_table_id uuid, p_to_user uuid, p_item jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_to record;
  v_id uuid;
begin
  if not public.is_table_dm(p_table_id) then raise exception 'Only the DM can give items this way'; end if;
  select * into v_to from public.seated_character(p_table_id, p_to_user);
  if v_to.character_id is null then raise exception 'They are not seated at this table'; end if;
  if (select count(*) from public.item_gifts where to_character_id = v_to.character_id) >= 50 then
    raise exception 'They have a lot of gifts waiting already';
  end if;

  insert into public.item_gifts (table_id, from_user, from_name, to_user, to_character_id, to_name, item)
  values (p_table_id, (select auth.uid()), 'DM', p_to_user, v_to.character_id, v_to.name, p_item)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.dm_give_item(uuid, uuid, jsonb) from public, anon;
grant execute on function public.dm_give_item(uuid, uuid, jsonb) to authenticated;

-- "No thanks" on a gift from the DM: there's no character to send it back to,
-- so it is simply removed. Otherwise this is the same as before.
create or replace function public.return_gift(p_gift_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_gift public.item_gifts;
  v_back record;
begin
  select * into v_gift from public.item_gifts
    where id = p_gift_id and to_user = (select auth.uid()) for update;
  if not found then raise exception 'That gift is no longer waiting for you'; end if;
  select * into v_back from public.seated_character(v_gift.table_id, v_gift.from_user);
  if v_back.character_id is null then
    if exists (select 1 from public.game_tables where id = v_gift.table_id and dm_id = v_gift.from_user) then
      delete from public.item_gifts where id = p_gift_id;
      return;
    end if;
    raise exception 'They are not at the table any more, so it can''t go back';
  end if;
  update public.item_gifts
    set from_user = v_gift.to_user, from_character_id = v_gift.to_character_id, from_name = v_gift.to_name,
        to_user = v_gift.from_user, to_character_id = v_back.character_id, to_name = v_back.name,
        created_at = now()
    where id = p_gift_id;
end;
$$;
