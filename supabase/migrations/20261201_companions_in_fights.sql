-- Companions in fights: a player can bring their own companion or summon
-- (a Fey Spirit, a Beast Master's beast) into the fight from their sheet,
-- without waiting for the DM to add it.
--
--   * It joins as an ally owned by that player (owner_id) and "follows" their
--     own place in the fight (follows_id): it shares their initiative and
--     always takes its turn right after them, the way summons work.
--   * When the player's initiative changes, the companion's follows it.
--   * The player can end the companion's turn, and send it away again.
--   * Its HP and AC are kept with the DM's secret numbers like any ally, so
--     the DM can damage and heal it as usual.
--
-- Run once in the Supabase SQL editor. It is safe to run again.

alter table public.combatants
  add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.combatants
  add column if not exists follows_id uuid references public.combatants (id) on delete cascade;

-- Only allies can belong to a player.
alter table public.combatants drop constraint if exists combatants_companion_check;
alter table public.combatants
  add constraint combatants_companion_check
  check ((owner_id is null and follows_id is null) or kind = 'ally');

create index if not exists combatants_follows_idx on public.combatants (follows_id);

-- A companion keeps its leader's initiative.
create or replace function public.sync_follower_initiative()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.combatants set initiative = new.initiative
   where follows_id = new.id and initiative is distinct from new.initiative;
  return null;
end;
$$;

drop trigger if exists combatants_sync_followers on public.combatants;
create trigger combatants_sync_followers
  after update of initiative on public.combatants
  for each row when (old.initiative is distinct from new.initiative)
  execute function public.sync_follower_initiative();

-- The turn order, highest initiative first. A companion sorts with its leader
-- (by the leader's join time) and right after them. Fallen monsters are left
-- out, and so are away players (except p_keep, whose turn it is now).
create or replace function public.turn_order(p_table_id uuid, p_keep uuid default null)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select array_agg(
           c.id
           order by c.initiative desc,
                    coalesce(l.created_at, c.created_at) asc,
                    coalesce(l.id, c.id) asc,
                    (c.follows_id is not null) asc,
                    c.created_at asc,
                    c.id asc)
    from public.combatants c
    left join public.combatants l on l.id = c.follows_id
   where c.table_id = p_table_id
     and c.initiative is not null
     and not (c.kind = 'monster' and c.status = 'down')
     and (not c.away or c.id = p_keep);
$$;

revoke execute on function public.turn_order(uuid, uuid) from public, anon, authenticated;

-- Passing the turn on: a player ends their own turn, or their companion's.
create or replace function public.end_my_turn(p_table_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_table public.game_tables;
  v_current public.combatants;
  v_order uuid[];
  v_index int;
  v_next_index int;
  v_round int;
begin
  select * into v_table from public.game_tables where id = p_table_id for update;
  if not found or not v_table.combat_active then raise exception 'There is no fight right now'; end if;

  if not exists (
    select 1 from public.combatants
     where table_id = p_table_id and user_id = (select auth.uid()) and kind = 'player'
  ) then
    raise exception 'You have not joined this table';
  end if;

  select * into v_current from public.combatants where id = v_table.current_combatant_id;
  if not found
     or not ((v_current.kind = 'player' and v_current.user_id = (select auth.uid()))
             or v_current.owner_id = (select auth.uid())) then
    raise exception 'It is not your turn';
  end if;

  v_order := public.turn_order(p_table_id, v_current.id);
  v_index := array_position(v_order, v_current.id);
  if v_index is null then raise exception 'You are not in the turn order yet'; end if;

  v_round := v_table.round;
  v_next_index := v_index + 1;
  if v_next_index > array_length(v_order, 1) then
    v_next_index := 1;
    v_round := v_round + 1;
  end if;

  update public.game_tables
    set current_combatant_id = v_order[v_next_index], round = v_round
    where id = p_table_id;

  perform public.log_event(p_table_id, v_current.name || ' ends their turn.');
end;
$$;

-- A player brings a companion into the fight. Returns its new id.
create or replace function public.bring_companion(
  p_table_id uuid, p_name text, p_max_hp int, p_current_hp int default null, p_armor_class int default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_me public.combatants;
  v_name text := left(trim(coalesce(p_name, '')), 80);
  v_id uuid;
begin
  select * into v_me from public.combatants
   where table_id = p_table_id and user_id = (select auth.uid()) and kind = 'player';
  if not found then raise exception 'Join this table first'; end if;
  if v_name = '' then raise exception 'Give your companion a name first'; end if;
  if p_max_hp is null or p_max_hp < 1 then raise exception 'Set your companion''s HP first'; end if;
  if exists (select 1 from public.combatants where follows_id = v_me.id and lower(name) = lower(v_name)) then
    raise exception '% is already in the fight', v_name;
  end if;
  if (select count(*) from public.combatants where follows_id = v_me.id) >= 4 then
    raise exception 'That''s plenty of companions in one fight';
  end if;

  insert into public.combatants (table_id, kind, name, initiative, owner_id, follows_id)
    values (p_table_id, 'ally', v_name, v_me.initiative, (select auth.uid()), v_me.id)
    returning id into v_id;
  insert into public.combatant_secrets (combatant_id, max_hp, current_hp, armor_class)
    values (
      v_id,
      p_max_hp,
      least(p_max_hp, greatest(0, coalesce(p_current_hp, p_max_hp))),
      case when p_armor_class between 1 and 40 then p_armor_class end
    );

  perform public.log_event(p_table_id, format('🐾 %s joins the fight alongside %s.', v_name, v_me.name));
  return v_id;
end;
$$;

-- The player (or the DM) sends a companion away. If it's its turn, the turn
-- moves on first.
create or replace function public.dismiss_companion(p_combatant_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_it public.combatants;
  v_table public.game_tables;
  v_order uuid[];
  v_index int;
  v_next uuid;
  v_round int;
begin
  select * into v_it from public.combatants where id = p_combatant_id;
  if not found or v_it.owner_id is null then raise exception 'That companion isn''t in the fight'; end if;
  if v_it.owner_id is distinct from (select auth.uid()) and not public.is_table_dm(v_it.table_id) then
    raise exception 'Only its player or the DM can send it away';
  end if;

  select * into v_table from public.game_tables where id = v_it.table_id for update;
  if v_table.current_combatant_id = v_it.id then
    v_order := public.turn_order(v_it.table_id, v_it.id);
    v_index := array_position(v_order, v_it.id);
    v_round := v_table.round;
    if v_index is null or array_length(v_order, 1) <= 1 then
      v_next := null;
    elsif v_index >= array_length(v_order, 1) then
      v_next := v_order[1];
      v_round := v_round + 1;
    else
      v_next := v_order[v_index + 1];
    end if;
    update public.game_tables set current_combatant_id = v_next, round = v_round where id = v_it.table_id;
  end if;

  delete from public.combatants where id = v_it.id;
  perform public.log_event(v_it.table_id, format('🐾 %s leaves the fight.', v_it.name));
end;
$$;

revoke execute on function public.bring_companion(uuid, text, int, int, int) from public, anon;
grant execute on function public.bring_companion(uuid, text, int, int, int) to authenticated;
revoke execute on function public.dismiss_companion(uuid) from public, anon;
grant execute on function public.dismiss_companion(uuid) to authenticated;
revoke execute on function public.end_my_turn(uuid) from public, anon;
grant execute on function public.end_my_turn(uuid) to authenticated;

notify pgrst, 'reload schema';
