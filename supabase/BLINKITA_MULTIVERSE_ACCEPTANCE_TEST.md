# BLINKITA MULTIVERSE · Functional acceptance test

This is a controlled, manual end-to-end test for account-linked Creator profiles, private Living Time notes, Circle invitations, memberships, private discussions and Realtime updates.

It uses three dedicated test accounts. Do not use real member conversations, personal profiles or production customer data.

## Test accounts and isolation

Create three temporary authenticated accounts in the intended Supabase project:

- **Account A — Circle owner:** creates the test Creator identity and Circle.
- **Account B — invited member:** accepts the invitation and participates in the discussion.
- **Account C — unrelated account:** signs in but never joins the Circle.

Use three separate browser profiles or isolated sessions. Never sign into multiple accounts in the same browser profile during this test. Keep the invitation URL private and do not paste it into public channels.

Before starting:
- Apply migrations 20270101 through 20270107 in order.
- Run `supabase/verify_multiverse_setup.sql` and require a successful notice. This verifies the Living Time notes table, its RLS setting, absence of anon/PUBLIC policies and its `updated_at` trigger.
- Configure the frontend with the intended Supabase project URL and anon key.
- Confirm Supabase Auth and Realtime are enabled.
- Open browser developer tools in each profile so failed network requests and WebSocket disconnects can be inspected.
- Record the app commit and Supabase project environment used. Never record passwords, access tokens or invitation token hashes.

## Acceptance scenarios

### A. Creator identity and privacy

1. Account A signs in and links its local Creator identity.
2. Confirm the UI says the identity link is private and that linking does not publish or transfer local content.
3. Save a Creator profile with discoverability turned off.
4. Open the public Creator directory in a signed-out browser. Account A must not appear.
5. Account A explicitly enables discoverability and accepts the separate consent checkbox.
6. Refresh the public directory. Only the curated display name, locality, country and optional short bio should appear.
7. Turn off public visibility. Refresh the directory. Account A must disappear while its private profile remains available to Account A.

**Pass criteria:** no email, auth user ID, local Creator ID, private Circle, membership or invitation details are exposed publicly.

### B. Circle creation and visibility

1. Account A creates a new Circle named `QA Private Circle` with a unique test suffix and visibility `invite-only`.
2. Confirm the Circle appears in Account A's cloud Circle list and is labelled as account-owned.
3. Confirm the Circle does not appear in the public directory.
4. Change its description and visibility, save, reload and confirm the changes persist.
5. Set it back to `invite-only` before invitation tests.

**Pass criteria:** cloud Circle changes persist for Account A; private and invite-only Circles remain absent from public discovery.

### C. Invitation lifecycle and membership

1. Account A creates an invitation for the test Circle.
2. Confirm the invitation URL is shown only in the owner's invitation manager. The database stores a SHA-256 token hash, not the raw token.
3. Account B opens the invitation while signed in and accepts it.
4. Confirm Account B sees the joined Circle in its own account.
5. Reload Account B and confirm membership persists.
6. Attempt to accept the same invitation again as Account B. The safe retry should resolve to the same Circle without creating duplicate membership.
7. Account C attempts to accept the already-used invitation. Acceptance must fail.
8. Account A creates a second invitation and revokes it before use.
9. Attempt to accept the revoked link as Account C. Acceptance must fail.
10. Account A views the member list and removes Account B. Account B must lose access after refreshing.
11. Account B rejoins using a fresh invitation, then leaves the Circle from its own membership view.

**Pass criteria:** one-use invitations are atomic, revoked/used links cannot be consumed by another account, membership rows cannot be created by direct browser writes, and owner/member controls work as specified.

### D. Private discussion and Realtime

1. Account A creates or reuses an active invite-only Circle and invites Account B.
2. Account B accepts. Open the same Circle discussion in Account A and Account B browser profiles.
3. Account A posts a unique message such as `Realtime QA owner message <random suffix>`.
4. Confirm it appears in Account B's open thread without clicking refresh. Record the observed delay.
5. Account B posts a reply. Confirm it appears in Account A's open thread without manual refresh.
6. Account B edits its own message. Confirm Account A sees the edited text and edited state automatically.
7. Account B deletes its own message. Confirm it disappears from Account A automatically.
8. Account A deletes a message written by Account B. Confirm the owner permission works and the message disappears in Account B.
9. Switch to a different Circle and confirm events from the previous Circle do not appear in the newly selected thread.
10. Temporarily disconnect the test browser network, restore it, and confirm the Realtime status returns to connected and subsequent messages arrive.
11. Sign Account B out. Confirm its discussion subscription closes and it cannot continue reading or posting.

