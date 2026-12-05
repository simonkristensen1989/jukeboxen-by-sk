-- Jukeboxen v0.8: atomic dequeue for the public iPad player.
-- Run this once in Supabase SQL Editor after the queue_items table and admin policies exist.
create or replace function public.jukebox_take_next()
returns setof public.queue_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_item public.queue_items;
begin
  select * into next_item
  from public.queue_items
  order by position asc, added_at asc
  for update skip locked
  limit 1;

  if not found then
    return;
  end if;

  delete from public.queue_items where id = next_item.id;
  return next next_item;
  return;
end;
$$;

grant execute on function public.jukebox_take_next() to anon, authenticated;


-- Secure remote skip: only authenticated Jukebox admins may send the broadcast.
-- The public iPad client may subscribe to this one control topic, but cannot publish.
drop policy if exists "Public can receive jukebox controls" on realtime.messages;
drop policy if exists "Admins can send jukebox controls" on realtime.messages;

create policy "Public can receive jukebox controls"
on realtime.messages for select
to anon, authenticated
using (realtime.topic() = 'jukebox-control');

create policy "Admins can send jukebox controls"
on realtime.messages for insert
to authenticated
with check (realtime.topic() = 'jukebox-control' and public.is_jukebox_admin());
