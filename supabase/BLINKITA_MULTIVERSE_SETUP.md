# BLINKITA MULTIVERSE · Public data foundation

This migration adds the first account-owned cloud schema for public creator presence, discoverable Circles and public Market references.

## Apply order

1. Apply the existing `supabase/schema.sql` if it has not already been installed.
2. Apply `supabase/migrations/20270101_blinkita_public_multiverse.sql` in the Supabase SQL Editor.
3. Review the policies in the Supabase dashboard before enabling any client integration.

## Data boundaries

- A public profile is keyed to the authenticated Supabase user ID, not a browser-generated creator ID.
- Public visibility is opt-in. A profile cannot be discoverable without a consent timestamp.
- Only curated public profile fields are stored here: display name, user-entered locality and country, and a short bio.
- Circle membership, invitations, private Circles and private Market drafts are not exposed by these tables.
- A Circle must be active and explicitly discoverable to appear publicly.
- A Market reference must be published and public, and can only be attached by the Circle owner.
- Public listing references contain a title, category and URL only. They do not contain prices, draft content, customer data or private metadata.
- Turning off a creator profile immediately removes the profile and dependent public Circle/listing rows from public RLS results without deleting the creator's private records.

## Important implementation boundary

This is a database schema and Row Level Security foundation only. It does not migrate browser-local Ambassador/Circle records, connect the Community UI to Supabase, or create public profiles automatically. The app must first authenticate the creator, explicitly map the current creator identity to the authenticated account, obtain consent, and then write through the authenticated client. Never trust a browser-supplied owner ID.

The migration intentionally does not expose Circle members. Public profile and Circle discovery can be enabled later through a reviewed client integration and separate end-to-end tests.
