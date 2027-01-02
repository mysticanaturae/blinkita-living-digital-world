# BLINKITA Account Edge Function

## Purpose

`blinkita-account` is a read-only, authenticated endpoint for retrieving the signed-in user's own records from the existing Younique `public.natal_profiles` table.

It is deliberately separate from the existing `dynamic-processor` Edge Function. It does not replace, edit or call that function.

## Security model

1. The Supabase Edge Function gateway keeps JWT verification enabled (`verify_jwt = true`, the default).
2. The function independently validates the bearer access token against Supabase Auth's `/auth/v1/user` endpoint.
3. The function takes the account ID only from the verified Auth response. It never accepts a user ID from the browser.
4. The privileged Data API request selects an explicit allowlist of columns and filters by `user_id = verified_user_id`.
5. A second ownership check rejects any returned row with a different `user_id`.
6. The response omits `user_id` and internal `time_scale_metadata`, and is marked `Cache-Control: no-store, private`.
7. The function exposes GET only. It has no insert, update, delete, invitation, permission or membership operations.
8. Browser origins must be explicitly listed in `BLINKITA_ALLOWED_ORIGINS`. Requests without an Origin header can be used by trusted server-side callers.

The function uses the existing Younique tables. It creates no tables, policies, migrations or database functions.

## Runtime configuration

Supabase provides `SUPABASE_URL` and the project key environment variables to Edge Functions.

The code supports both current and legacy key variable names:

- Publishable key: `SUPABASE_PUBLISHABLE_KEYS` (JSON object with a `default` key), or `SUPABASE_PUBLISHABLE_KEY`, or legacy `SUPABASE_ANON_KEY`.
- Secret key: `SUPABASE_SECRET_KEYS` (JSON object with a `default` key), or `SUPABASE_SECRET_KEY`, or legacy `SUPABASE_SERVICE_ROLE_KEY`.

Add `BLINKITA_ALLOWED_ORIGINS` as a comma-separated list of exact browser origins before enabling browser access. Do not include paths or trailing slashes. Do not commit keys or secret values to GitHub.

## Deployment

This source is prepared for the Younique Supabase project `cwwunvwrtyxaemsywava`, but has **not** been deployed.

After reviewing the browser origin and runtime key configuration, deploy only this new function as `blinkita-account`. Keep JWT verification enabled. Do not redeploy or replace `dynamic-processor`.

## Verification still required

- Confirm the project's current API-key environment variables are present for Edge Functions.
- Set the exact production and preview browser origins in `BLINKITA_ALLOWED_ORIGINS`.
- Deploy the new function only after explicit approval.
- Test with two separate signed-in accounts and confirm each receives only its own profile records.
- Confirm unauthenticated, expired-token and unapproved-origin requests are rejected.
