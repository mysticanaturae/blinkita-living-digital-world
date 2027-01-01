-- BLINKITA MULTIVERSE invitation integrity hardening.
-- Owners may revoke an unused invitation, but cannot rewrite its token,
-- expiry, inviter, or acceptance history through direct table updates.

drop policy if exists "Circle owners update invitations"
  on public.blinkita_circle_invitations;

create or replace function public.blinkita_revoke_circle_invitation(p_invitation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_updated integer := 0;
begin
  if v_user_id is null then
    raise exception 'Sign in to your BLINKITA account before revoking an invitation.';
  end if;

  update public.blinkita_circle_invitations i
  set revoked_at = now()
  from public.blinkita_public_circles c
  where i.id = p_invitation_id
    and c.id = i.circle_id
    and c.owner_user_id = v_user_id
    and i.accepted_at is null
    and i.revoked_at is null;

  get diagnostics v_updated = row_count;
  if v_updated = 0 then
    raise exception 'This invitation cannot be revoked. It may already be accepted, revoked, or unavailable.';
  end if;

  return true;
end;
$$;

revoke all on function public.blinkita_revoke_circle_invitation(uuid) from public;
grant execute on function public.blinkita_revoke_circle_invitation(uuid) to authenticated;
