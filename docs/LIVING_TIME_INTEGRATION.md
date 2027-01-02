# Living Time Integration Architecture

## Purpose

Living Time is the BLINKITA OS area that connects time-related experiences while preserving the integrity of each underlying system. It is not a new calculation system and it must not collapse distinct traditions or astronomical methods into one formula.

## Product hierarchy

- **BLINKITA MULTIVERSE** is the wider ecosystem of connected projects, creators, knowledge, communities and experiences.
- **BLINKITA OS** is the operating environment that connects those experiences.
- **Living Time** is the OS module for time systems, calendars, astronomical observations and personal time context.
- **BLINKITA 13** is an independent calendar project that can later become an integrated Living Time experience.

## Existing source projects

### BLINKITA OS repository

Repository: `mysticanaturae/blinkita-living-digital-world`

Existing native foundations include:

- `src/core/tzolkin/TzolkinCalculator.js`: traditional 260-day calculation using the GMT correlation and the 2012-12-21 = 4 Ajaw / Kin 160 anchor test.
- `src/core/tzolkin/TzolkinData.js`: 20 day signs and 13 numbers.
- `src/core/time/TimeMatrixEngine.js`: birth, daily, resonance, creation, evolution and living matrices.
- `src/components/shared/LivingTimeHeader.jsx`: compact daily and personal Living Time summary.

The new `/world/living-time` page is an integration entry point. It uses the existing Tzolk'in calculation engine rather than introducing another calculation. It now also reads the extracted 13-period calendar core to display the current solar constellation, the next exact ingress in Belize local time and all 13 inclusive date ranges.

### BLINKITA 13 calendar repository

Repository: `mysticanaturae/blinkita13-calendar2027`

The current 2027 calendar includes:

- 13 actual ecliptic constellations, including Ophiuchus, with unequal calendar periods.
- The annual Sun path and constellation-specific calendar pages.
- Planetary transitions using geocentric apparent ephemerides from JPL Horizons and IAU Delporte constellation boundaries.
- Moon phase events displayed in Belize local time.
- Constellation maps and original BLINKITA zodiac artwork.
- Daily Tzolk'in display, tone and sign reference material.
- Personal day notes and moon notes currently stored in browser localStorage.
- A separate planetary transitions view and a printable calendar experience.

The calendar's current implementation is a standalone HTML/JavaScript application. Its business logic and data must be extracted deliberately before migration; embedding or copying the whole HTML page into the OS would create a fragile second application inside the first.

## Non-negotiable calculation boundaries

1. **Actual-sky astronomy remains independent.** The 13-constellation calendar follows actual constellation boundaries and astronomical positions. Do not replace it with tropical 30-degree signs or equal-sized divisions.
2. **Tzolk'in remains independent.** Its 13 numbers and 20 day signs form their own 260-day sequence. Do not derive Tzolk'in dates from the astronomical calendar.
3. **Parallel presentation is allowed; formula blending is not.** A date can display both systems side by side, with each result produced by its own engine.
4. **Timezone is explicit.** The 2027 calendar currently presents moon and planetary event times in Belize local time. The integrated product should store event instants in UTC and format them for the selected display timezone.
5. **Astronomical provenance must travel with data.** Event datasets should retain their source, generation time, ephemeris settings, boundary reference and coverage interval.

## Target module boundaries

Recommended future structure:

- `src/core/time/tzolkin/` — the existing traditional Tzolk'in engine and reference data.
- `src/core/time/astronomy/` — actual-sky calculations, constellation boundaries, planetary positions and event generation.
- `src/core/time/calendar/` — calendar periods, date-to-period lookup, month/day presentation models.
- `src/core/time/personal/` — personal natal data and personalized calendar context.
- `src/components/living-time/` — Living Time pages and user workflows.
- `src/services/living-time/` — persistence and API adapters.

The current Tzolk'in files should only be moved as a dedicated refactor with import updates and regression tests. Do not duplicate them under a new folder.

## Data contracts to introduce

### Astronomical event

Each event should preserve:

- stable event ID;
- body identifier and display name;
- exact UTC instant;
- source-local display time as derived presentation, not the canonical timestamp;
- previous and next constellation identifiers;
- apparent direction at the crossing;
- right ascension and declination when supplied;
- source dataset/version and calculation provenance.

### Calendar period

Each period should preserve:

- stable period ID and calendar version;
- constellation identifier and localized names;
- inclusive/exclusive UTC or date boundaries, defined consistently;
- exact duration;
- artwork and map asset references;
- editorial interpretation separately from astronomical facts.

### Personal notes

