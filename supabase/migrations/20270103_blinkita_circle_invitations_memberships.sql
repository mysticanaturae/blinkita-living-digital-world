-- BLINKITA MULTIVERSE Circle invitations and memberships
-- Invite tokens are stored only as SHA-256 hashes. Acceptance is an authenticated,
-- atomic database operation; browser clients cannot create membership rows directly.

create table if not exists public.blinkita_circle_memberships (
  circle_id uuid not null references public.blinkita_public_circles(id) on delete cascade,
  member_user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (circle_id, member_user_id)
);

create index if not exists blinkita_circle_memberships_member_idx
  on public.blinkita_circle_memberships(member_user_id, joined_at desc);

create table if not exists public.blinkita_circle_invitations (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.blinkita_public_circles(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_by uuid references auth.users(id) on delete cascade,
  accepted_at timestamptz,
  revoked_at timestamptz,
  constraint blinkita_circle_invitation_expiry_check check (expires_at > created_at),
  constraint blinkita_circle_invitation_acceptance_check
    check ((accepted_by is null and accepted_at is null) or (accepted_by is not null and accepted_at is not null))
);

create index if not exists blinkita_circle_invitations_circle_idx
  on public.blinkita_circle_invitations(circle_id, created_at desc);

alter table public.blinkita_circle_memberships enable row level security;
alter table public.blinkita_circle_invitations enable row level security;

-- Members can see only their own membership rows. Circle owners can see the
-- member list for Circles they own; only owners can remove other members.
drop policy if exists "Members and Circle owners can view memberships"
  on public.blinkita_circle_memberships;
create policy "Members and Circle owners can view memberships"
on public.blinkita_circle_memberships
for select to authenticated
using (
  member_user_id = auth.uid()
  or exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
);

drop policy if exists "Members can leave their own Circles"
  on public.blinkita_circle_memberships;
create policy "Members can leave their own Circles"
on public.blinkita_circle_memberships
for delete to authenticated
using (member_user_id = auth.uid());

drop policy if exists "Circle owners can remove members"
  on public.blinkita_circle_memberships;
create policy "Circle owners can remove members"
on public.blinkita_circle_memberships
for delete to authenticated
using (
  exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
);

-- Invitation rows and hashes are visible only to the owning Circle account.
-- Separate policies allow owners to revoke old links even after changing visibility.
drop policy if exists "Circle owners manage invitations"
  on public.blinkita_circle_invitations;
drop policy if exists "Circle owners read invitations"
  on public.blinkita_circle_invitations;
drop policy if exists "Circle owners create invitations"
  on public.blinkita_circle_invitations;
drop policy if exists "Circle owners update invitations"
  on public.blinkita_circle_invitations;
drop policy if exists "Circle owners delete invitations"
  on public.blinkita_circle_invitations;

create policy "Circle owners read invitations"
on public.blinkita_circle_invitations
for select to authenticated
using (
  exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
);

create policy "Circle owners create invitations"
on public.blinkita_circle_invitations
for insert to authenticated
with check (
  invited_by = auth.uid()
  and exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id
      and c.owner_user_id = auth.uid()
      and c.status = 'active'
      and c.visibility = 'invite-only'
  )
);

create policy "Circle owners update invitations"
on public.blinkita_circle_invitations
for update to authenticated
using (
  exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
);

create policy "Circle owners delete invitations"
on public.blinkita_circle_invitations
for delete to authenticated
using (
  exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
);

-- SECURITY DEFINER avoids a circular RLS dependency between Circle visibility
-- and membership visibility while still checking the authenticated account.
create or replace function public.blinkita_is_circle_member(p_circle_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select p_user_id = auth.uid() and exists (
    select 1 from public.blinkita_circle_memberships m
    where m.circle_id = p_circle_id and m.member_user_id = auth.uid()
  );
$fn$;

revoke all on function public.blinkita_is_circle_member(uuid, uuid) from public;
grant execute on function public.blinkita_is_circle_member(uuid, uuid) to authenticated;

-- A member can read a Circle after successfully accepting an invitation.
drop policy if exists "Members can view joined Circles"
  on public.blinkita_public_circles;
create policy "Members can view joined Circles"
on public.blinkita_public_circles
for select to authenticated
using (public.blinkita_is_circle_member(id, auth.uid()));

-- The invitation token is checked and consumed atomically. The caller's identity
-- comes exclusively from auth.uid(); clients cannot nominate another member.
create or replace function public.blinkita_accept_circle_invitation(p_token_hash text)
returns table(circle_id uuid, circle_name text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_invitation public.blinkita_circle_invitations%rowtype;
  v_circle public.blinkita_public_circles%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sign in to your BLINKITA account before accepting an invitation.';
  end if;

  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'This Circle invitation is invalid.';
  end if;

  select * into v_invitation
  from public.blinkita_circle_invitations i
  where i.token_hash = p_token_hash
  for update;

  if not found or v_invitation.revoked_at is not null or v_invitation.expires_at <= now() then
    raise exception 'This Circle invitation is invalid, expired or has been revoked.';
  end if;

  select * into v_circle
  from public.blinkita_public_circles c
  where c.id = v_invitation.circle_id
    and c.status = 'active'
    and c.visibility = 'invite-only';

  if not found then
    raise exception 'This Circle is no longer accepting invitations.';
  end if;

  -- Safe retry support for browser reloads and React development StrictMode.
  if v_invitation.accepted_at is not null then
    if v_invitation.accepted_by = v_user_id then
      return query select v_circle.id, v_circle.name;
      return;
    end if;
    raise exception 'This Circle invitation has already been used.';
  end if;

  if v_circle.owner_user_id = v_user_id then
    raise exception 'You already own this Circle.';
  end if;

  insert into public.blinkita_circle_memberships(circle_id, member_user_id)
  values (v_circle.id, v_user_id)
  on conflict (circle_id, member_user_id) do nothing;

  update public.blinkita_circle_invitations
  set accepted_by = v_user_id, accepted_at = now()
  where id = v_invitation.id;

  return query select v_circle.id, v_circle.name;
end;
$$;

revoke all on function public.blinkita_accept_circle_invitation(text) from public;
grant execute on function public.blinkita_accept_circle_invitation(text) to authenticated;

-- No anon policy is created for invitations or memberships.
