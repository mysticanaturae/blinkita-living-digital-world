# Younique account bridge

## Purpose

`YouniqueAccountCloud` is a read-only integration boundary between BLINKITA OS and the existing Younique Supabase project. It reuses the authenticated Supabase session and reads only the signed-in user's existing account profile and membership records.

## Current scope

- Reads `younique_profiles` using the authenticated user's ID as the profile primary key.
- Reads `younique_memberships` using the authenticated user's ID.
- Returns only a small, explicit set of display-safe fields.
- Treats memberships as a collection. The current schema indexes `user_id`, but does not enforce it as unique.
- Verifies returned ownership again in the client adapter as a defensive consistency check.
- Exposes no insert, update, delete, RPC, invitation, profile-permission or natal-profile operations.

## Security boundary

The existing Younique RLS policies allow authenticated users to select their own `younique_profiles` row and their own `younique_memberships` rows. The adapter relies on those database policies; its client-side ownership check is additional defense, not a replacement for RLS.

The adapter deliberately does not query `natal_profiles`, `profile_permissions`, `profile_invitations`, `user_active_profiles`, payment provider identifiers, or private horoscope data. Those areas require separate review of the existing trusted backend and authorization functions before integration.

## Production protection

This change adds application code and regression tests only. It does not apply or create a Supabase migration, execute database writes, change RLS or grants, alter project settings, or modify Vercel environment variables. The standalone 2027 calendar remains outside this change.

## Verification still required

- Run the repository CI test suite and production build.
- Perform a signed-in read test using a dedicated test account.
- Confirm two-account isolation against the live project before connecting any additional personal or shared data.
- Keep the adapter read-only until the existing Younique server-side authorization path has been fully reviewed.
