const DAY_MS = 24 * 60 * 60 * 1000;

function isDateKey(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

function dateKeyFromInput(value) {
    if (typeof value === "string") {
        return isDateKey(value) ? value : null;
    }

    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
        return null;
    }

    return [
        value.getUTCFullYear(),
        String(value.getUTCMonth() + 1).padStart(2, "0"),
        String(value.getUTCDate()).padStart(2, "0")
    ].join("-");
}

function freezePeriod(period) {
    return Object.freeze(period);
}

/**
 * BLINKITA 13 calendar periods are inclusive Belize calendar dates.
 * Exact solar ingress instants are retained separately in UTC.
 * The displayed date boundary is intentionally not treated as the
 * astronomical instant of ingress.
 */
const periods = [
    freezePeriod({ id: "sagittarius-2027", name: "Sagittarius", displayName: "Strelec", constellationId: "Sgr", slug: "strelec", startDate: "2026-12-18", endDate: "2027-01-19", sunIngressUtc: "2026-12-18T13:11Z", previousConstellationId: "Oph" }),
    freezePeriod({ id: "capricorn-2027", name: "Capricornus", displayName: "Kozorog", constellationId: "Cap", slug: "kozorog", startDate: "2027-01-20", endDate: "2027-02-15", sunIngressUtc: "2027-01-20T08:30Z", previousConstellationId: "Sgr" }),
    freezePeriod({ id: "aquarius-2027", name: "Aquarius", displayName: "Vodnar", constellationId: "Aqr", slug: "vodnar", startDate: "2027-02-16", endDate: "2027-03-11", sunIngressUtc: "2027-02-16T18:57Z", previousConstellationId: "Cap" }),
    freezePeriod({ id: "pisces-2027", name: "Pisces", displayName: "Ribi", constellationId: "Psc", slug: "ribi", startDate: "2027-03-12", endDate: "2027-04-18", sunIngressUtc: "2027-03-12T19:59Z", previousConstellationId: "Aqr" }),
    freezePeriod({ id: "aries-2027", name: "Aries", displayName: "Oven", constellationId: "Ari", slug: "oven", startDate: "2027-04-19", endDate: "2027-05-13", sunIngressUtc: "2027-04-19T08:28Z", previousConstellationId: "Psc" }),
    freezePeriod({ id: "taurus-2027", name: "Taurus", displayName: "Bik", constellationId: "Tau", slug: "bik", startDate: "2027-05-14", endDate: "2027-06-20", sunIngressUtc: "2027-05-14T19:53Z", previousConstellationId: "Ari" }),
    freezePeriod({ id: "gemini-2027", name: "Gemini", displayName: "Dvojčka", constellationId: "Gem", slug: "dvojcka", startDate: "2027-06-21", endDate: "2027-07-20", sunIngressUtc: "2027-06-22T03:28Z", previousConstellationId: "Tau" }),
    freezePeriod({ id: "cancer-2027", name: "Cancer", displayName: "Rak", constellationId: "Cnc", slug: "rak", startDate: "2027-07-21", endDate: "2027-08-10", sunIngressUtc: "2027-07-21T08:17Z", previousConstellationId: "Gem" }),
    freezePeriod({ id: "leo-2027", name: "Leo", displayName: "Lev", constellationId: "Leo", slug: "lev", startDate: "2027-08-11", endDate: "2027-09-16", sunIngressUtc: "2027-08-11T07:30Z", previousConstellationId: "Cnc" }),
    freezePeriod({ id: "virgo-2027", name: "Virgo", displayName: "Devica", constellationId: "Vir", slug: "devica", startDate: "2027-09-17", endDate: "2027-10-30", sunIngressUtc: "2027-09-17T08:32Z", previousConstellationId: "Leo" }),
    freezePeriod({ id: "libra-2027", name: "Libra", displayName: "Tehtnica", constellationId: "Lib", slug: "tehtnica", startDate: "2027-10-31", endDate: "2027-11-22", sunIngressUtc: "2027-10-31T20:49Z", previousConstellationId: "Vir" }),
    freezePeriod({ id: "scorpius-2027", name: "Scorpius", displayName: "Škorpijon", constellationId: "Sco", slug: "skorpijon", startDate: "2027-11-23", endDate: "2027-11-29", sunIngressUtc: "2027-11-23T23:49Z", previousConstellationId: "Lib" }),
    freezePeriod({ id: "ophiuchus-2027", name: "Ophiuchus", displayName: "Kačenosec", constellationId: "Oph", slug: "ophiuchus", startDate: "2027-11-30", endDate: "2027-12-17", sunIngressUtc: "2027-11-30T11:45Z", previousConstellationId: "Sco" })
];

