-- BLINKITA MULTIVERSE installation verification.
-- Run after migrations 20270101 through 20270107 in the Supabase SQL Editor.
-- Read-only: this script checks the installed schema and does not modify it.

do $verify$
declare
  missing_tables text[];
  rls_disabled_tables text[];
  missing_functions text[];
  missing_policies text[];
  realtime_enabled boolean;
  invitation_update_policy boolean;
  private_anon_policy boolean;
  living_time_trigger boolean;
  living_time_owner_policy boolean;
begin
  select array_agg(required.table_name order by required.table_name)
  into missing_tables
  from (values
    ('blinkita_creator_public_profiles'),
    ('blinkita_public_circles'),
    ('blinkita_circle_public_listings'),
    ('blinkita_creator_identity_links'),
    ('blinkita_circle_memberships'),
    ('blinkita_circle_invitations'),
    ('blinkita_circle_messages'),
    ('blinkita_creator_living_time_notes')
  ) as required(table_name)
  left join pg_class c
    on c.relname = required.table_name
   and c.relnamespace = 'public'::regnamespace
   and c.relkind in ('r', 'p')
  where c.oid is null;

  if missing_tables is not null then
    raise exception 'BLINKITA MULTIVERSE verification failed. Missing tables: %', array_to_string(missing_tables, ', ');
  end if;

  select array_agg(required.table_name order by required.table_name)
  into rls_disabled_tables
  from (values
    ('blinkita_creator_public_profiles'),
    ('blinkita_public_circles'),
    ('blinkita_circle_public_listings'),
    ('blinkita_creator_identity_links'),
    ('blinkita_circle_memberships'),
    ('blinkita_circle_invitations'),
    ('blinkita_circle_messages'),
    ('blinkita_creator_living_time_notes')
  ) as required(table_name)
  join pg_class c
    on c.relname = required.table_name
   and c.relnamespace = 'public'::regnamespace
  where c.relrowsecurity is distinct from true;

  if rls_disabled_tables is not null then
    raise exception 'BLINKITA MULTIVERSE verification failed. RLS is not enabled on: %', array_to_string(rls_disabled_tables, ', ');
  end if;

  select array_agg(required.signature order by required.signature)
  into missing_functions
  from (values
    ('blinkita_is_circle_member(uuid,uuid)', 'blinkita_is_circle_member', 2),
    ('blinkita_accept_circle_invitation(text)', 'blinkita_accept_circle_invitation', 1),
    ('blinkita_revoke_circle_invitation(uuid)', 'blinkita_revoke_circle_invitation', 1)
  ) as required(signature, function_name, argument_count)
  where not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = required.function_name
      and p.pronargs = required.argument_count
      and p.prosecdef = true
      and has_function_privilege('authenticated', p.oid, 'EXECUTE')
  );

  if missing_functions is not null then
    raise exception 'BLINKITA MULTIVERSE verification failed. Missing or incorrectly secured functions: %', array_to_string(missing_functions, ', ');
  end if;

  select exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'blinkita_circle_messages'
  ) into realtime_enabled;

  if not realtime_enabled then
    raise exception 'BLINKITA MULTIVERSE verification failed. blinkita_circle_messages is not in supabase_realtime.';
  end if;

  select exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'blinkita_circle_invitations'
      and cmd in ('UPDATE', 'ALL')
  ) into invitation_update_policy;

  if invitation_update_policy then
    raise exception 'BLINKITA MULTIVERSE verification failed. Direct invitation UPDATE policy still exists.';
  end if;

  select exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'blinkita_creator_identity_links',
        'blinkita_circle_memberships',
        'blinkita_circle_invitations',
        'blinkita_circle_messages',
        'blinkita_creator_living_time_notes'
      )
      and (
        'anon'::name = any(roles)
        or 'public'::name = any(roles)
      )
  ) into private_anon_policy;

  if private_anon_policy then
    raise exception 'BLINKITA MULTIVERSE verification failed. An anon or PUBLIC policy exists on a private account, discussion or Living Time notes table.';
  end if;

  select exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'blinkita_creator_living_time_notes'
      and policyname = 'Creators manage their own Living Time notes'
      and cmd = 'ALL'
      and 'authenticated'::name = any(roles)
      and position('auth.uid()' in coalesce(qual, '')) > 0
      and position('auth.uid()' in coalesce(with_check, '')) > 0
  ) into living_time_owner_policy;

  if not living_time_owner_policy then
    raise exception 'BLINKITA MULTIVERSE verification failed. Living Time notes do not have the expected authenticated owner-only RLS policy.';
  end if;

  select exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace pn on pn.oid = p.pronamespace
    where n.nspname = 'public'
      and c.relname = 'blinkita_creator_living_time_notes'
      and t.tgname = 'blinkita_living_time_notes_touch_updated_at'
      and not t.tgisinternal
      and pn.nspname = 'public'
      and p.proname = 'blinkita_touch_updated_at'
  ) into living_time_trigger;

  if not living_time_trigger then
    raise exception 'BLINKITA MULTIVERSE verification failed. Living Time notes updated_at trigger is missing or incorrectly attached.';
  end if;

  raise notice 'BLINKITA MULTIVERSE verification passed: required tables, RLS, protected functions, private-table policies, Living Time notes trigger and Circle Realtime publication are present.';
end;
$verify$;
