import { getWorldState } from "../../core/state/WorldState";
import {
    calculateLivingTime,
    calculateTzolkin
} from "../../core/tzolkin/TzolkinCalculator.js";
import { tzolkinTones } from "../../core/tzolkin/TzolkinData.js";
import {
    BLINKITA_13_CALENDAR,
    getBlinkita13PeriodForDate
} from "../../core/time/astronomy/Blinkita13Calendar.js";
import {
    formatAstronomicalEventTime,
    getUpcomingAstronomicalEvents
} from "../../core/time/astronomy/AstronomicalEvents.js";
import planetaryEvents2027 from "../../core/time/astronomy/data/planetary-events-2027.json";
import { getPlanetaryConstellationSnapshot } from "../../core/time/astronomy/AstronomicalTimeline.js";
import moonPhases2027 from "../../core/time/astronomy/data/moon-phases-2027.json";
import {
    formatMoonPhaseTime,
    getUpcomingMoonPhases
} from "../../core/time/astronomy/MoonPhases.js";
import "./BlinkitaLivingTime.css";

function getBelizeDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Belize",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return new Date(Date.UTC(
        Number(values.year),
        Number(values.month) - 1,
        Number(values.day)
    ));
}

function formatCalendarDate(dateKey) {
    return new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        year: "numeric"
    }).format(new Date(`${dateKey}T00:00:00Z`));
}

function formatIngress(utc) {
    return new Intl.DateTimeFormat("en-US", {
        timeZone: BLINKITA_13_CALENDAR.timeZone,
        dateStyle: "long",
        timeStyle: "short"
    }).format(new Date(utc));
}

const planetaryBodyLabels = {
    sun: "Sun",
    moon: "Moon",
    mercury: "Mercury",
    venus: "Venus",
    mars: "Mars",
    jupiter: "Jupiter",
    saturn: "Saturn",
    uranus: "Uranus",
    neptune: "Neptune",
    pluto: "Pluto"
};

const planetaryBodyGlyphs = {
    sun: "☉",
    moon: "☽",
    mercury: "☿",
    venus: "♀",
    mars: "♂",
    jupiter: "♃",
    saturn: "♄",
    uranus: "♅",
    neptune: "♆",
    pluto: "♇"
};

const moonPhaseLabels = {
    new: "New Moon",
    first_quarter: "First Quarter",
    full: "Full Moon",
    last_quarter: "Last Quarter"
};

const constellationNames = {
    Aqr: "Aquarius",
    Ari: "Aries",
    Cap: "Capricornus",
    Cnc: "Cancer",
    Gem: "Gemini",
    Leo: "Leo",
    Lib: "Libra",
    Oph: "Ophiuchus",
    Psc: "Pisces",
    Sco: "Scorpius",
    Sgr: "Sagittarius",
    Tau: "Taurus",
    Vir: "Virgo",
    Sex: "Sextans"
};

