# Younique ↔ BLINKITA OS compatibility boundary

Status: read-only audit completed on 2027-01-02. This document records the integration boundary before any shared-database changes.

## Non-negotiable safety boundary

The Supabase project currently used by Younique and `koledar2027.blinkita.si` remains the source of truth for authentication and existing Younique account data.

Until a separate migration plan is reviewed and explicitly approved:

- Do not alter, rename, drop, backfill, or recreate existing Younique tables.
- Do not alter existing Auth configuration, triggers, functions, policies, or secrets.
- Do not apply BLINKITA MULTIVERSE migrations to the shared project.
- Do not run `supabase/schema.sql` against the shared project. It is an Academy foundation script and installs additional tables, functions, policies, and an Auth user trigger; it is not a harmless prerequisite for the Younique bridge.
- Do not deploy the 232-commit development branch to production as one release.
- Keep all ongoing implementation work on `work/multiverse-account-link` until each release slice is reviewed and tested.

## Confirmed existing Younique data

The connected Supabase project is active and already contains:

- `younique_profiles`: `id`, `full_name`, `avatar_url`, timestamps.
- `younique_memberships`: `user_id`, `plan`, `status`, provider/subscription metadata, current period end, timestamps.
- `natal_profiles`: existing personal profile data, including birth information and location/time metadata.

RLS is enabled on all three tables.

Observed Younique policies:
- Authenticated users can read only their own Younique profile.
- Authenticated users can update only their own Younique profile.
- Authenticated users can read only their own Younique membership rows.

The existing membership schema can contain more than one row per user. The BLINKITA OS bridge correctly treats memberships as a collection and currently exposes read-only access.

## BLINKITA OS bridge behavior

`YouniqueAccountCloud.js` reads `younique_profiles` and `younique_memberships` using the authenticated Supabase session. It does not expose write operations for either table.

Personal `natal_profiles` are retrieved through the existing `blinkita-account` Edge Function. The deployed function is ACTIVE, version 2, with JWT verification enabled. It validates the caller's access token with Supabase Auth and filters profile rows by the verified `auth.uid()`.

The deployed Edge Function currently allows the production origin `https://os.blinkita.com` and any additional exact origins explicitly configured through `BLINKITA_ALLOWED_ORIGINS`. Do not change its configuration or secrets as part of this compatibility work without reviewing the effect on all apps using the shared project.

## BLINKITA MULTIVERSE schema status

The shared database currently has 15 recorded migrations; the latest applied version is `20270102045829`.

The following eight BLINKITA MULTIVERSE tables are not present yet:

- `blinkita_creator_public_profiles`
- `blinkita_creator_identity_links`
- `blinkita_public_circles`
- `blinkita_circle_public_listings`
- `blinkita_circle_memberships`
- `blinkita_circle_invitations`
- `blinkita_circle_messages`
- `blinkita_creator_living_time_notes`

The seven branch migration files are additive in intent and create new BLINKITA-owned tables/functions/policies; they do not directly alter the existing `younique_profiles` or `younique_memberships` tables. They have not been applied to the shared project.

Before any application:
1. Review the full SQL and all dependencies against the live schema.
2. Give the migration files unique, correctly ordered version prefixes later than the latest applied migration. The current date-only prefixes overlap the historical period and should not be pushed as-is.
3. Confirm every new table has appropriate RLS and grants, and every SECURITY DEFINER function has a fixed safe search_path and narrowly scoped privileges.
4. Apply only the approved additive migrations, one at a time, after a backup/rollback plan and explicit approval.
5. Run the read-only verifier and a separate-account acceptance test.

## Authentication across the two websites

The current BLINKITA OS custom auth client stores its session in origin-local browser storage under `blinkita.supabase.session`.

That means the same Younique/Supabase credentials can authenticate a user in both applications, but browser sessions are not automatically shared between `os.blinkita.com` and `koledar2027.blinkita.si`. They are different web origins. If seamless single sign-on is required, it needs a deliberate redirect-based auth handoff/PKCE design that both applications implement. Do not attempt to share localStorage or copy access/refresh tokens between domains.

## Hosting configuration observed

The Vercel project for BLINKITA OS currently has the Supabase URL and publishable key configured for Production, and separate Preview variables scoped to `work/multiverse-account-link`. Values are intentionally not recorded here.

Adding these variables did not itself deploy new application code. Do not trigger a production deployment until the code release and database compatibility review are complete.

## Release sequence

1. Keep the Younique bridge read-only and verify it against the existing policies.
2. Resolve cross-origin sign-in expectations (same credentials vs seamless SSO).
3. Prepare isolated preview testing without writes to existing Younique records.
4. Review and version the additive MULTIVERSE migrations.
5. Test new tables, ownership, invitation flows, and Realtime with disposable accounts only after an approved isolated test plan.
6. Release small, independently testable code slices. Never merge the full development branch wholesale.
7. Deploy to production only after explicit approval and a verified rollback path.