The current browser keys such as `blinkita13_note_YYYY-MM-DD` and `blinkita13_moon_note_YYYY-MM-DD` are local-only records. A migration must offer an explicit import path, preserve the original browser data until confirmed, and attach imported notes to the authenticated account and the relevant date/event. Never silently discard or overwrite these notes.

The personal natal key `blinkita.personalNatal.v1` must be treated as user-owned personal data. Import it only with clear consent and validate its schema before saving.

### Access and entitlements

The standalone calendar currently has browser-local unlock flags. These are not secure account entitlements. When the calendar becomes part of BLINKITA OS, replace browser-only access flags with authenticated account entitlements and server-side authorization. Do not migrate unlock codes or secrets into client code.

## Recommended migration sequence

1. **Foundation (current):** add the Living Time route and navigation entry; expose the existing native Tzolk'in engine without changing its calculation.
2. **Extract and test:** move the actual-sky calendar logic out of the standalone HTML into testable modules while keeping the standalone application working.
3. **Define shared data contracts:** normalize constellation IDs, calendar periods, astronomical events, timezone handling and provenance.
4. **Connect persistence:** add account-owned storage for personal natal data and notes, with explicit import and export.
5. **Integrate the experience:** bring the calendar UI into the Living Time module, preserving its printable output, maps, month navigation, planetary details and notes.
6. **Retire duplication only after parity:** compare the standalone and integrated results across known dates, all 13 periods, retrograde crossings, moon events and Tzolk'in anchors before changing the standalone app's role.

## Current implementation status

The Living Time experience now includes:

- The native Tzolk'in calculation, without replacing or duplicating its engine.
- The extracted BLINKITA 13 calendar periods and solar ingress dates.
- The 2027 Moon phase snapshot and planetary constellation transition timeline, displayed in Belize local time with UTC instants retained in source data.
- A monthly calendar with date selection, Tzolk'in details, actual-sky solar period, Moon phase and planetary transition details.
- Personal day and Moon note editors with explicit Save and Clear actions and a 2,000-character limit.
- A validated import path for the standalone calendar's day and Moon notes. The original browser-local values are not modified by export or import; imports require preview and explicit confirmation.
- Private account persistence for signed-in users through `blinkita_creator_living_time_notes`. Ownership is derived from the authenticated Supabase session and enforced by RLS. Existing cloud notes take precedence over imported notes.
- Browser-local persistence for signed-out users. Signed-in users see only notes belonging to their authenticated account; browser-local notes are not shown across signed-in accounts.

The account-owned notes migration is defined in `supabase/migrations/20270107_blinkita_creator_living_time_notes.sql`, but has not been applied to a live Supabase project as part of this development work. Until the migration is applied, cloud note operations cannot be considered live-verified. The app's frontend code and CI tests do not replace a real two-account RLS acceptance test.

Not yet migrated from the standalone calendar: personal natal data, paid access entitlements and any browser-only unlock flags. These require separate consent, data contracts and server-side authorization. The full standalone experience has not yet reached feature parity inside BLINKITA OS.


## Source-code forensic findings · BLINKITA 13 calendar

The standalone calendar source was inspected directly in `mysticanaturae/blinkita13-calendar2027`.

### Calendar periods and solar ingresses

- The source `index.html` defines 13 inclusive calendar periods from 2026-12-18 through 2027-12-17.
- Each period begins on the Belize local calendar date on which the Sun's constellation ingress is recorded. The exact ingress instant can fall later in that local date; it must remain a separate UTC timestamp rather than being represented as midnight.
- The 13 period starts are Sagittarius, Capricornus, Aquarius, Pisces, Aries, Taurus, Gemini, Cancer, Leo, Virgo, Libra, Scorpius and Ophiuchus.
- The extracted calendar core preserves both the inclusive date range and the exact UTC solar-ingress instant for each period. Period lookup uses explicit date-only values and does not depend on the host computer timezone.

### Planetary and lunar events

