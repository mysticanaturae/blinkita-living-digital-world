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

The new `/world/living-time` page is an integration entry point. It uses the existing Tzolk'in calculation engine rather than introducing another calculation.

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

## Current implementation boundary

The initial Living Time page is a navigation and orientation layer. It displays the native Tzolk'in calculation and explains the independent astronomical calendar. It does not yet import calendar data, personal notes, natal data or access entitlements. No Supabase migration is required for this initial UI layer.
