-- BLINKITA MULTIVERSE Circle discussions
-- Text-only discussions are visible to Circle owners and accepted members only.

create table if not exists public.blinkita_circle_messages (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.blinkita_public_circles(id) on delete cascade,
  author_user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz
);

create index if not exists blinkita_circle_messages_timeline_idx
  on public.blinkita_circle_messages(circle_id, created_at desc);

create or replace function public.blinkita_guard_circle_message_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.circle_id <> old.circle_id
    or new.author_user_id <> old.author_user_id
    or new.created_at <> old.created_at then
    raise exception 'Circle message ownership and location cannot be changed.';
  end if;
  new.updated_at := now();
  new.edited_at := now();
  return new;
end;
$$;

drop trigger if exists blinkita_circle_message_update_guard on public.blinkita_circle_messages;
create trigger blinkita_circle_message_update_guard
before update on public.blinkita_circle_messages
for each row execute function public.blinkita_guard_circle_message_update();

alter table public.blinkita_circle_messages enable row level security;

drop policy if exists "Circle owners and members read messages" on public.blinkita_circle_messages;
create policy "Circle owners and members read messages"
on public.blinkita_circle_messages
for select to authenticated
using (
  exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id
      and c.status = 'active'
      and (
        c.owner_user_id = auth.uid()
        or public.blinkita_is_circle_member(c.id, auth.uid())
      )
  )
);

drop policy if exists "Circle owners and members create messages" on public.blinkita_circle_messages;
create policy "Circle owners and members create messages"
on public.blinkita_circle_messages
for insert to authenticated
with check (
  author_user_id = auth.uid()
  and exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id
      and c.status = 'active'
      and (
        c.owner_user_id = auth.uid()
        or public.blinkita_is_circle_member(c.id, auth.uid())
      )
  )
);

drop policy if exists "Authors edit their own Circle messages" on public.blinkita_circle_messages;
create policy "Authors edit their own Circle messages"
on public.blinkita_circle_messages
for update to authenticated
using (author_user_id = auth.uid())
with check (
  author_user_id = auth.uid()
  and exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id
      and c.status = 'active'
      and (
        c.owner_user_id = auth.uid()
        or public.blinkita_is_circle_member(c.id, auth.uid())
      )
  )
);

drop policy if exists "Authors and Circle owners delete messages" on public.blinkita_circle_messages;
create policy "Authors and Circle owners delete messages"
on public.blinkita_circle_messages
for delete to authenticated
using (
  author_user_id = auth.uid()
  or exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
);

-- No anon policy: messages are never part of the public Creator directory.