export const BLINKITA_13_CALENDAR = Object.freeze({
    id: "blinkita-13-actual-sky",
    version: "2027.1",
    timeZone: "America/Belize",
    periodStart: "2026-12-18",
    periodEnd: "2027-12-17",
    periodBoundary: "inclusive-local-calendar-dates",
    source: "BLINKITA 13 calendar period table aligned to JPL Horizons solar constellation ingresses",
    periods: Object.freeze(periods)
});

export function getBlinkita13PeriodForDate(value, calendar = BLINKITA_13_CALENDAR) {
    const dateKey = dateKeyFromInput(value);
    if (!dateKey) return null;

    return calendar.periods.find(period =>
        dateKey >= period.startDate && dateKey <= period.endDate
    ) || null;
}

export function getBlinkita13PeriodDayCount(period) {
    if (!period || !isDateKey(period.startDate) || !isDateKey(period.endDate)) {
        return 0;
    }

    const [startYear, startMonth, startDay] = period.startDate.split("-").map(Number);
    const [endYear, endMonth, endDay] = period.endDate.split("-").map(Number);
    const start = Date.UTC(startYear, startMonth - 1, startDay);
    const end = Date.UTC(endYear, endMonth - 1, endDay);

    return end < start ? 0 : Math.floor((end - start) / DAY_MS) + 1;
}

export function validateBlinkita13Calendar(calendar = BLINKITA_13_CALENDAR) {
    const errors = [];

    if (!calendar || !Array.isArray(calendar.periods)) {
        return { valid: false, errors: ["Calendar periods are missing."] };
    }

    if (calendar.periods.length !== 13) {
        errors.push(`Expected 13 periods; received ${calendar.periods.length}.`);
    }

    calendar.periods.forEach((period, index) => {
        if (!isDateKey(period.startDate) || !isDateKey(period.endDate)) {
            errors.push(`Period ${index + 1} has an invalid date boundary.`);
            return;
        }

        if (period.endDate < period.startDate) {
            errors.push(`Period ${period.id} ends before it starts.`);
        }

        if (!period.id || !period.constellationId || !period.sunIngressUtc) {
            errors.push(`Period ${index + 1} is missing its astronomical identity.`);
        } else {
            const ingress = new Date(period.sunIngressUtc);
            const localParts = Number.isNaN(ingress.getTime())
                ? null
                : new Intl.DateTimeFormat("en-CA", {
                    timeZone: calendar.timeZone,
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit"
                }).formatToParts(ingress);
            const local = localParts
                ? Object.fromEntries(localParts.map(part => [part.type, part.value]))
                : null;
            const ingressDate = local ? `${local.year}-${local.month}-${local.day}` : null;

            if (ingressDate !== period.startDate) {
                errors.push(`Period ${period.id} does not begin on its Sun-ingress date in ${calendar.timeZone}.`);
            }
        }

        if (index > 0) {
            const previous = calendar.periods[index - 1];
            const [year, month, day] = previous.endDate.split("-").map(Number);
            const expectedStart = new Date(Date.UTC(year, month - 1, day) + DAY_MS);
            const expectedKey = [
                expectedStart.getUTCFullYear(),
                String(expectedStart.getUTCMonth() + 1).padStart(2, "0"),
                String(expectedStart.getUTCDate()).padStart(2, "0")
            ].join("-");

            if (period.startDate !== expectedKey) {
                errors.push(`Period ${period.id} is not contiguous with ${previous.id}.`);
            }
        }
    });

    if (calendar.periods[0]?.startDate !== calendar.periodStart) {
        errors.push("The first period does not match the calendar coverage start.");
    }

    if (calendar.periods.at(-1)?.endDate !== calendar.periodEnd) {
        errors.push("The last period does not match the calendar coverage end.");
    }

    return { valid: errors.length === 0, errors };
}
