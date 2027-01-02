import { useEffect, useMemo, useState } from "react";
import { getSession, onAuthStateChange } from "../../lib/supabaseClient.js";
import { PublicMultiverseCloud } from "../../ecosystem/PublicMultiverseCloud.js";
import { getWorldState, updateWorldState } from "../../core/state/WorldState.js";
import {
    mergeLivingTimeNotes,
    parseLivingTimeNotesExport,
    selectNonConflictingLivingTimeNotes
} from "../../core/time/personal/LivingTimeNotes.js";
import { calculateTzolkin } from "../../core/tzolkin/TzolkinCalculator.js";
import { tzolkinTones } from "../../core/tzolkin/TzolkinData.js";
import { getBlinkita13PeriodForDate } from "../../core/time/astronomy/Blinkita13Calendar.js";
import { getAstronomicalEventsForDate, formatAstronomicalEventTime } from "../../core/time/astronomy/AstronomicalEvents.js";
import { getMoonPhasesForDate, formatMoonPhaseTime } from "../../core/time/astronomy/MoonPhases.js";
import { getCalendarMonthGrid, shiftCalendarMonth } from "../../core/time/calendar/CalendarMonth.js";
import { IAU_CONSTELLATION_NAMES } from "../../core/time/astronomy/ConstellationNames.js";
import planetaryEvents2027 from "../../core/time/astronomy/data/planetary-events-2027.json";
import moonPhases2027 from "../../core/time/astronomy/data/moon-phases-2027.json";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PHASE_LABELS = {
    new: "New Moon",
    first_quarter: "First Quarter",
    full: "Full Moon",
    last_quarter: "Last Quarter"
};
const BODY_LABELS = {
    sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus",
    mars: "Mars", jupiter: "Jupiter", saturn: "Saturn",
    uranus: "Uranus", neptune: "Neptune", pluto: "Pluto"
};

function localTodayKey() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Belize", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${value.year}-${value.month}-${value.day}`;
}

function formatMonth(year, monthIndex) {
    return new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC", month: "long", year: "numeric"
    }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

function formatSelectedDate(dateKey) {
    return new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric"
    }).format(new Date(`${dateKey}T00:00:00Z`));
}

function dateHasEvents(dateKey) {
    return planetaryEvents2027.events.some(event => event.date === dateKey);
}

function formatSolarIngress(utc) {
    return new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Belize", dateStyle: "medium", timeStyle: "short"
    }).format(new Date(utc));
}

