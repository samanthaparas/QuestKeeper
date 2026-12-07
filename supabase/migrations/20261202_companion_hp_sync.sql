-- Companion HP stays in step between the DM's screen and the player's sheet.
--
-- A companion in a fight (see 20261201_companions_in_fights.sql) keeps its HP
-- with the DM's secret numbers, which players can't read. That meant damage
-- the DM dealt it never reached the companion card on the player's sheet.
--
--   * Companions (allies a player brought in) now also show their HP on their
--     combatants row, which the player's sheet already listens to. A trigger
--     copies it over whenever the DM's number changes, so it can't drift.
--     Monsters and the DM's own allies are left alone: their HP stays secret.
--   * set_companion_hp lets the player change their companion's HP from the
--     sheet, and the DM's screen picks it up.
--
-- Run once in the Supabase SQL editor. It is safe to run again.

alter table public.combatants add column if not exists companion_hp int;
alter table public.combatants add column if not exists companion_max_hp int;

-- Copies a companion's HP onto its combatants row. Does nothing for anything
-- that isn't a player's companion.
create or replace function public.mirror_companion_hp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.combatants
     set companion_hp = new.current_hp, companion_max_hp = new.max_hp
   where id = new.combatant_id
     and owner_id is not null
     and (companion_hp is distinct from new.current_hp or companion_max_hp is distinct from new.max_hp);
  return null;
end;
$$;

revoke execute on function public.mirror_companion_hp() from public, anon, authenticated;

drop trigger if exists combatant_secrets_mirror_companion_hp on public.combatant_secrets;
create trigger combatant_secrets_mirror_companion_hp
  after insert or update of current_hp, max_hp on public.combatant_secrets
  for each row execute function public.mirror_companion_hp();

-- Companions already in a fight get their HP filled in now.
update public.combatants c
   set companion_hp = s.current_hp, companion_max_hp = s.max_hp
  from public.combatant_secrets s
 where s.combatant_id = c.id and c.owner_id is not null;

-- The player sets their companion's current HP (kept between 0 and its max).
create or replace function public.set_companion_hp(p_combatant_id uuid, p_current_hp int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.combatants
     where id = p_combatant_id and owner_id = (select auth.uid())
  ) then
    raise exception 'That companion isn''t yours';
  end if;
  if p_current_hp is null then raise exception 'Give a number of hit points'; end if;

  update public.combatant_secrets
     set current_hp = least(max_hp, greatest(0, p_current_hp))
   where combatant_id = p_combatant_id;
end;
$$;

revoke execute on function public.set_companion_hp(uuid, int) from public, anon;
grant execute on function public.set_companion_hp(uuid, int) to authenticated;

notify pgrst, 'reload schema';
