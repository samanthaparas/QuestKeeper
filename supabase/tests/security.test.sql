-- QuestKeeper's database security rules, checked by signing in as different
-- people. Run by scripts/test-database.sh after every migration has run.
-- Each check raises "FAILED: ..." if the rule doesn't hold.
--
-- The people: Nolan runs the table (DM), Pippa and Billie play at it, Olive
-- is signed in but not at the table, and a signed-out visitor.

\set ON_ERROR_STOP 1
\set dm      '''00000000-0000-0000-0000-00000000000d'''
\set pippa   '''00000000-0000-0000-0000-0000000000a1'''
\set billie  '''00000000-0000-0000-0000-0000000000b1'''
\set olive   '''00000000-0000-0000-0000-00000000000f'''
\set tbl     '''00000000-0000-0000-0000-0000000000c1'''

-- The scene, set up as the database owner (which skips the rules).
reset role;
insert into auth.users (id) values (:dm), (:pippa), (:billie), (:olive);
insert into public.characters (id, user_id, data) values
  ('00000000-0000-0000-0000-0000000000a2', :pippa, '{"name": "Pippa"}'),
  ('00000000-0000-0000-0000-0000000000b2', :billie, '{"name": "Billie"}');
insert into public.game_tables (id, dm_id, name) values (:tbl, :dm, 'Test night');
insert into public.table_members (table_id, user_id, character_id) values
  (:tbl, :pippa, '00000000-0000-0000-0000-0000000000a2'),
  (:tbl, :billie, '00000000-0000-0000-0000-0000000000b2');
insert into public.combatants (id, table_id, kind, user_id, name) values
  ('00000000-0000-0000-0000-0000000000a3', :tbl, 'player', :pippa, 'Pippa'),
  ('00000000-0000-0000-0000-0000000000b3', :tbl, 'player', :billie, 'Billie'),
  ('00000000-0000-0000-0000-0000000000e3', :tbl, 'monster', null, 'Brown Bear');
insert into public.combatant_secrets (combatant_id, max_hp, current_hp, armor_class) values
  ('00000000-0000-0000-0000-0000000000e3', 20, 20, 11);
insert into public.table_handouts (table_id, title, shown_to_all, shown_to) values
  (:tbl, 'Hidden map', false, '{}'),
  (:tbl, 'Letter for Pippa', false, array[:pippa]::uuid[]);
-- Pippa writes a note for the table and a private one (the journal fills in
-- who wrote it from whoever is signed in).
set test.uid = :pippa;
insert into public.table_journal_entries (table_id, body, visibility) values
  (:tbl, 'We crossed the bridge.', 'table'),
  (:tbl, 'Secret: I am the duke''s niece.', 'private');

-- 1. Hidden enemy stats: only the DM can read them.
set role authenticated;
set test.uid = :pippa;
do $$ begin
  if (select count(*) from public.combatant_secrets) <> 0 then
    raise exception 'FAILED: a player can read enemy HP and AC';
  end if;
end $$;
set test.uid = :dm;
do $$ begin
  if (select count(*) from public.combatant_secrets) <> 1 then
    raise exception 'FAILED: the DM cannot read enemy HP';
  end if;
end $$;

-- 2. Private journal notes: only the writer, never the DM or another player.
set test.uid = :billie;
do $$ begin
  if exists (select 1 from public.table_journal_entries where visibility = 'private') then
    raise exception 'FAILED: another player can read a private note';
  end if;
  if not exists (select 1 from public.table_journal_entries where body = 'We crossed the bridge.') then
    raise exception 'FAILED: a player cannot read a note shared with the table';
  end if;
end $$;
set test.uid = :dm;
do $$ begin
  if exists (select 1 from public.table_journal_entries where visibility = 'private') then
    raise exception 'FAILED: the DM can read a player''s private note';
  end if;
end $$;
set test.uid = :pippa;
do $$ begin
  if not exists (select 1 from public.table_journal_entries where visibility = 'private') then
    raise exception 'FAILED: the writer cannot read their own private note';
  end if;
end $$;

-- 3. Handouts: hidden until revealed, and a chosen player's only for them.
set test.uid = :billie;
do $$ begin
  if exists (select 1 from public.table_handouts) then
    raise exception 'FAILED: a player can see a handout that was not shown to them';
  end if;
end $$;
set test.uid = :pippa;
do $$ begin
  if (select array_agg(title order by title) from public.table_handouts) is distinct from array['Letter for Pippa'] then
    raise exception 'FAILED: a chosen player does not see only their handout';
  end if;
end $$;

