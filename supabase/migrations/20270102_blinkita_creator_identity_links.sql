-- BLINKITA MULTIVERSE identity linking
-- A private association between one local Creator identity and the signed-in account.
-- No local Circle, Ambassador or Market records are copied by this migration.

create table if not exists public.blinkita_creator_identity_links (
  user_id uuid not null references auth.users(id) on delete cascade,
  local_creator_id text not null unique check (length(trim(local_creator_id)) between 1 and 160),
  linked_at timestamptz not null default now(),
  primary key (user_id, local_creator_id)
);

alter table public.blinkita_creator_identity_links enable row level security;

drop policy if exists "Creators manage their own identity links"
  on public.blinkita_creator_identity_links;
create policy "Creators manage their own identity links"
on public.blinkita_creator_identity_links
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- The table is intentionally private. It has no anon policy and exposes no
-- local Creator identifiers to public profile or discovery queries.