**Pass criteria:** INSERT, UPDATE and DELETE events refresh the selected discussion in both directions; channel events are scoped to the selected Circle; reconnection recovers; signed-out users do not retain a working private subscription.

### E. Unrelated-account and anonymous access

1. Account C signs in but does not join the test Circle.
2. Try to open the Circle through the normal app UI. It must not appear in Account C's owned or joined Circle list.
3. Using Account C's authenticated browser session, attempt a direct read of `blinkita_circle_messages` filtered to the test Circle. The response must contain no message rows.
4. Attempt to insert a message into the test Circle as Account C. The database must reject it.
5. Attempt to update or delete a known test message as Account C. The database must reject the operation or affect zero rows.
6. In a signed-out browser, attempt to read memberships, invitations and messages. These private tables must not return rows.
7. Confirm the public directory can show only opted-in Creator profiles, active discoverable Circles and deliberately public listing references.

**Pass criteria:** UI hiding is not the only protection. Direct authenticated and anonymous database requests are denied by RLS.


### F. Private Living Time notes and account isolation

1. In Account A, import a small dedicated JSON export from the standalone BLINKITA 13 calendar. Include at least one day note and one Moon note with unique test text and dates. Use the normal preview and explicit confirmation flow.
2. Confirm the imported non-conflicting notes are saved to Account A's private account storage and appear in its Living Time calendar after a reload.
3. Sign out of Account A and sign in as Account B in a separate browser profile. Confirm Account A's test notes do not appear.
4. As Account B, create or import a note on one of the same dates with different text. Confirm Account B sees only its own note and Account A's note remains unchanged when Account A signs back in.
5. As Account C, attempt a direct authenticated read of `blinkita_creator_living_time_notes`. The query must return no rows belonging to Account A or Account B.
6. While authenticated as Account C, attempt to insert or update a note using Account A's `user_id`. Row Level Security must reject the forged ownership or prevent the row from being created under Account A. The application client should derive ownership from the active session, not a caller-supplied ID.
7. While authenticated as Account A, attempt to read Account B's notes by filtering the table to Account B's user ID. No Account B rows may be returned.
8. Test the import conflict rule: import a second export containing a date already present in Account A's cloud notes. The existing account note must remain unchanged; the conflicting imported note must be skipped.
9. Test deletion using the authenticated account-scoped delete operation. Account A can delete its own test note, while Account B and Account C cannot delete Account A's note.
10. Switch between signed-in accounts and sign out. Confirm the visible account-note state refreshes and no previous account's private notes remain displayed.
11. Confirm the standalone calendar's original browser-local note values were not modified by export or import. If testing account deletion/cascade, use a disposable account and verify its notes are removed when that Auth user is deleted.

**Pass criteria:** notes are isolated by authenticated account at the database layer, forged user IDs cannot cross the ownership boundary, imports preserve existing cloud notes, deletion is owner-scoped, account switching does not leak stale notes, and the standalone source notes remain unchanged.

## Results record

Record each scenario as **PASS**, **FAIL** or **BLOCKED**. For failures, include:
- scenario and step number;
- account role (A, B, C or anonymous), never the email address;
- expected and actual result;
- timestamp and browser;
- sanitized console/network error, with all tokens, cookies, authorization headers and personal data removed.

Do not mark Realtime as passed based only on the UI status label. Verify that a second browser receives the actual message change without manual refresh.

## Cleanup

After the test:
1. Account A archives the test Circle.
2. Delete temporary test messages and test-only Circles using the normal owner controls where available.
3. Delete the three temporary Auth users only after confirming they contain no unrelated data.
4. Remove temporary test Creator profile records and identity links through the supported account/database administration process.
5. Confirm no test invitation URLs remain in shared notes or chat.
6. Keep only the sanitized acceptance results. Never store passwords, access tokens or raw invitation URLs.

## Scope and limitations

- This is a manual end-to-end protocol, not a claim that the live Supabase project has already passed. Living Time note checks require migration 20270107 to be applied.
- It requires two or three real test accounts and the migrations to be applied first.
- The SQL installation verifier checks schema and policy presence; it does not simulate all three account roles.
- Realtime delivery depends on the project's Supabase Realtime service and network configuration.
- No production data should be used for acceptance testing.