-- 4. Someone not at the table sees nothing of it.
set test.uid = :olive;
do $$ begin
  if exists (select 1 from public.game_tables) or exists (select 1 from public.combatants)
     or exists (select 1 from public.table_journal_entries) then
    raise exception 'FAILED: an outsider can see a table they are not at';
  end if;
end $$;

-- 5. A signed-out visitor sees nothing either.
reset role;
set role anon;
set test.uid = '';
do $$ begin
  if exists (select 1 from public.game_tables) or exists (select 1 from public.table_journal_entries) then
    raise exception 'FAILED: a signed-out visitor can see a table';
  end if;
end $$;

-- 6. Only the DM can change a monster's HP; damage taken counts every hit
--    in full, so a downed monster never shows its secret max HP (20).
reset role;
set role authenticated;
set test.uid = :pippa;
do $$ begin
  begin
    perform public.apply_damage('00000000-0000-0000-0000-0000000000e3', 5);
    raise exception 'FAILED: a player changed a monster''s HP';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;
set test.uid = :dm;
select public.apply_damage('00000000-0000-0000-0000-0000000000e3', 30);
set test.uid = :pippa;
do $$
declare v_taken int; v_status text;
begin
  select damage_taken, status into v_taken, v_status from public.combatants where name = 'Brown Bear';
  if v_status <> 'down' then raise exception 'FAILED: the bear should be down, is %', v_status; end if;
  if v_taken <> 30 then raise exception 'FAILED: damage taken is %, not 30 (it would reveal max HP)', v_taken; end if;
end $$;

-- 7. "Step away (brb)" only changes your own row.
set test.uid = :pippa;
select public.set_my_away('00000000-0000-0000-0000-0000000000c1', true);
reset role;
do $$ begin
  if not (select away from public.combatants where name = 'Pippa') then
    raise exception 'FAILED: brb did not mark Pippa away';
  end if;
  if (select away from public.combatants where name = 'Billie') then
    raise exception 'FAILED: brb changed someone else''s row';
  end if;
end $$;

-- 8. Starting a campaign: anyone at the table, at any session; not outsiders.
set role authenticated;
set test.uid = :olive;
do $$ begin
  begin
    perform public.start_campaign('00000000-0000-0000-0000-0000000000c1', '', 1);
    raise exception 'FAILED: an outsider started a campaign';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;
set test.uid = :billie;
select public.start_campaign('00000000-0000-0000-0000-0000000000c1', 'Season 2', 12);
reset role;
do $$ begin
  if (select (campaign_number, session_number) from public.game_tables
      where id = '00000000-0000-0000-0000-0000000000c1') is distinct from (2, 12) then
    raise exception 'FAILED: the new campaign did not start at session 12';
  end if;
end $$;

-- 9. Monster concentration lives in the DM-only row (checked in 1).
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_name = 'combatant_secrets' and column_name = 'concentration') then
    raise exception 'FAILED: monster concentration is not in the DM-only table';
  end if;
end $$;

-- DM notes: only the table's DM can read, add, change or delete them.
reset role;
set role authenticated;
set test.uid = :dm;
insert into public.dm_notes (table_id, category, title) values
  ('00000000-0000-0000-0000-0000000000c1', 'plot', 'The duke is the villain');
set test.uid = :pippa;
update public.dm_notes set title = 'Changed by a player';
delete from public.dm_notes;
do $$ begin
  if exists (select 1 from public.dm_notes) then
    raise exception 'FAILED: a player can read the DM''s notes';
  end if;
  begin
    insert into public.dm_notes (table_id, title) values ('00000000-0000-0000-0000-0000000000c1', 'Planted');
    raise exception 'FAILED: a player added a DM note';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;
set test.uid = :dm;
do $$ begin
  if (select array_agg(title) from public.dm_notes) is distinct from array['The duke is the villain'] then
    raise exception 'FAILED: the DM''s note was lost or changed';
  end if;
end $$;

-- The DM gives an item; a player can't use that door, and "No thanks" removes it.
set test.uid = :pippa;
do $$ begin
  begin
    perform public.dm_give_item('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000b', '{"name": "Fake"}');
    raise exception 'FAILED: a player gave an item as the DM';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;
set test.uid = :dm;
select public.dm_give_item('00000000-0000-0000-0000-0000000000c1', :pippa, '{"name": "Moon blade", "quantity": 1}');
set test.uid = :pippa;
select public.return_gift((select id from public.item_gifts where item ->> 'name' = 'Moon blade'));
do $$ begin
  if exists (select 1 from public.item_gifts where item ->> 'name' = 'Moon blade') then
    raise exception 'FAILED: a declined DM gift stayed in the gift box';
  end if;
end $$;