- `data/planetary-events-2027.json` contains 278 generated events for the period 2026-12-18 through 2027-12-17. An unchanged snapshot is now included at `src/core/time/astronomy/data/planetary-events-2027.json` in BLINKITA OS.
- Its current schema includes schema version, coverage period, `America/Belize` display timezone, JPL Horizons / IAU Delporte source description, coordinate frame, sampling settings, generation status, events and initial positions for outer planets.
- Event records contain the body, localized name, Belize date and time, UTC instant, previous and next constellation, apparent direction, right ascension and declination.
- The standalone calendar loads this dataset asynchronously and groups events by its precomputed Belize local date.
- Primary new/full Moon phases were held in a hard-coded `moonEvents` object in `index.html`. The printable page attributes the phase reference to the U.S. Naval Observatory. The original local date/time values were retained unchanged, converted to canonical UTC instants using Belize's UTC−6 offset, and cross-checked to the minute against the published USNO 2027 phase table. The normalized dataset now records source attribution, coverage, timezone, precision and original source location. A reproducible USNO refresh script preserves the raw API response, API version, retrieval time and SHA-256 checksum before producing a review-only candidate. The integration includes all four primary phases (new, first quarter, full and last quarter), sourced from the official USNO phase service. The data covers the 2027 solar calendar plus the lunar sequence through 2028-01-18.
- The generator in `tools/generate_planetary_events.py` queries JPL Horizons using geocentric observer centre `500@399`, ICRF apparent RA/Dec, hourly sampling for most bodies, 15-minute sampling for the Moon and one-minute crossing refinement. The generated JSON currently does not include a generation timestamp, exact Horizons request parameter snapshot, boundary dataset version/checksum or generator revision. These are provenance improvements still required.
- The boundary dataset on the calendar development branch contains 89 features and 88 distinct IAU constellation IDs. The generator explicitly validates the 88 distinct IDs; consumers must not assume the raw feature count itself is 88.

### Personal data and browser storage

- Daily notes use `blinkita13_note_YYYY-MM-DD`; Moon notes use `blinkita13_moon_note_YYYY-MM-DD`. Both remain in browser localStorage.
- The personal natal profile uses a separate key, `blinkita.personalNatal.v1`, documented in `PERSONALIZACIJA-2027.md`. It is user-owned birth information and must not be imported or synchronized without explicit consent.
- The sky viewer is a separate interactive visualization using d3-celestial and bundled star / constellation datasets. It is not the source of the JPL event timestamps and should be integrated as a distinct visualization layer after data licensing and asset provenance are reviewed.

### First extracted OS core

The initial testable modules are:

- `src/core/time/astronomy/Blinkita13Calendar.js` — the 13 period definitions, inclusive date lookup, day counts and continuity validation.
- `src/core/time/astronomy/AstronomicalEvents.js` — event normalization, dataset validation, timezone-aware date lookup and local display formatting.
- `src/core/time/astronomy/data/planetary-events-2027.json` — the 278-event source snapshot, validated in tests against the dataset schema and all 13 solar-ingress records.
- `src/core/time/astronomy/MoonPhases.js` — Moon phase normalization, dataset validation, local-date lookup and timezone-aware formatting.
- `src/core/time/astronomy/ConstellationBoundaries.js` — RA wrap, IAU polygon and MultiPolygon classification, boundary dataset validation, apparent ecliptic longitude and direct/retrograde direction.
- `src/core/time/astronomy/AstronomicalTimeline.js` — UTC interval reconstruction, transition continuity validation and per-instant planetary constellation lookup.
- `src/core/time/astronomy/ConstellationNames.js` — English display names for all 88 IAU constellation identifiers.
- `src/core/time/astronomy/data/moon-phases-2027.json` — 54 primary Moon phase records from the USNO service, including all four phase types and the December 2026 / January 2028 boundary events.
- `src/core/time/astronomy/data/iau-constellation-bounds.json` — unchanged 89-feature / 88-constellation IAU boundary snapshot from the standalone generator's development branch.
- Corresponding Node regression tests verify all 13 periods cover exactly 365 contiguous dates, every exact solar-ingress instant maps to its declared Belize start date, invalid calendar dates are rejected, and UTC event instants map to the correct Belize date, including the Sun's Gemini ingress that occurs on 2027-06-22 UTC but 2027-06-21 in Belize.

This is an extraction of the calendar's existing data contract and date handling, not yet a port of the JPL calculation generator, boundary geometry engine, Moon-phase source data, planetarium renderer or personal-note persistence. The Living Time page now displays the 13 period table, current constellation, next solar ingress, reconstructed constellation positions for all ten bodies, and the next five celestial transitions from the imported JPL Horizons snapshot. The current-date lookup uses the Belize calendar date, while the ingress display formats the stored UTC instant with the IANA `America/Belize` timezone. The imported 2027 planetary event snapshot is connected to the page as a read-only upcoming-transition list and a reconstructed current-constellation summary for all ten bodies. Its UTC coverage interval is explicitly stored as 2026-12-18T06:00Z through 2027-12-18T06:00Z. The upcoming-transition list is read-only and shows the next five events in Belize local time. The JPL Horizons request and event-generation process is preserved as a standalone Python generator under `scripts/astronomy/`. It writes a separate reviewed artifact under `artifacts/astronomy/` and never overwrites the imported runtime snapshot automatically. The generator records generation time, revision, Horizons request settings and a SHA-256 checksum of the exact IAU boundary file. The astronomical dataset validator checks this provenance contract whenever a generated candidate includes it; the imported historical snapshot remains valid without retroactively invented metadata. Its offline regression suite is part of CI. The generator remains a server-side/scheduled workflow, not browser code. The pure coordinate-to-constellation and ecliptic-direction logic has now been extracted and tested against the complete IAU boundary snapshot. A parity regression test also classifies the stored RA/Dec position for all 278 JPL event records; every result falls within the event's recorded from/to constellation pair. Refresh pipeline and planetarium renderer remain separate work. The 2027 new/full Moon phase dataset is now extracted and displayed in Living Time; all four primary phases are now included from the official USNO service. The standalone calendar remains unchanged.

