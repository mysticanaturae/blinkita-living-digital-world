import { useMemo, useState } from "react";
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
    return planetaryEvents2027.events.some(event => {
        const instant = new Date(event.utc);
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Belize", year: "numeric", month: "2-digit", day: "2-digit"
        }).formatToParts(instant);
        const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
        return `${value.year}-${value.month}-${value.day}` === dateKey;
    });
}

export default function LivingTimeCalendar() {
    const todayKey = localTodayKey();
    const [selectedDate, setSelectedDate] = useState(todayKey);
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

    function moveMonth(amount) {
        setVisibleMonth(current => shiftCalendarMonth(current.year, current.monthIndex, amount));
    }

    function selectDate(dateKey) {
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
                                <small>Solar ingress: {formatAstronomicalEventTime({
                                    body: "sun", bodyName: "Sun", utc: period.sunIngressUtc,
                                    from: period.previousConstellationId, to: period.constellationId,
                                    direction: "direct", id: period.id
                                }, { timeZone: "America/Belize", locale: "en-US" })}</small>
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
                    <p className="living-time-calendar-note">Personal notes are not yet connected. Existing notes in the standalone calendar remain untouched; importing or syncing them will require your explicit choice.</p>
                </aside>
            </div>
        </section>
    );
}
