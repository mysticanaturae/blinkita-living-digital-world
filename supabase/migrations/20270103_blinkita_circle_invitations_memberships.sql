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
  expires_at timestamptz not null,
  accepted_by uuid references auth.users(id) on delete set null,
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
drop policy if exists "Circle owners manage invitations"
  on public.blinkita_circle_invitations;
create policy "Circle owners manage invitations"
on public.blinkita_circle_invitations
for all to authenticated
using (
  invited_by = auth.uid()
  and exists (
    select 1 from public.blinkita_public_circles c
    where c.id = circle_id and c.owner_user_id = auth.uid()
  )
)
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

-- A member can read a Circle after successfully accepting an invitation.
drop policy if exists "Members can view joined Circles"
  on public.blinkita_public_circles;
create policy "Members can view joined Circles"
on public.blinkita_public_circles
for select to authenticated
using (
  exists (
    select 1 from public.blinkita_circle_memberships m
    where m.circle_id = id and m.member_user_id = auth.uid()
  )
);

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
    and i.accepted_at is null
    and i.revoked_at is null
    and i.expires_at > now()
  for update;

  if not found then
    raise exception 'This Circle invitation is invalid, expired or has already been used.';
  end if;

  select * into v_circle
  from public.blinkita_public_circles c
  where c.id = v_invitation.circle_id
    and c.status = 'active'
    and c.visibility = 'invite-only';

  if not found then
    raise exception 'This Circle is no longer accepting invitations.';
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
