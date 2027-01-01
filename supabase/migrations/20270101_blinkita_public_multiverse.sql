-- BLINKITA MULTIVERSE
-- Public creator presence, discoverable Circles and public Market references.
-- Additive migration. Does not alter Academy tables or enable cloud sync by itself.
-- Apply only after the base supabase/schema.sql has been installed.

create table if not exists public.blinkita_creator_public_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  locality text not null check (length(trim(locality)) between 1 and 100),
  country text not null check (length(trim(country)) between 1 and 100),
  bio text not null default '' check (length(bio) <= 240),
  is_discoverable boolean not null default false,
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blinkita_public_profile_consent_check
    check (is_discoverable = false or consented_at is not null)
);

create table if not exists public.blinkita_public_circles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  description text not null default '' check (length(description) <= 500),
  visibility text not null default 'private'
    check (visibility in ('private', 'invite-only', 'discoverable')),
  status text not null default 'active'
    check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blinkita_public_circles_owner_idx
  on public.blinkita_public_circles(owner_user_id, updated_at desc);

create table if not exists public.blinkita_circle_public_listings (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.blinkita_public_circles(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  listing_id text not null check (length(trim(listing_id)) between 1 and 160),
  title text not null check (length(trim(title)) between 1 and 120),
  category text not null default '' check (length(category) <= 60),
  public_url text not null default '' check (length(public_url) <= 500 and (public_url = '' or public_url ~ '^https://')),
  status text not null default 'published' check (status = 'published'),
  visibility text not null default 'public' check (visibility = 'public'),
  shared_at timestamptz not null default now(),
  unique (circle_id, listing_id)
);

create index if not exists blinkita_circle_public_listings_circle_idx
  on public.blinkita_circle_public_listings(circle_id, shared_at desc);

create or replace function public.blinkita_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists blinkita_public_profiles_touch_updated_at
  on public.blinkita_creator_public_profiles;
create trigger blinkita_public_profiles_touch_updated_at
before update on public.blinkita_creator_public_profiles
for each row execute function public.blinkita_touch_updated_at();

drop trigger if exists blinkita_public_circles_touch_updated_at
  on public.blinkita_public_circles;
create trigger blinkita_public_circles_touch_updated_at
before update on public.blinkita_public_circles
for each row execute function public.blinkita_touch_updated_at();

alter table public.blinkita_creator_public_profiles enable row level security;
alter table public.blinkita_public_circles enable row level security;
alter table public.blinkita_circle_public_listings enable row level security;

-- A public profile exposes only the deliberately curated fields in this table.
drop policy if exists "Public can view discoverable creator profiles"
  on public.blinkita_creator_public_profiles;
create policy "Public can view discoverable creator profiles"
on public.blinkita_creator_public_profiles
for select to anon, authenticated
using (is_discoverable = true);

drop policy if exists "Creators manage their own public profile"
  on public.blinkita_creator_public_profiles;
create policy "Creators manage their own public profile"
on public.blinkita_creator_public_profiles
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Only active discoverable Circles belonging to a discoverable creator are public.
drop policy if exists "Public can view discoverable Circles"
  on public.blinkita_public_circles;
create policy "Public can view discoverable Circles"
on public.blinkita_public_circles
for select to anon, authenticated
using (
  status = 'active'
  and visibility = 'discoverable'
  and exists (
    select 1 from public.blinkita_creator_public_profiles p
    where p.user_id = owner_user_id
      and p.is_discoverable = true
  )
);

drop policy if exists "Creators manage their own Circles"
  on public.blinkita_public_circles;
create policy "Creators manage their own Circles"
on public.blinkita_public_circles
for all to authenticated
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

-- A listing reference is public only inside an active discoverable Circle
-- owned by the same authenticated creator with an active public profile.
drop policy if exists "Public can view published Circle listings"
  on public.blinkita_circle_public_listings;
create policy "Public can view published Circle listings"
on public.blinkita_circle_public_listings
for select to anon, authenticated
using (
  status = 'published'
  and visibility = 'public'
  and exists (
    select 1
    from public.blinkita_public_circles c
    join public.blinkita_creator_public_profiles p
      on p.user_id = c.owner_user_id
    where c.id = circle_id
      and c.owner_user_id = blinkita_circle_public_listings.owner_user_id
      and c.status = 'active'
      and c.visibility = 'discoverable'
      and p.is_discoverable = true
  )
);

drop policy if exists "Creators manage their own Circle listing references"
  on public.blinkita_circle_public_listings;
create policy "Creators manage their own Circle listing references"
on public.blinkita_circle_public_listings
for all to authenticated
using (
  owner_user_id = auth.uid()
  and exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
)
with check (
  owner_user_id = auth.uid()
  and exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id
      and c.owner_user_id = auth.uid()
      and c.visibility = 'discoverable'
      and c.status = 'active'
  )
);

-- Deliberately no public access to Circle membership, invitations,
-- private drafts, prices, account email addresses or internal creator data.
