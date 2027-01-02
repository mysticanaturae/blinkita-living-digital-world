# BLINKITA MULTIVERSE · Supabase setup and verification

This guide prepares the Supabase database for account-linked Creator profiles, cloud Circles, private invitations, Circle discussions and live message updates.

## Before you begin

- Open the correct Supabase project and confirm its Project URL.
- Keep the `service_role` key out of the browser and out of the repository.
- Use the Supabase SQL Editor with an administrator-level database session.
- Apply one file at a time, in the order below. Wait for a successful result before continuing.
- These SQL files are not run automatically by the application.

## Installation order

1. `supabase/schema.sql` — base BLINKITA Academy schema. Run only if the base schema has not already been installed. The file also contains corrected PL/pgSQL dollar quoting for its reviewer-protection trigger and certificate constraint block.
2. `supabase/migrations/20270101_blinkita_public_multiverse.sql` — curated public Creator profiles, discoverable Circles and public listing references.
3. `supabase/migrations/20270102_blinkita_creator_identity_links.sql` — private local Creator-to-account identity link.
4. `supabase/migrations/20270103_blinkita_circle_invitations_memberships.sql` — Circle membership, one-use invitation tokens and authenticated invitation acceptance.
5. `supabase/migrations/20270104_blinkita_circle_discussions.sql` — private text messages and owner/member policies.
6. `supabase/migrations/20270105_blinkita_circle_realtime.sql` — ensures the `supabase_realtime` publication exists and adds the messages table.
7. `supabase/migrations/20270106_blinkita_circle_invitation_integrity.sql` — removes direct invitation-row updates and adds a narrowly scoped owner-only revocation function.
8. `supabase/migrations/20270107_blinkita_creator_living_time_notes.sql` — adds private, account-owned Living Time day and Moon notes with owner-only Row Level Security.

If the base schema was previously attempted and failed, first inspect the database rather than blindly rerunning it. The base file uses `create table if not exists` and replaces its policies/triggers, but the correct starting point should still be confirmed.

## Post-install verification

After all seven migrations have completed, run `supabase/verify_multiverse_setup.sql` in the Supabase SQL Editor. This read-only verification script checks that all eight required tables exist, RLS is enabled on each, the three protected invitation/member functions are present and executable by authenticated users, Circle messages are included in the Realtime publication, direct invitation UPDATE policies are absent, private identity/membership/invitation/message/Living Time notes tables have no anon or PUBLIC policies, and Living Time notes have the expected authenticated owner-only policy and `updated_at` trigger. It raises an error at the first failed check and emits a success notice only when all checks pass.

The individual queries below remain available when you need to inspect a particular part of the installation.

Run this read-only query in the SQL Editor. It checks that the expected tables exist and that Row Level Security is enabled.

```sql
select
  t.tablename,
  t.rowsecurity as rls_enabled
from pg_tables t
where t.schemaname = 'public'
  and t.tablename in (
    'blinkita_creator_public_profiles',
    'blinkita_public_circles',
    'blinkita_circle_public_listings',
    'blinkita_creator_identity_links',
    'blinkita_circle_memberships',
    'blinkita_circle_invitations',
    'blinkita_circle_messages',
    'blinkita_creator_living_time_notes'
  )
order by t.tablename;
```

Every listed table should be present and report `rls_enabled = true`.

Check the security-definer functions:

```sql
select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as arguments,
  p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'blinkita_is_circle_member',
    'blinkita_accept_circle_invitation',
    'blinkita_revoke_circle_invitation'
  )
order by p.proname;
```

All three functions should exist and report `security_definer = true`.

Check Realtime publication membership:

```sql
select pubname, schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename = 'blinkita_circle_messages';
```

This query should return one row. Migration 20270105 creates the publication if it is missing and adds the messages table. If the query returns none, review the migration result and the Supabase database logs.

Check the invitation update policy has been removed:

```sql
select policyname, cmd
from pg_policies
where schemaname = 'public'
  and tablename = 'blinkita_circle_invitations'
order by policyname;
```

Expected invitation policies are owner read, create and delete. There should be no UPDATE policy. Revocation is performed through `blinkita_revoke_circle_invitation(uuid)`.

## End-to-end acceptance test

After the schema verification passes, follow `supabase/BLINKITA_MULTIVERSE_ACCEPTANCE_TEST.md` with three dedicated test accounts (Circle owner, invited member and unrelated account) in separate browser profiles. It covers Creator consent, Circle visibility, invitation lifecycle, membership, bidirectional Realtime INSERT/UPDATE/DELETE delivery, reconnect behavior, direct RLS denial for non-members and anonymous visitors, and private Living Time note ownership, conflict handling and account isolation. This is a manual test protocol; do not treat the project as acceptance-tested until the scenarios have actually been run and recorded.

## Application configuration

Set these environment variables in the hosting environment used by the app:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

The app validates the Project URL as HTTPS on a `*.supabase.co` host. Never use a service-role key in either variable.

## Functional acceptance checklist

After migrations are applied and the app is configured, test with two separate authenticated accounts:

1. Account A links its local Creator identity and saves a private Creator profile.
2. Account A creates an invite-only Circle and generates an invitation.
3. Account B signs in and accepts the invitation once.
4. Account B can see the joined Circle and read/post messages.
5. Account A sees Account B's message arrive in the open discussion without manual refresh.
6. Account B edits and deletes its own message; Account A sees both changes arrive.
7. Account A revokes a second unused invitation. The same link can no longer be accepted.
8. A third account that is not a member cannot read or post to the private Circle.
9. An anonymous visitor can see only Creator profiles and Circles deliberately made discoverable, never invitations, memberships or messages.

Use separate browser profiles or private windows for the accounts. Do not test all roles in one browser session.

## Current boundaries

- Applying these migrations does not deploy the frontend.
- Existing browser-local Circles and data are not migrated.
- No invitation email delivery, attachments, reactions or push notifications are included.
- Market listing writes remain disabled until ownership can be verified against the actual Market source.
- Realtime depends on the Supabase Realtime service being enabled for the project and the messages table being present in its publication.
