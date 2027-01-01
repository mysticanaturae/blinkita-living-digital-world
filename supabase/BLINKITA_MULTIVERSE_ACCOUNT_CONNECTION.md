# BLINKITA MULTIVERSE account connection

The Community account connection creates a private association between the Creator identity stored in the current browser and the authenticated Supabase account.

## What it does

- Reads the signed-in user from the Supabase session. The browser does not supply the account owner ID.
- Stores the local Creator ID in `blinkita_creator_identity_links`, scoped to the authenticated user.
- Lets a Creator explicitly save a curated public profile.
- Requires an explicit consent flag before a profile can become discoverable.
- Allows a Creator to turn public discovery off without deleting the profile.
- Reads only discoverable public profiles, active discoverable Circles and published public listing references.

## What it does not do

- It does not copy or delete local data.
- It does not automatically publish an Ambassador profile.
- It does not migrate local Circles, Circle members, invitations or Market drafts.
- It does not collect GPS or precise location.
- It does not create or share Market listing references yet. A trusted Market ownership lookup must be connected before that write path can be enabled.

## Supabase setup

Apply the migrations in this order after the existing base schema:

1. `supabase/schema.sql` (only if the base schema has not already been installed).
2. `supabase/migrations/20270101_blinkita_public_multiverse.sql`.
3. `supabase/migrations/20270102_blinkita_creator_identity_links.sql`.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the application environment.

The migration files are not applied automatically by the application. Until they are applied, cloud operations will return a database error and the existing browser-local Community data remains unchanged.

## Privacy and ownership

All account-owned writes derive `user_id` or `owner_user_id` from the active Supabase session. Row Level Security remains the final ownership boundary. The identity-link table has no anonymous/public read policy. Public profile visibility is opt-in and limited to the curated public-profile table.

## Current implementation boundary

The Community panel exposes the private local Creator identity link and, after linking, a curated Creator profile editor. The editor saves the profile privately by default and requires a separate explicit consent checkbox before enabling public discovery. A creator can switch public visibility off while retaining their saved profile. Circle cloud service methods are available, but local Ambassador and Circle records are not silently synchronized. The Market listing write method is intentionally withheld until listing ownership can be verified against the actual Market data source.
