# BLINKITA MULTIVERSE account connection

The Community account connection creates a private association between the Creator identity stored in the current browser and the authenticated Supabase account.

## What it does

- Reads the signed-in user from the Supabase session. The browser does not supply the account owner ID.
- Stores the local Creator ID in `blinkita_creator_identity_links`, scoped to the authenticated user.
- Lets a Creator explicitly save a curated public profile.
- Requires an explicit consent flag before a profile can become discoverable.
- Allows a Creator to turn public discovery off without deleting the profile.
- Provides a public Creator directory for visitors, including discoverable active Circles and published public listing references beneath each opted-in profile.
- Refreshes the directory after a Creator changes their public visibility.
- Displays locality and country only as entered by the Creator; it does not infer coordinates or expose precise location.
- Creates new Circles in the signed-in Creator account after the local Creator identity is linked.
- Lists, edits and archives account-owned Circles through the authenticated session.
- Creates seven-day, single-use Circle invitations with cryptographically random bearer tokens; only SHA-256 token hashes are stored in Supabase.
- Allows Circle owners to revoke unused invitations through a narrowly scoped database function. Invitation tokens, expiry, inviter and acceptance history cannot be rewritten through the client API.
- Lets an authenticated invitee accept a pending invitation through an atomic database function; membership is tied to `auth.uid()`.
- Lets Circle owners review membership and revoke pending invitations or remove members; members can view their joined Circle and leave it.
- Adds private text-only Circle discussions. Owners and accepted members can read and post; authors can edit or delete their own messages, and owners can remove messages from their Circle.
- Streams Circle message inserts, edits and deletions through Supabase Realtime while the discussion is open. The app reconnects after transient connection loss and refreshes the visible thread when a database change arrives.
- Keeps existing browser-local Circles separate and unchanged; no automatic migration takes place.

## What it does not do

- It does not copy or delete local data.
- It does not automatically publish an Ambassador profile.
- It does not migrate local Circles, Circle members, invitations or Market drafts.
- It does not send invitation emails automatically. The Circle owner copies and shares a private invitation link.
- It does not expose invitation tokens or membership records publicly. Invite-only Circles remain absent from the public directory.
- Discussions are currently text-only, with no attachments, reactions or notification delivery. When Supabase Realtime is enabled for the message table, open threads update automatically; manual refresh remains available as a fallback.
- It does not yet provide Circle roles beyond owner/member or member-to-member permission controls.
- It does not collect GPS or precise location.
- It does not create or share Market listing references yet. A trusted Market ownership lookup must be connected before that write path can be enabled.

## Supabase setup

Apply the migrations in this order after the existing base schema, then run `supabase/verify_multiverse_setup.sql`:

1. `supabase/schema.sql` (only if the base schema has not already been installed).
2. `supabase/migrations/20270101_blinkita_public_multiverse.sql`.
3. `supabase/migrations/20270102_blinkita_creator_identity_links.sql`.
4. `supabase/migrations/20270103_blinkita_circle_invitations_memberships.sql`.
5. `supabase/migrations/20270104_blinkita_circle_discussions.sql`.
6. `supabase/migrations/20270105_blinkita_circle_realtime.sql`.
7. `supabase/migrations/20270106_blinkita_circle_invitation_integrity.sql`.
8. `supabase/migrations/20270107_blinkita_creator_living_time_notes.sql`.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the application environment.

The migration files are not applied automatically by the application. Apply them in order, one file at a time, in the Supabase SQL Editor. The base schema includes a correction to two PL/pgSQL dollar-quoted blocks so it can execute successfully. Until the schema and migrations are applied, cloud operations will return a database error and the existing browser-local Community data remains unchanged.

## Privacy and ownership

All account-owned writes derive `user_id` or `owner_user_id` from the active Supabase session. Row Level Security remains the final ownership boundary. The identity-link table has no anonymous/public read policy. Public profile visibility is opt-in and limited to the curated public-profile table.

## Current implementation boundary

The Community panel exposes the private local Creator identity link and, after linking, a curated Creator profile editor. The editor saves the profile privately by default and requires a separate explicit consent checkbox before enabling public discovery. A creator can switch public visibility off while retaining their saved profile. The public directory reads only opted-in profiles, their active discoverable Circles and published public listing references. It does not display account emails or internal Creator IDs, and it uses creator-entered locality text rather than map coordinates. New Circles created after a local Creator identity is linked are stored in the signed-in account. Creators can list their own active cloud Circles, edit name, description and visibility, and archive them. Existing local Circles remain in browser storage and are shown separately; they are not migrated or duplicated. Private, invite-only and discoverable visibility values are persisted. Public directory visibility still requires the Creator profile itself to be discoverable. Invite-only Circles support private one-use invitations, authenticated acceptance, owner-managed membership and member self-removal. Invitations expire after seven days and can be revoked before acceptance through a narrowly scoped security-definer function. Direct client updates to invitation rows are disabled, preventing owners from rewriting token hashes, expiry or acceptance history. Invitation URLs are bearer links: anyone who receives a still-valid link can use it once, so owners should share them privately. The system does not send emails automatically. Cloud Circles also include private text discussions for owners and accepted members. Row-level security protects every message; authors can edit or delete their own messages, and Circle owners can remove messages. The current thread loads the latest 75 messages. Supabase Realtime streams database changes for the selected Circle; the interface shows the connection state and retains manual refresh as a fallback. The migration creates the `supabase_realtime` publication if needed and adds the message table. The Market listing write method is intentionally withheld until listing ownership can be verified against the actual Market data source.


## Private Living Time notes

Migration `20270107_blinkita_creator_living_time_notes.sql` adds account-owned day and Moon notes. Each record is scoped to `auth.uid()` through Row Level Security; the client derives the owner from the active authenticated session and does not accept a caller-supplied user ID. Notes are limited to 2,000 characters and uniquely identified by account, note type and date.

The integrated Living Time calendar now supports direct Save and Clear actions for both note types. Signed-in users save to their private account table; signed-out users save locally in the browser's Creator state. The UI separates these paths so a local note from one browser profile is never displayed as another signed-in account's private note. The standalone calendar import validates the JSON and note dates, shows a preview, requires explicit confirmation and skips dates already present in the destination. Signed-in imports are stored in the account table; signed-out imports remain local. Original standalone localStorage values are not modified.

The cloud import path uses conflict-ignore semantics so an existing cloud note is never overwritten by an imported local note. Direct editor saves use an upsert scoped to the authenticated account and note type/date. Clear operations are likewise account-scoped. The setup verifier checks the notes table, RLS, absence of anon/PUBLIC policies and the `updated_at` trigger.

Apply migration `20270107_blinkita_creator_living_time_notes.sql` manually after migrations 20270101–20270106. The migration has not been applied to any Supabase project as part of this code change, so live database isolation remains unverified. The required two-account and unrelated-account test is documented in `supabase/BLINKITA_MULTIVERSE_ACCEPTANCE_TEST.md`.
