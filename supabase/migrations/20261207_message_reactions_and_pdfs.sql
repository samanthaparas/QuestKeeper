-- Two things for the table:
--
--   1. Reactions on messages: the same five as journal notes. Only the people
--      in a conversation can see or add them, and nobody reacts to their own.
--   2. PDFs in messages and handouts, up to 20 MB. (Pictures are still kept
--      under 5 MB by the app, which shrinks big ones first.)
--
-- Run once in the Supabase SQL editor. It is safe to run again.

create table if not exists public.message_reactions (
  message_id      uuid not null references public.table_messages (id) on delete cascade,
  -- Copied from the message, so the rules and live updates can go by them.
  conversation_id uuid not null references public.table_conversations (id) on delete cascade,
  table_id        uuid not null references public.game_tables (id) on delete cascade,
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  emoji           text not null check (emoji in ('👍', '❤️', '😂', '😮', '🎲')),
  created_at      timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create index if not exists message_reactions_conversation_idx
  on public.message_reactions (conversation_id);

-- Fills in who reacted and where, and checks they may, so the browser can't
-- fake any of it.
create or replace function public.message_reaction_fill_in()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_message public.table_messages;
begin
  new.user_id := (select auth.uid());
  new.created_at := now();

  select * into v_message from public.table_messages where id = new.message_id;
  if not found or not public.can_read_conversation(v_message.conversation_id) then
    raise exception 'You are not in that conversation';
  end if;
  if v_message.sender_id = new.user_id then raise exception 'You can''t react to your own message'; end if;
  new.conversation_id := v_message.conversation_id;
  new.table_id := v_message.table_id;
  return new;
end;
$$;

revoke execute on function public.message_reaction_fill_in() from public, anon, authenticated;

drop trigger if exists message_reaction_fill_in on public.message_reactions;
create trigger message_reaction_fill_in
  before insert on public.message_reactions
  for each row execute function public.message_reaction_fill_in();

alter table public.message_reactions enable row level security;

drop policy if exists "See reactions in your conversations" on public.message_reactions;
create policy "See reactions in your conversations"
  on public.message_reactions for select to authenticated
  using ((select public.can_read_conversation(conversation_id)));

drop policy if exists "React in your conversations" on public.message_reactions;
create policy "React in your conversations"
  on public.message_reactions for insert to authenticated
  with check ((select public.can_read_conversation(conversation_id)));

drop policy if exists "Take back your own message reactions" on public.message_reactions;
create policy "Take back your own message reactions"
  on public.message_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

-- Reactions are only ever added or taken back, never changed.
revoke update on public.message_reactions from authenticated;
grant select, insert, delete on public.message_reactions to authenticated;

-- Live updates (row-level security still decides who receives what).
alter table public.message_reactions replica identity full;
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'message_reactions'
  ) then
    alter publication supabase_realtime add table public.message_reactions;
  end if;
end;
$$;

-- PDFs: both private buckets accept them, with room for a rulebook-sized page
-- or a big map.
update storage.buckets
   set file_size_limit = 20971520,
       allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
 where id in ('table-message-images', 'table-handout-images');

notify pgrst, 'reload schema';