-- 10. Deleting your own account: only you, only yours, and it takes your
-- things with it without touching anyone else's.
reset role;
insert into public.characters (id, user_id, data) values
  ('00000000-0000-0000-0000-0000000000f2', :olive, '{"name": "Olive''s hero"}');

set role anon;
set test.uid = '';
do $$ begin
  begin
    perform public.delete_my_account();
    raise exception 'FAILED: a signed-out visitor deleted an account';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;

set role authenticated;
set test.uid = :olive;
select public.delete_my_account();
reset role;
do $$ begin
  if exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000f') then
    raise exception 'FAILED: the account was not deleted';
  end if;
  if exists (select 1 from public.characters where user_id = '00000000-0000-0000-0000-00000000000f') then
    raise exception 'FAILED: the deleted account''s characters were left behind';
  end if;
  if not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000000a1')
     or not exists (select 1 from public.characters where id = '00000000-0000-0000-0000-0000000000a2') then
    raise exception 'FAILED: deleting one account touched someone else''s';
  end if;
end $$;

-- Players can start the next session, but only one step at a time, and only
-- at their own table. They can remind the DM, but not spam them.
reset role;
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000e1');
update public.game_tables set session_number = 2 where id = :tbl;

set role anon;
set test.uid = '';
do $$ begin
  begin
    perform public.start_next_session('00000000-0000-0000-0000-0000000000c1', 2);
    raise exception 'FAILED: a signed-out visitor started a session';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;

set role authenticated;
set test.uid = '00000000-0000-0000-0000-0000000000e1';
do $$ begin
  begin
    perform public.start_next_session('00000000-0000-0000-0000-0000000000c1', 2);
    raise exception 'FAILED: someone outside the table started its session';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
  begin
    perform public.remind_dm('00000000-0000-0000-0000-0000000000c1', 'end_fight');
    raise exception 'FAILED: someone outside the table reminded its DM';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;

set test.uid = :pippa;
do $$ begin
  if not public.start_next_session('00000000-0000-0000-0000-0000000000c1', 2) then
    raise exception 'FAILED: a player could not start the next session';
  end if;
  -- A second tap from the same starting point does nothing.
  if public.start_next_session('00000000-0000-0000-0000-0000000000c1', 2) then
    raise exception 'FAILED: a double tap skipped a session';
  end if;
  if not public.remind_dm('00000000-0000-0000-0000-0000000000c1', 'end_fight') then
    raise exception 'FAILED: a player could not remind the DM';
  end if;
  if public.remind_dm('00000000-0000-0000-0000-0000000000c1', 'end_fight') then
    raise exception 'FAILED: the same reminder went out twice in a minute';
  end if;
  if not public.remind_dm('00000000-0000-0000-0000-0000000000c1', 'start_session') then
    raise exception 'FAILED: a different reminder was blocked';
  end if;
end $$;
reset role;
do $$ begin
  if (select session_number from public.game_tables where id = '00000000-0000-0000-0000-0000000000c1') <> 3 then
    raise exception 'FAILED: the session did not move up by exactly one';
  end if;
  if not exists (select 1 from public.table_events
                 where table_id = '00000000-0000-0000-0000-0000000000c1'
                   and kind = 'reminder' and message = '⏰ Pippa reminds the DM to end the fight.') then
    raise exception 'FAILED: the reminder did not reach the activity log';
  end if;
end $$;

-- Companions: a player brings one into the fight; it shares their initiative,
-- goes right after them, and the player can end its turn and send it away.
-- Nobody else's player can.
reset role;
update public.game_tables
   set combat_active = true, round = 1, current_combatant_id = '00000000-0000-0000-0000-0000000000a3'
 where id = '00000000-0000-0000-0000-0000000000c1';
update public.combatants set initiative = 15, away = false where id = '00000000-0000-0000-0000-0000000000a3'; -- Pippa
update public.combatants set initiative = 15, away = false where id = '00000000-0000-0000-0000-0000000000b3'; -- Billie
update public.combatants set initiative = 10, status = 'healthy' where id = '00000000-0000-0000-0000-0000000000e3'; -- bear

set role authenticated;
set test.uid = '00000000-0000-0000-0000-0000000000e1';
do $$ begin
  begin
    perform public.bring_companion('00000000-0000-0000-0000-0000000000c1', 'Sneaky', 10);
    raise exception 'FAILED: someone outside the table brought a companion';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;

set test.uid = :pippa;
select public.bring_companion('00000000-0000-0000-0000-0000000000c1', 'Fey Spirit', 30, 30, 12) \gset fey_
do $$ begin
  begin
    perform public.bring_companion('00000000-0000-0000-0000-0000000000c1', 'Fey Spirit', 30);
    raise exception 'FAILED: the same companion joined twice';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;

