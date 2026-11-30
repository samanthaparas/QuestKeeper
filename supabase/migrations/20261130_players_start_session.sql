-- Two game-night helpers for players, so the table doesn't stall when the DM
-- forgets a step:
--
--   1. start_next_session: anyone at the table (DM or player) can move the
--      table on to the next session. It only ever goes up by one, from the
--      session the person was looking at, so two people tapping at the same
--      time count once.
--   2. remind_dm: a player can send the DM a reminder ("end the fight" or
--      "start the next session"). It shows up in the activity log and as a
--      pop-up note on the DM's screen. The same reminder can't be sent again
--      within a minute, so nobody can spam the DM.
--
-- Run once in the Supabase SQL editor. It is safe to run again.

-- Reminders get their own kind in the activity log, so the DM screen can spot
-- them without reading the words.
alter table public.table_events drop constraint if exists table_events_kind_check;
alter table public.table_events
  add constraint table_events_kind_check
  check (kind is null or kind in ('attack', 'damage', 'healing', 'spell', 'turn', 'handout', 'reminder'));

-- Moves the table from session p_from to p_from + 1. Returns true if it moved,
-- false if someone else already started it (the table is no longer on p_from).
create or replace function public.start_next_session(p_table_id uuid, p_from int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  moved int;
begin
  if not public.is_table_participant(p_table_id) then
    raise exception 'Only people at this table can start its next session';
  end if;

  update public.game_tables
     set session_number = p_from + 1
   where id = p_table_id and session_number = p_from and p_from between 1 and 9998;
  get diagnostics moved = row_count;

  if moved > 0 then
    perform public.log_event(p_table_id, format('📖 Session %s has started.', p_from + 1), null);
  end if;
  return moved > 0;
end;
$$;

revoke execute on function public.start_next_session(uuid, int) from public, anon;
grant execute on function public.start_next_session(uuid, int) to authenticated;

-- p_what is 'end_fight' or 'start_session'. Returns true if the reminder was
-- sent, false if the same one went out in the last minute.
create or replace function public.remind_dm(p_table_id uuid, p_what text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  who text;
  note text;
begin
  if not public.is_table_member(p_table_id) then
    raise exception 'Only players at this table can remind its DM';
  end if;
  if p_what not in ('end_fight', 'start_session') then
    raise exception 'Unknown reminder';
  end if;

  -- The player's character name, or "A player" if they haven't picked one.
  select coalesce(nullif(trim(c.data ->> 'name'), ''), 'A player') into who
    from public.table_members m
    left join public.characters c on c.id = m.character_id
   where m.table_id = p_table_id and m.user_id = (select auth.uid());
  who := left(coalesce(who, 'A player'), 60);

  note := case p_what
    when 'end_fight' then format('⏰ %s reminds the DM to end the fight.', who)
    else format('⏰ %s reminds the DM to start the next session.', who)
  end;

  -- One of each reminder a minute per table is plenty.
  if exists (
    select 1 from public.table_events
     where table_id = p_table_id and kind = 'reminder'
       and message like case p_what when 'end_fight' then '%end the fight.' else '%start the next session.' end
       and created_at > now() - interval '1 minute'
  ) then
    return false;
  end if;

  perform public.log_event(p_table_id, note, 'reminder');
  return true;
end;
$$;

revoke execute on function public.remind_dm(uuid, text) from public, anon;
grant execute on function public.remind_dm(uuid, text) to authenticated;
