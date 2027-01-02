const DAY_MS = 86400000;

export function isCalendarDateKey(value) {
    if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

export function toCalendarDateKey(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    return [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, "0"),
        String(date.getUTCDate()).padStart(2, "0")
    ].join("-");
}

export function getCalendarMonthGrid(year, monthIndex) {
    if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
        return [];
    }
    const first = new Date(Date.UTC(year, monthIndex, 1));
    const offset = first.getUTCDay();
    const start = Date.UTC(year, monthIndex, 1 - offset);
    return Array.from({ length: 42 }, (_, index) => {
        const date = new Date(start + index * DAY_MS);
        return Object.freeze({
            date,
            dateKey: toCalendarDateKey(date),
            day: date.getUTCDate(),
            inCurrentMonth: date.getUTCMonth() === monthIndex && date.getUTCFullYear() === year
        });
    });
}

export function shiftCalendarMonth(year, monthIndex, amount) {
    if (![year, monthIndex, amount].every(Number.isInteger)) return null;
    const date = new Date(Date.UTC(year, monthIndex + amount, 1));
    return { year: date.getUTCFullYear(), monthIndex: date.getUTCMonth() };
}