export default function BlinkitaLivingTime() {
    const today = getBelizeDate();
    const currentPeriod = getBlinkita13PeriodForDate(today);
    const currentPeriodIndex = BLINKITA_13_CALENDAR.periods.findIndex(
        period => period.id === currentPeriod?.id
    );
    const nextPeriod = currentPeriodIndex >= 0
        ? BLINKITA_13_CALENDAR.periods[currentPeriodIndex + 1] || null
        : null;
    const currentInstant = new Date();
    const currentPlanetaryPositions = getPlanetaryConstellationSnapshot(
        planetaryEvents2027,
        currentInstant
    );
    const upcomingEvents = getUpcomingAstronomicalEvents(
        planetaryEvents2027,
        currentInstant,
        5
    );
    const upcomingMoonPhases = getUpcomingMoonPhases(moonPhases2027, currentInstant, 4);
    const todayTzolkin = calculateTzolkin(today);
    const birthMatrix = getWorldState()?.creator?.identity?.birthMatrix || null;
    const personalTime = calculateLivingTime(birthMatrix, todayTzolkin);
    const tone = tzolkinTones.find(item => item.number === todayTzolkin.tone.number);
    const dateLabel = new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    }).format(today);

    return (
        <main className="blinkita-living-time">
            <header className="living-time-page-header">
                <span className="living-time-page-eyebrow">BLINKITA OS™ · TIME</span>
                <h1>LIVING TIME</h1>
                <p>
                    Explore time through independent systems of observation:
                    the living sky above us and the traditional cycles that
                    have been counted across generations.
                </p>
            </header>

            <section className="living-time-today" aria-labelledby="living-time-today-title">
                <div className="living-time-section-heading">
                    <span className="living-time-page-eyebrow">TODAY IN THE TZOLK'IN</span>
                    <h2 id="living-time-today-title">{dateLabel}</h2>
                    <p>The traditional 260-day count, calculated independently from the astronomical calendar.</p>
                </div>
                <div className="living-time-day-grid">
                    <article className="living-time-day-card">
                        <span className="living-time-card-label">TODAY'S DAY SIGNATURE</span>
                        <strong className="living-time-signature">
                            {todayTzolkin.tone.number} {todayTzolkin.sign.classic}
                        </strong>
                        <span className="living-time-kin">KIN {todayTzolkin.kin}</span>
                        <p>{tone?.meaning} · {todayTzolkin.sign.meaning}</p>
                        <small>{tone?.purpose}</small>
                    </article>
                    <article className="living-time-day-card personal">
                        <span className="living-time-card-label">MY LIVING TIME</span>
                        {personalTime ? (
                            <>
                                <strong className="living-time-signature">
                                    {personalTime.tone} {personalTime.sign.classic}
                                </strong>
                                <span className="living-time-kin">KIN {personalTime.kin}</span>
                                <p>
                                    {tzolkinTones.find(item => item.number === personalTime.tone)?.meaning}
                                    {" · "}
                                    {personalTime.sign.meaning}
                                </p>
                                <small>Your personal daily combination, based on your saved Birth Matrix.</small>
                            </>
                        ) : (
                            <>
                                <strong className="living-time-signature">Your Birth Matrix</strong>
                                <p>Calculate or complete your Creator Birth Matrix to see your personal Living Time.</p>
                                <a href="/world/creator">Open Creator Space <span aria-hidden="true">↗</span></a>
                            </>
                        )}
                    </article>
                </div>
            </section>

            <section className="living-time-astronomy" aria-labelledby="living-time-astronomy-title">
                <div className="living-time-section-heading">
                    <span className="living-time-page-eyebrow">BLINKITA 13 · ACTUAL-SKY CALENDAR</span>
                    <h2 id="living-time-astronomy-title">The Sun's current constellation</h2>
                    <p>
                        Calendar periods follow the Sun's passage through the 13 ecliptic
                        constellations. Exact ingress instants are kept in UTC and displayed
                        in Belize local time.
                    </p>
                </div>
                <div className="living-time-astronomy-current">
                    {currentPeriod ? (
                        <>
                            <div>
                                <span className="living-time-card-label">SUN CURRENTLY IN</span>
                                <strong>{currentPeriod.name}</strong>
                                <small>
                                    {formatCalendarDate(currentPeriod.startDate)}
                                    {" – "}
                                    {formatCalendarDate(currentPeriod.endDate)}
                                </small>
                            </div>
                            {nextPeriod ? (
                                <div className="living-time-next-ingress">
                                    <span className="living-time-card-label">NEXT SOLAR TRANSITION</span>
                                    <strong>{nextPeriod.name}</strong>
                                    <small>{formatIngress(nextPeriod.sunIngressUtc)} · Belize</small>
                                </div>
                            ) : (
                                <div className="living-time-next-ingress">
                                    <span className="living-time-card-label">CALENDAR COVERAGE</span>
                                    <strong>2026–2027</strong>
                                    <small>The next annual cycle will be added as its ephemeris is verified.</small>
                                </div>
                            )}
                        </>
                    ) : (
                        <div>
                            <span className="living-time-card-label">2027 CALENDAR COVERAGE</span>
                            <strong>December 18, 2026 – December 17, 2027</strong>
                            <small>The current date is outside this published calendar edition.</small>
                        </div>
                    )}
                </div>
                <div className="living-time-period-grid">
                    {BLINKITA_13_CALENDAR.periods.map(period => (
                        <article
                            className={period.id === currentPeriod?.id
                                ? "living-time-period-card current"
                                : "living-time-period-card"}
                            key={period.id}
                        >
                            <span>{period.constellationId}</span>
                            <strong>{period.name}</strong>
                            <small>
                                {formatCalendarDate(period.startDate)}
                                {" – "}
                                {formatCalendarDate(period.endDate)}
                            </small>
                        </article>
                    ))}
                </div>
                <p className="living-time-data-note">
                    Period dates are inclusive Belize calendar dates. The exact astronomical
                    ingress can occur during that date and is preserved separately as a UTC instant.
                </p>
                <div className="living-time-current-planetary-positions">
                    <div className="living-time-section-heading">
                        <span className="living-time-page-eyebrow">JPL HORIZONS · IAU CONSTELLATION BOUNDARIES</span>
                        <h3>Planetary constellations</h3>
                        <p>
                            Reconstructed from the initial JPL positions and verified constellation
                            crossings in this calendar edition. This is a dated ephemeris snapshot,
                            not a live telescope feed.
                        </p>
                    </div>
                    {currentPlanetaryPositions.length ? (
                        <div className="living-time-planet-position-grid">
                            {currentPlanetaryPositions.map(position => (
                                <article className="living-time-planet-position-card" key={position.body}>
                                    <span className="living-time-planet-glyph" aria-hidden="true">
                                        {planetaryBodyGlyphs[position.body]}
                                    </span>
                                    <span className="living-time-card-label">
                                        {planetaryBodyLabels[position.body]}
                                    </span>
                                    <strong>
                                        {constellationNames[position.constellation] || position.constellation}
                                    </strong>
                                    <small>As of {formatIngress(position.asOfUtc)} · Belize</small>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="living-time-data-note">
                            The selected date is outside the verified planetary ephemeris coverage.
                        </p>
                    )}
                </div>
                <div className="living-time-upcoming-events living-time-moon-phases">
                    <div className="living-time-section-heading">
                        <span className="living-time-page-eyebrow">USNO · ASTRONOMICAL APPLICATIONS DEPARTMENT</span>
                        <h3>Upcoming Moon phases</h3>
                        <p>All four primary phase moments, shown in Belize local time.</p>
                    </div>
                    {upcomingMoonPhases.length ? (
                        <div className="living-time-event-list">
                            {upcomingMoonPhases.map(event => (
                                <article className="living-time-event-card" key={event.id}>
                                    <div>
                                        <span>{moonPhaseLabels[event.phase].toUpperCase()}</span>
                                        <strong>{moonPhaseLabels[event.phase]}</strong>
                                    </div>
                                    <time dateTime={event.utc}>
                                        {formatMoonPhaseTime(event, {
                                            timeZone: "America/Belize",
                                            locale: "en-US"
                                        })}
                                    </time>
                                    <small>Belize · UTC−6</small>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="living-time-data-note">
                            No further Moon phase events are available in this calendar edition.
                        </p>
                    )}
                    <p className="living-time-data-note">
                        New/full phase times preserve the standalone BLINKITA 13 calendar values. All four
                        primary phases are cross-checked against the official USNO 2027 table.
                    </p>
                </div>
                <div className="living-time-upcoming-events">
                    <div className="living-time-section-heading">
                        <span className="living-time-page-eyebrow">JPL HORIZONS · IAU CONSTELLATION BOUNDARIES</span>
                        <h3>Upcoming celestial transitions</h3>
                        <p>Verified event instants, displayed in Belize local time.</p>
                    </div>
                    {upcomingEvents.length ? (
                        <div className="living-time-event-list">
                            {upcomingEvents.map(event => (
                                <article className="living-time-event-card" key={event.id}>
                                    <div>
                                        <span>{event.bodyName}</span>
                                        <strong>
                                            {constellationNames[event.from] || event.from}
                                            {" → "}
                                            {constellationNames[event.to] || event.to}
                                        </strong>
                                    </div>
                                    <time dateTime={event.utc}>
                                        {formatAstronomicalEventTime(event, {
                                            timeZone: BLINKITA_13_CALENDAR.timeZone,
                                            locale: "en-US"
                                        })}
                                    </time>
                                    <small>
                                        {event.direction === "retrograde" ? "Retrograde" : "Direct"}
                                    </small>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="living-time-data-note">
                            No further transitions are available in this calendar edition.
                        </p>
                    )}
                </div>
            </section>

            <section className="living-time-systems" aria-labelledby="living-time-systems-title">
                <div className="living-time-section-heading">
                    <span className="living-time-page-eyebrow">TWO INDEPENDENT SYSTEMS</span>
                    <h2 id="living-time-systems-title">One living sky. Distinct ways of reading time.</h2>
                    <p>
                        These systems can be explored side by side. Their calculations,
                        reference points and traditions remain distinct.
                    </p>
                </div>
                <div className="living-time-system-grid">
                    <article className="living-time-system-card sky">
                        <span className="living-time-system-symbol" aria-hidden="true">✧</span>
                        <span className="living-time-card-label">ASTRONOMICAL SKY</span>
                        <h3>BLINKITA 13 · Actual-Sky Calendar</h3>
                        <p>
                            Follow the Sun through the 13 constellations of the ecliptic,
                            including Ophiuchus. Each constellation has its own actual
                            boundaries and duration, rather than an equal 30-degree division.
                        </p>
                        <ul>
                            <li>13 ecliptic constellations</li>
                            <li>Sun's annual path and constellation periods</li>
                            <li>Planetary transitions based on astronomical positions</li>
                            <li>Moon phases, sky maps and personal day notes</li>
                        </ul>
                        <div className="living-time-system-status">
                            Independent calendar project · integration planned
                        </div>
                    </article>
                    <article className="living-time-system-card tzolkin">
                        <span className="living-time-system-symbol" aria-hidden="true">◉</span>
                        <span className="living-time-card-label">TRADITIONAL MAYA COUNT</span>
                        <h3>Tzolk'in · 260-Day Cycle</h3>
                        <p>
                            Follow the traditional sequence created by the combination
                            of 13 numbers and 20 day signs. Its cycle continues on its
                            own rhythm, independently of the Sun's passage through constellations.
                        </p>
                        <ul>
                            <li>13 numbers and 20 day signs</li>
                            <li>260 unique day combinations</li>
                            <li>Birth Matrix and personal Living Time</li>
                            <li>Daily signatures and connected memories</li>
                        </ul>
                        <div className="living-time-system-status">
                            Native BLINKITA OS calculation engine
                        </div>
                    </article>
                </div>
            </section>

            <p className="living-time-foundation-note">
                <strong>Integration principle:</strong> BLINKITA OS will connect these
                systems without blending their rules. The original BLINKITA 13 calendar
                remains the source for its astronomical calendar experience and data;
                the native Tzolk'in engine remains responsible for the traditional
                260-day calculation.
            </p>
        </main>
    );
}