## Interactive calendar explorer

The Living Time page now includes a date-based calendar explorer inside the OS.

- Month navigation uses a Sunday-first, six-week grid and supports selecting dates across month and year boundaries.
- Each selected date displays its traditional Tzolk'in signature through the existing `calculateTzolkin` engine.
- BLINKITA 13 solar constellation periods and exact ingress instants are displayed from the existing actual-sky period table.
- Moon phases are looked up by their Belize local calendar date, while planetary constellation crossings are selected from the verified UTC event dataset and formatted in Belize local time.
- Calendar markers distinguish Sun-period coverage, primary Moon phases and recorded planetary transitions.
- Dates outside the published 2027 astronomical data coverage remain selectable. The interface identifies when no BLINKITA 13 period or event snapshot is available rather than extrapolating data.

Personal day notes and Moon notes are intentionally not imported or synchronized in this step. The standalone calendar's browser-local notes remain untouched. A future import flow must inspect the original localStorage schema, show the user exactly what will be imported, preserve the source values, and obtain explicit consent before any account persistence or cloud synchronization.

The current implementation is a read-only calendar explorer. It does not create Supabase tables, apply migrations, or change account entitlements.


## Personal note export and import

The standalone BLINKITA 13 calendar stores personal notes as separate browser-local string values:
- `blinkita13_note_YYYY-MM-DD` for day notes.
- `blinkita13_moon_note_YYYY-MM-DD` for Moon notes.
- Both note editors limit saved text to 2,000 characters.

The standalone calendar's explicit export action produces a versioned `BLINKITA_LIVING_TIME_NOTES` JSON file (schema version 1), containing only the two note categories and export metadata. It does not include `blinkita.personalNatal.v1` or other birth data.

The OS import validates the format, schema, real calendar dates, duplicate dates and text length before showing a preview. Import occurs only after the user confirms. Existing local Creator notes and existing account notes take precedence independently for each category/date; conflicting imported entries are skipped and do not replace either existing copy.

**Persistence boundary:** the Creator profile retains a browser-local copy in `WorldState` / `blinkita_world_state`. When signed in and the account storage is available, non-conflicting imported notes are also stored in the private account table. The original standalone calendar values are never modified by the export or OS import flow. Account notes are loaded when the signed-in session changes, so switching accounts in the same app session does not intentionally retain the previous account's cloud-note view.

## Account-owned Living Time notes

Migration `20270107_blinkita_creator_living_time_notes.sql` defines private day and Moon note rows with a unique account/type/date key and RLS ownership enforced by `auth.uid()`. The cloud adapter derives ownership from the authenticated Supabase session rather than trusting a caller-supplied user ID. Reads and deletes are scoped to the authenticated account; inserts use `resolution=ignore-duplicates`. The table has no public/anonymous policy. The shared `blinkita_touch_updated_at()` trigger function is created by migration `20270101_blinkita_public_multiverse.sql`, which is an earlier migration dependency.

**Migration status:** authored on the development branch, not applied to Supabase. Automated unit tests and production build do not prove live RLS isolation. Before applying it, run the two-account acceptance checks below in a non-production Supabase project.

### Required Supabase acceptance checks before applying to production

1. Apply the base schema and migrations `20270101` through `20270107` in order in a disposable test project.
2. Sign in as Account A and create one day note and one Moon note. Confirm A can list both and delete only the selected note.
3. Sign in as Account B. Confirm B cannot read, update or delete either of A's rows, including when B supplies A's row ID or date in a direct REST request.
4. With no session / the anon key only, confirm no rows can be selected, inserted, updated or deleted.
5. Attempt an insert with a forged `user_id` for Account A while authenticated as B. Confirm RLS rejects it.
6. Confirm duplicate account/type/date imports preserve the original cloud note, and local date conflicts preserve the original local note.
7. Sign out and sign in as the other account in the same browser tab. Confirm the calendar clears the prior account's cloud-note state and loads only the newly authenticated account's notes.
8. Delete a test account and confirm its rows are removed by the foreign-key cascade. Export and re-import a test set to verify the source export remains unchanged.

Record the test project, migration versions, account roles and observed outcomes before any production migration. Do not claim cross-account isolation until these live checks have passed.
