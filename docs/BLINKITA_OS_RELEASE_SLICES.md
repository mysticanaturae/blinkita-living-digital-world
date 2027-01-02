# BLINKITA OS release slices and integration plan

Status: planning based on the read-only comparison of `main` and `work/multiverse-account-link` on 2027-01-02.

## Branch comparison

The development branch is 233 commits ahead of `main` and 1 commit behind it. GitHub reports 101 changed files in the comparison. The branch is therefore divergent and must not be merged wholesale or deployed as one release.

The changes span several independent product areas:

- Living Time and astronomy: 22 files under `src/core/time`, plus calendar UI and event/timeline modules.
- Memory: 5 files under `src/core/memory`.
- Community and Circles: community UI, Circle models, Ambassador directory, Younique account bridge, public Multiverse cloud access, invitations, membership, discussions and Realtime.
- Living Time private notes: local and account-backed note handling and import/export paths.
- Studio and Library: book creator, project state, PDF workflows, portable backups and artwork.
- Market: offer/listing UI and data modules.
- Academy and account pages.
- API and Supabase Edge Function changes.

## Release principle

Treat each product area as an independently reviewable release slice. A feature is not ready for production simply because it exists on the development branch or because the frontend builds.

The shared Supabase project remains the source of truth for Younique authentication and existing account data. No release slice may modify existing Younique tables, policies, Auth settings, triggers, functions or secrets without a separate reviewed change and explicit approval.

## Proposed release order

### Slice 0 — Stabilize branch and establish repeatable checks

- Reconcile the one-commit divergence from `main` without overwriting either side.
- Keep the working branch isolated.
- Run the branch CI workflow: Deno type-check for `blinkita-account`, Node tests, Python astronomy tests, dependency audit and production build.
- Record exact commit SHA and test results.
- Do not deploy.

### Slice 1 — Read-only Younique account bridge

Scope:
- Shared sign-in using the existing Supabase Auth account.
- Read-only display of the signed-in user's Younique profile and membership rows.
- Read-only display of the user's personal profiles through the existing authenticated `blinkita-account` Edge Function.

Acceptance:
- A signed-in account sees only its own data.
- Multiple membership rows are handled.
- Provider subscription identifiers and unrelated columns are not exposed to the UI.
- A different account cannot see the first account's data.
- No writes are made to Younique profile, membership or natal-profile records.
- Existing `koledar2027.blinkita.si` sign-in and data flows remain unchanged.

### Slice 2 — Creator identity link and private Creator profile

Scope:
- Link the local Creator identity to the authenticated account.
- Keep the identity link private by default.
- Publish only the curated fields after explicit opt-in consent.

Acceptance:
- No local content is moved or deleted.
- No public profile appears without explicit consent.
- Public output excludes email, auth user ID, local Creator ID and private data.
- Turning discoverability off removes the public representation without deleting private account data.

### Slice 3 — Circles, invitations and membership

Scope:
- Account-owned cloud Circles.
- Create, list, update and archive.
- Single-use, expiring invitations and membership lifecycle.

Acceptance:
- Existing browser-local Circles remain unchanged and are not silently migrated.
- Invitation acceptance is atomic and account-bound.
- Revoked, expired and already-consumed invitations cannot be reused by another account.
- Direct browser writes cannot forge ownership, membership or invitation history.

### Slice 4 — Private Circle discussions and Realtime

Scope:
- Text-only discussions for Circle owners and accepted members.
- Realtime updates for the currently selected Circle.

Acceptance:
- Unrelated accounts cannot read or write messages.
- Events are scoped to the selected Circle.
- Sign-out closes the private subscription.
- Reconnect and manual refresh fallback work.

### Slice 5 — Private Living Time notes

Scope:
- Account-owned day and Moon notes.
- Validated import from the standalone calendar with preview and explicit confirmation.

Acceptance:
- Notes are isolated by authenticated account at the database layer.
- Existing cloud notes are not overwritten by import conflicts.
- The standalone calendar's local source notes remain unchanged.
- Account switching and sign-out do not leak stale notes.

### Slice 6 — Independent product areas

Review and release separately:
- Living Time / calendar and astronomy.
- Memory.
- Studio and Library.
- Market.
- Academy and other account UI.
- API/AI features.

Each slice needs its own data ownership review, regression tests, environment review and acceptance criteria. AI features additionally require confirmation that the intended server-side model credentials and runtime are correctly configured; the presence of an unrelated `OPENAI_API_KEY` must not be treated as proof that a Vercel AI Gateway integration is configured.

## Supabase migration guardrails

- Do not run `supabase/schema.sql` against the existing shared Younique project. The project already has a live schema and migration history; this file is not a safe general-purpose prerequisite.
- The seven MULTIVERSE migrations have not been applied to the shared project.
- Before they are considered, inspect the full SQL, compare every object dependency to the live schema, assign unique migration versions later than the current latest migration, and verify RLS, grants, SECURITY DEFINER search paths and publication changes.
- Apply only additive, namespaced objects after a separate approved migration plan and rollback/backup plan.
- Use disposable test accounts for all end-to-end tests. Never use real member data.
- Never expose service-role credentials in browser code.

## Cross-domain sign-in

The current frontend stores the Supabase session in origin-local browser storage. The same credentials can be used on both websites, but browser sessions are not automatically shared across different origins. If seamless SSO is required, design an explicit redirect-based OAuth/PKCE handoff. Do not copy access or refresh tokens between domains or attempt to share localStorage.

## Current decision

Continue development and testing in the feature branch only. No merge to `main`, no production deployment and no shared Supabase schema or Auth changes are authorized by this plan.


## Known branch divergence to reconcile

The current comparison identifies one commit on `main` that is not yet included in the development branch:

- `fd4699dc358f8c2dc6f2726e303429d2ee9b61d9` — **Add AI chapter-by-chapter Book Creator workflow**.
- It changes `api/book-assistant.js`, its tests, `BlinkitaStudio.jsx` and CSS, and `PdfBookImport.js`.

This is a Book Creator/Studio change, not a Younique database change. It must still be reviewed against the newer Studio/Library work on the development branch before integration. Do not blindly merge or cherry-pick it: compare overlapping Studio files and API assumptions, then integrate the compatible behavior while preserving the branch's newer work. The current branch has its own separate changes and must remain isolated until that reconciliation is tested.