reset role;
do $$
declare v_order uuid[]; v_fey uuid;
begin
  select id into v_fey from public.combatants where name = 'Fey Spirit';
  v_order := public.turn_order('00000000-0000-0000-0000-0000000000c1');
  -- Pippa joined before Billie, so: Pippa, her Fey Spirit, Billie, the bear.
  if v_order[1] <> '00000000-0000-0000-0000-0000000000a3' or v_order[2] <> v_fey
     or v_order[3] <> '00000000-0000-0000-0000-0000000000b3' then
    raise exception 'FAILED: the companion is not right after its player (%)', v_order;
  end if;
  if (select initiative from public.combatants where id = v_fey) <> 15 then
    raise exception 'FAILED: the companion did not share its player''s initiative';
  end if;
  if (select max_hp from public.combatant_secrets where combatant_id = v_fey) <> 30 then
    raise exception 'FAILED: the companion''s HP was not kept for the DM';
  end if;
end $$;

-- Billie can't end Pippa's companion's turn; Pippa can end both of hers.
set role authenticated;
set test.uid = :pippa;
select public.end_my_turn('00000000-0000-0000-0000-0000000000c1');
set test.uid = :billie;
do $$ begin
  begin
    perform public.end_my_turn('00000000-0000-0000-0000-0000000000c1');
    raise exception 'FAILED: another player ended someone''s companion''s turn';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
  begin
    perform public.dismiss_companion((select id from public.combatants where name = 'Fey Spirit'));
    raise exception 'FAILED: another player sent someone''s companion away';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;
set test.uid = :pippa;
select public.end_my_turn('00000000-0000-0000-0000-0000000000c1');
reset role;
do $$ begin
  if (select current_combatant_id from public.game_tables where id = '00000000-0000-0000-0000-0000000000c1')
     <> '00000000-0000-0000-0000-0000000000b3' then
    raise exception 'FAILED: ending the companion''s turn did not pass it to the next one';
  end if;
end $$;

-- Companion HP: the DM's damage shows on the companion's row for its player,
-- the player can set it back (kept within 0..max), nobody else can, and a
-- monster's HP stays secret.
do $$ begin
  if (select companion_hp from public.combatants where name = 'Fey Spirit') <> 30
     or (select companion_max_hp from public.combatants where name = 'Fey Spirit') <> 30 then
    raise exception 'FAILED: the companion''s HP was not shown to its player when it joined';
  end if;
end $$;
update public.combatant_secrets set current_hp = 22
 where combatant_id = (select id from public.combatants where name = 'Fey Spirit');
update public.combatant_secrets set current_hp = current_hp
 where combatant_id = '00000000-0000-0000-0000-0000000000e3';
do $$ begin
  if (select companion_hp from public.combatants where name = 'Fey Spirit') <> 22 then
    raise exception 'FAILED: the DM''s damage to a companion did not reach its player';
  end if;
  if (select companion_hp from public.combatants where id = '00000000-0000-0000-0000-0000000000e3') is not null then
    raise exception 'FAILED: a monster''s HP leaked onto its combatants row';
  end if;
end $$;
set role authenticated;
set test.uid = :billie;
do $$ begin
  begin
    perform public.set_companion_hp((select id from public.combatants where name = 'Fey Spirit'), 1);
    raise exception 'FAILED: another player changed someone''s companion''s HP';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
  end;
end $$;
set test.uid = :pippa;
select public.set_companion_hp((select id from public.combatants where name = 'Fey Spirit'), 99);
reset role;
do $$ begin
  if (select current_hp from public.combatant_secrets
       where combatant_id = (select id from public.combatants where name = 'Fey Spirit')) <> 30
     or (select companion_hp from public.combatants where name = 'Fey Spirit') <> 30 then
    raise exception 'FAILED: the player''s HP change did not reach the DM (or went past max)';
  end if;
end $$;

-- Pippa's initiative changes, and the companion's follows; then she sends it away.
update public.combatants set initiative = 18 where id = '00000000-0000-0000-0000-0000000000a3';
do $$ begin
  if (select initiative from public.combatants where name = 'Fey Spirit') <> 18 then
    raise exception 'FAILED: the companion''s initiative did not follow its player';
  end if;
end $$;
set role authenticated;
set test.uid = :pippa;
select public.dismiss_companion((select id from public.combatants where name = 'Fey Spirit'));
reset role;
do $$ begin
  if exists (select 1 from public.combatants where name = 'Fey Spirit') then
    raise exception 'FAILED: the companion was not sent away';
  end if;
end $$;
update public.game_tables set combat_active = false, current_combatant_id = null where id = '00000000-0000-0000-0000-0000000000c1';