export default function LivingTimeCalendar() {
    const todayKey = localTodayKey();
    const [selectedDate, setSelectedDate] = useState(todayKey);
    const [importPreview, setImportPreview] = useState(null);
    const [importError, setImportError] = useState("");
    const [importStatus, setImportStatus] = useState("");
    const [cloudNotes, setCloudNotes] = useState(null);
    const [cloudNoteStatus, setCloudNoteStatus] = useState("checking");
    const [dayNoteDraft, setDayNoteDraft] = useState("");
    const [moonNoteDraft, setMoonNoteDraft] = useState("");
    const [noteActionStatus, setNoteActionStatus] = useState("");
    const [noteActionError, setNoteActionError] = useState("");
    const [savingNote, setSavingNote] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState(() => {
        const [year, month] = todayKey.split("-").map(Number);
        return { year, monthIndex: month - 1 };
    });
    const grid = useMemo(
        () => getCalendarMonthGrid(visibleMonth.year, visibleMonth.monthIndex),
        [visibleMonth]
    );
    const period = getBlinkita13PeriodForDate(selectedDate);
    const tzolkin = calculateTzolkin(new Date(`${selectedDate}T00:00:00Z`));
    const tone = tzolkinTones.find(item => item.number === tzolkin.tone.number);
    const moonPhases = getMoonPhasesForDate(moonPhases2027, selectedDate);
    const transitions = getAstronomicalEventsForDate(
        planetaryEvents2027, selectedDate, "America/Belize"
    );
    const localPersonalNotes = getWorldState()?.creator?.livingTimeNotes || {};
    // Local browser notes are shown only while signed out. Once an account is
    // active, only that account's private cloud notes are displayed.
    const personalNotes = cloudNoteStatus === "signed-out"
        ? localPersonalNotes
        : (cloudNotes || { day: {}, moon: {} });
    const selectedDayNote = personalNotes.day?.[selectedDate]?.text || "";
    const selectedMoonNote = personalNotes.moon?.[selectedDate]?.text || "";

    useEffect(() => {
        setDayNoteDraft(selectedDayNote);
        setMoonNoteDraft(selectedMoonNote);
    }, [selectedDate, selectedDayNote, selectedMoonNote]);

    useEffect(() => {
        let active = true;
        let requestVersion = 0;

        async function refreshAccountNotes(sessionPromise) {
            const version = ++requestVersion;
            try {
                const session = await sessionPromise;
                if (!session?.user?.id) {
                    if (active && version === requestVersion) {
                        setCloudNotes(null);
                        setCloudNoteStatus("signed-out");
                    }
                    return;
                }
                // Clear the previous account's notes before requesting the
                // newly authenticated account's data. This prevents even a
                // brief cross-account display during account switching.
                if (active && version === requestVersion) {
                    setCloudNotes(null);
                    setCloudNoteStatus("loading");
                }
                const notes = await PublicMultiverseCloud.listMyLivingTimeNotes();
                if (active && version === requestVersion) {
                    setCloudNotes(notes);
                    setCloudNoteStatus("ready");
                }
            } catch {
                if (active && version === requestVersion) {
                    setCloudNotes(null);
                    setCloudNoteStatus("unavailable");
                }
            }
        }

        const unsubscribe = onAuthStateChange((_event, session) => {
            refreshAccountNotes(Promise.resolve(session));
        });
        refreshAccountNotes(getSession());

        return () => {
            active = false;
            requestVersion += 1;
            unsubscribe();
        };
    }, []);

    async function handleNotesFile(event) {
        const file = event.target.files?.[0];
        setImportPreview(null);
        setImportError("");
        setImportStatus("");
        if (!file) return;
        try {
            if (file.size > 2 * 1024 * 1024) throw new Error("The notes export is larger than the 2 MB import limit.");
            const payload = JSON.parse(await file.text());
            const parsed = parseLivingTimeNotesExport(payload);
            const existing = getWorldState()?.creator?.livingTimeNotes || {};
            const merged = mergeLivingTimeNotes(existing, parsed);
            setImportPreview({ parsed, merged });
        } catch (error) {
            setImportError(error instanceof Error ? error.message : "The selected file could not be read.");
        } finally {
            event.target.value = "";
        }
    }

    async function confirmNotesImport() {
        if (!importPreview) return;
        const state = getWorldState();
        const creator = state?.creator;
        if (!creator?.id) {
            setImportError("A Creator profile is required before importing personal notes.");
            return;
        }
        try {
            const session = await getSession().catch(() => null);
            const latest = creator.livingTimeNotes || {};
            let notesToMerge = importPreview.parsed;
            if (session?.user?.id) {
                const existingCloudNotes = cloudNotes || await PublicMultiverseCloud.listMyLivingTimeNotes();
                // A signed-in account imports against its own cloud
                // notes only. Browser-local notes belong to a separate
                // signed-out storage path and must not suppress account data.
                notesToMerge = selectNonConflictingLivingTimeNotes(
                    importPreview.parsed,
                    existingCloudNotes
                );
                await PublicMultiverseCloud.addMyLivingTimeNotes(notesToMerge);
                setCloudNotes(await PublicMultiverseCloud.listMyLivingTimeNotes());
                setCloudNoteStatus("ready");
            }
            const mergeBase = session?.user?.id
                ? { day: {}, moon: {} }
                : latest;
            const merged = mergeLivingTimeNotes(mergeBase, notesToMerge);
            if (!session?.user?.id) {
                updateWorldState({
                    creator: {
                        ...creator,
                        livingTimeNotes: {
                            ...merged.notes,
                            updatedAt: new Date().toISOString(),
                            source: "BLINKITA 13 standalone calendar"
                        }
                    }
                });
            }
            const skippedConflicts = importPreview.parsed.day.length
                + importPreview.parsed.moon.length
                - notesToMerge.day.length
                - notesToMerge.moon.length;
            const accountMessage = session?.user?.id
                ? " Non-conflicting notes were saved to your signed-in BLINKITA account."
                : " You are signed out, so these notes are saved in this browser only.";
            setImportStatus(`Imported ${merged.summary.importedDay} day notes and ${merged.summary.importedMoon} Moon notes. Existing local or account notes were preserved; ${skippedConflicts} date conflicts were skipped.${accountMessage}`);
            setImportPreview(null);
        } catch (error) {
            setImportError(error instanceof Error ? error.message : "The notes could not be saved to your BLINKITA account.");
        }
    }

    function saveLocalNote(noteType, date, text) {
        const currentState = getWorldState();
        const creator = currentState?.creator;
        if (!creator?.id) throw new Error("Create a Creator profile before saving personal notes.");
        const currentNotes = creator.livingTimeNotes || {};
        const nextCategory = { ...(currentNotes[noteType] || {}) };
        nextCategory[date] = {
            text,
            source: "BLINKITA Living Calendar",
            updatedAt: new Date().toISOString()
        };
        updateWorldState({
            creator: {
                ...creator,
                livingTimeNotes: {
                    ...currentNotes,
                    [noteType]: nextCategory,
                    updatedAt: new Date().toISOString()
                }
            }
        });
    }

    function removeLocalNote(noteType, date) {
        const currentState = getWorldState();
        const creator = currentState?.creator;
        if (!creator?.id) return;
        const currentNotes = creator.livingTimeNotes || {};
        const nextCategory = { ...(currentNotes[noteType] || {}) };
        delete nextCategory[date];
        updateWorldState({
            creator: {
                ...creator,
                livingTimeNotes: {
                    ...currentNotes,
                    [noteType]: nextCategory,
                    updatedAt: new Date().toISOString()
                }
            }
        });
    }

    async function savePersonalNote(noteType, text) {
        setSavingNote(true);
        setNoteActionError("");
        setNoteActionStatus("");
        try {
            if (typeof text !== "string" || !text.trim() || text.length > 2000) {
                throw new Error("Write between 1 and 2,000 characters before saving.");
            }
            const session = await getSession().catch(() => null);
            if (session?.user?.id) {
                const saved = await PublicMultiverseCloud.saveMyLivingTimeNote(noteType, selectedDate, text);
                setCloudNotes(current => ({
                    day: { ...(current?.day || {}), ...(noteType === "day" ? { [selectedDate]: { text, source: "BLINKITA Living Calendar", updatedAt: saved?.updated_at || new Date().toISOString() } } : {}) },
                    moon: { ...(current?.moon || {}), ...(noteType === "moon" ? { [selectedDate]: { text, source: "BLINKITA Living Calendar", updatedAt: saved?.updated_at || new Date().toISOString() } } : {}) }
                }));
                setCloudNoteStatus("ready");
                setNoteActionStatus("Saved securely to your private BLINKITA account.");
            } else {
                saveLocalNote(noteType, selectedDate, text);
                setNoteActionStatus("Saved in this browser. Sign in to sync personal notes across devices.");
            }
            if (noteType === "day") setDayNoteDraft(text);
            else setMoonNoteDraft(text);
        } catch (error) {
            setNoteActionError(error instanceof Error ? error.message : "This note could not be saved.");
        } finally {
            setSavingNote(false);
        }
    }

    async function clearPersonalNote(noteType) {
        setSavingNote(true);
        setNoteActionError("");
        setNoteActionStatus("");
        try {
            const session = await getSession().catch(() => null);
            if (session?.user?.id) {
                await PublicMultiverseCloud.deleteMyLivingTimeNote(noteType, selectedDate);
                setCloudNotes(current => {
                    const next = {
                        day: { ...(current?.day || {}) },
                        moon: { ...(current?.moon || {}) }
                    };
                    delete next[noteType][selectedDate];
                    return next;
                });
                setCloudNoteStatus("ready");
            } else {
                removeLocalNote(noteType, selectedDate);
            }
            if (noteType === "day") setDayNoteDraft("");
            else setMoonNoteDraft("");
            setNoteActionStatus(session?.user?.id ? "Your note was deleted from your private BLINKITA account." : "Your note was deleted from this browser.");
        } catch (error) {
            setNoteActionError(error instanceof Error ? error.message : "This note could not be deleted.");
        } finally {
            setSavingNote(false);
        }
    }

    function moveMonth(amount) {
        setVisibleMonth(current => shiftCalendarMonth(current.year, current.monthIndex, amount));
    }

    function selectDate(dateKey) {
        setNoteActionStatus("");
        setNoteActionError("");
        setSelectedDate(dateKey);
        const [year, month] = dateKey.split("-").map(Number);
        setVisibleMonth({ year, monthIndex: month - 1 });
    }

    return (
        <section className="living-time-calendar" aria-labelledby="living-time-calendar-title">
            <div className="living-time-section-heading">
                <span className="living-time-page-eyebrow">EXPLORE A DAY</span>
                <h2 id="living-time-calendar-title">BLINKITA Living Calendar</h2>
                <p>Select any date to explore its independent Tzolk'in signature, Sun constellation period, Moon phase and recorded planetary transitions.</p>
            </div>
            <div className="living-time-notes-import">
                <div>
                    <span className="living-time-card-label">PERSONAL NOTES · OPTIONAL IMPORT</span>
                    <h3>Bring your notes into Living Time</h3>
                    <p>Export your notes from the standalone BLINKITA 13 calendar, then select the JSON file here. Your original browser notes are not changed.</p>
                </div>
                <label className="living-time-import-file">
                    Select notes export
                    <input type="file" accept="application/json,.json" onChange={handleNotesFile} />
                </label>
                <p className="living-time-account-note-status">
                    {cloudNoteStatus === "ready" ? "Private account notes are connected." :
                        cloudNoteStatus === "signed-out" ? "Sign in to sync notes across devices. You can still keep them in this browser." :
                            cloudNoteStatus === "unavailable" ? "Account note storage is not available yet. Local notes remain available." :
                                "Checking private account note storage…"}
                </p>
                {importError && <p className="living-time-import-error" role="alert">{importError}</p>}
                {importStatus && <p className="living-time-import-status" role="status">{importStatus}</p>}
                {importPreview && (
                    <div className="living-time-import-preview">
                        <p><strong>Import preview</strong></p>
                        <p>{importPreview.parsed.day.length} day notes · {importPreview.parsed.moon.length} Moon notes</p>
                        <p>{importPreview.merged.summary.skippedDayConflicts + importPreview.merged.summary.skippedMoonConflicts} dates already have notes in this Creator profile and will be left unchanged.</p>
                        <p>Birth data and natal profiles are not included in this file.</p>
                        <button type="button" onClick={confirmNotesImport}>Import notes into this Creator profile</button>
                        <button type="button" className="living-time-import-cancel" onClick={() => setImportPreview(null)}>Cancel</button>
                    </div>
                )}
            </div>
            <div className="living-time-calendar-layout">
                <div className="living-time-calendar-browser">
                    <div className="living-time-calendar-toolbar">
                        <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
                        <h3>{formatMonth(visibleMonth.year, visibleMonth.monthIndex)}</h3>
                        <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">›</button>
                    </div>
                    <div className="living-time-calendar-grid" role="grid" aria-label={formatMonth(visibleMonth.year, visibleMonth.monthIndex)}>
                        {WEEKDAYS.map(day => <span className="living-time-calendar-weekday" key={day}>{day}</span>)}
                        {grid.map(cell => {
                            const selected = cell.dateKey === selectedDate;
                            const phases = getMoonPhasesForDate(moonPhases2027, cell.dateKey);
                            const periodForDay = getBlinkita13PeriodForDate(cell.dateKey);
                            const hasEvents = dateHasEvents(cell.dateKey);
                            return (
                                <button
                                    type="button"
                                    role="gridcell"
                                    key={cell.dateKey}
                                    className={[
                                        "living-time-calendar-day",
                                        cell.inCurrentMonth ? "" : "outside",
                                        selected ? "selected" : "",
                                        cell.dateKey === todayKey ? "today" : ""
                                    ].filter(Boolean).join(" ")}
                                    aria-pressed={selected}
                                    aria-label={`${cell.dateKey}${periodForDay ? `, Sun in ${periodForDay.name}` : ""}${phases.length ? `, ${phases.map(item => PHASE_LABELS[item.phase]).join(", ")}` : ""}`}
                                    onClick={() => selectDate(cell.dateKey)}
                                >
                                    <span>{cell.day}</span>
                                    <span className="living-time-calendar-markers" aria-hidden="true">
                                        {periodForDay && <i className="sun" />}
                                        {phases.length > 0 && <i className="moon" />}
                                        {hasEvents && <i className="event" />}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <div className="living-time-calendar-legend">
                        <span><i className="sun" /> Sun period</span>
                        <span><i className="moon" /> Moon phase</span>
                        <span><i className="event" /> Planetary transition</span>
                    </div>
                    <button className="living-time-calendar-today" type="button" onClick={() => selectDate(todayKey)}>Return to today</button>
                </div>
                <aside className="living-time-calendar-detail" aria-live="polite">
                    <span className="living-time-card-label">SELECTED DAY</span>
                    <h3>{formatSelectedDate(selectedDate)}</h3>
                    <div className="living-time-calendar-detail-card tzolkin">
                        <span className="living-time-card-label">TRADITIONAL TZOLK'IN</span>
                        <strong>{tzolkin.tone.number} {tzolkin.sign.classic}</strong>
                        <small>KIN {tzolkin.kin} · {tone?.meaning} · {tzolkin.sign.meaning}</small>
                    </div>
                    <div className="living-time-calendar-detail-card sky">
                        <span className="living-time-card-label">BLINKITA 13 · ACTUAL SKY</span>
                        {period ? (
                            <>
                                <strong>Sun in {period.name}</strong>
                                <small>{period.startDate} – {period.endDate}</small>
                                <small>Solar ingress: {formatSolarIngress(period.sunIngressUtc)} · Belize</small>
                            </>
                        ) : <strong>Outside the published 2027 BLINKITA 13 calendar edition</strong>}
                    </div>
                    <div className="living-time-calendar-detail-card moon">
                        <span className="living-time-card-label">MOON PHASE</span>
                        {moonPhases.length ? moonPhases.map(event => (
                            <p key={event.id}><strong>{PHASE_LABELS[event.phase]}</strong><small>{formatMoonPhaseTime(event, { timeZone: "America/Belize", locale: "en-US" })} · Belize</small></p>
                        )) : <small>No primary phase moment recorded for this date.</small>}
                    </div>
                    <div className="living-time-calendar-detail-card events">
                        <span className="living-time-card-label">PLANETARY CONSTELLATION TRANSITIONS</span>
                        {transitions.length ? transitions.map(event => (
                            <p key={event.id}>
                                <strong>{BODY_LABELS[event.body] || event.body}: {IAU_CONSTELLATION_NAMES[event.from] || event.from} → {IAU_CONSTELLATION_NAMES[event.to] || event.to}</strong>
                                <small>{formatAstronomicalEventTime(event, { timeZone: "America/Belize", locale: "en-US" })} · {event.direction}</small>
                            </p>
                        )) : <small>No recorded constellation transition on this date.</small>}
                    </div>
                    <div className="living-time-calendar-personal-notes">
                        <span className="living-time-card-label">YOUR PERSONAL NOTES</span>
                        <p className="living-time-note-intro">Keep a private reflection for this day or its Moon rhythm. Notes are limited to 2,000 characters.</p>
                        <label className="living-time-note-editor">
                            <span>Day note</span>
                            <textarea value={dayNoteDraft} maxLength={2000} rows={4} placeholder="What is alive for you today?" onChange={event => setDayNoteDraft(event.target.value)} />
                            <span className="living-time-note-count">{dayNoteDraft.length}/2,000</span>
                        </label>
                        <div className="living-time-note-actions">
                            <button type="button" disabled={savingNote || !dayNoteDraft.trim()} onClick={() => savePersonalNote("day", dayNoteDraft)}>Save day note</button>
                            <button type="button" className="secondary" disabled={savingNote || !selectedDayNote} onClick={() => clearPersonalNote("day")}>Clear</button>
                        </div>
                        <label className="living-time-note-editor">
                            <span>Moon note</span>
                            <textarea value={moonNoteDraft} maxLength={2000} rows={4} placeholder="Record your Moon observation or reflection…" onChange={event => setMoonNoteDraft(event.target.value)} />
                            <span className="living-time-note-count">{moonNoteDraft.length}/2,000</span>
                        </label>
                        <div className="living-time-note-actions">
                            <button type="button" disabled={savingNote || !moonNoteDraft.trim()} onClick={() => savePersonalNote("moon", moonNoteDraft)}>Save Moon note</button>
                            <button type="button" className="secondary" disabled={savingNote || !selectedMoonNote} onClick={() => clearPersonalNote("moon")}>Clear</button>
                        </div>
                        {noteActionError && <p className="living-time-import-error" role="alert">{noteActionError}</p>}
                        {noteActionStatus && <p className="living-time-import-status" role="status">{noteActionStatus}</p>}
                    </div>
                    <p className="living-time-calendar-note">When signed in, notes are saved to your private BLINKITA account. When signed out, notes stay in this browser. The standalone calendar's original notes remain unchanged.</p>
                </aside>
            </div>
        </section>
    );
}
