-- Private, account-owned Living Time notes.
-- Each day or Moon note is a separate row scoped to auth.uid().
create table if not exists public.blinkita_creator_living_time_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note_type text not null check (note_type in ('day', 'moon')),
  note_date date not null,
  note_text text not null check (length(trim(note_text)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, note_type, note_date)
);

create index if not exists blinkita_creator_living_time_notes_owner_date_idx
  on public.blinkita_creator_living_time_notes(user_id, note_date);

alter table public.blinkita_creator_living_time_notes enable row level security;

drop policy if exists "Creators manage their own Living Time notes"
  on public.blinkita_creator_living_time_notes;
create policy "Creators manage their own Living Time notes"
on public.blinkita_creator_living_time_notes
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop trigger if exists blinkita_living_time_notes_touch_updated_at
  on public.blinkita_creator_living_time_notes;
create trigger blinkita_living_time_notes_touch_updated_at
before update on public.blinkita_creator_living_time_notes
for each row execute function public.blinkita_touch_updated_at();

comment on table public.blinkita_creator_living_time_notes is
  'Private Creator-owned day and Moon notes for BLINKITA Living Time. Never exposed through public profile or Circle APIs.';
