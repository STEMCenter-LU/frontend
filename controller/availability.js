
export const WEEKDAYS = [
    { day: "monday", label: "Monday", short: "Mon" },
    { day: "tuesday", label: "Tuesday", short: "Tue" },
    { day: "wednesday", label: "Wednesday", short: "Wed" },
    { day: "thursday", label: "Thursday", short: "Thu" },
    { day: "friday", label: "Friday", short: "Fri" },
    { day: "saturday", label: "Saturday", short: "Sat" },
    { day: "sunday", label: "Sunday", short: "Sun" },
];
export const DAY_END = 1440;
const MAX_SLOTS = 12;
const STEP = 30;

export function normalizeWeek(week) {
    const byDay = new Map((Array.isArray(week) ? week : []).map((entry) => [entry?.day, entry?.slots ?? []]));
    return WEEKDAYS.map(({ day }) => ({
        day,
        slots: (byDay.get(day) ?? [])
            .map((slot) => ({ start: Number(slot.start), end: Number(slot.end) }))
            .sort((a, b) => a.start - b.start),
    }));
}

export function timeOptions() {
    return Array.from({ length: DAY_END / STEP + 1 }, (_, i) => ({ value: i * STEP, label: formatTime(i * STEP) }));
}

export function formatTime(minutes) {
    if (minutes === DAY_END) return "midnight";
    const hours = Math.floor(minutes / 60);
    const mins = String(minutes % 60).padStart(2, "0");
    return `${hours % 12 || 12}:${mins} ${hours < 12 ? "am" : "pm"}`;
}

export function describeSlots(slots) {
    if (!slots.length) return "Not available";
    if (slots.length === 1 && slots[0].start === 0 && slots[0].end === DAY_END) return "All day";
    return slots.map((slot) => `${formatTime(slot.start)} – ${formatTime(slot.end)}`).join(", ");
}

export function nextSlot(slots) {
    if (!slots.length) return { start: 540, end: 1020 };
    const start = Math.max(...slots.map((slot) => slot.end));
    if (start >= DAY_END) return null;
    return { start, end: Math.min(start + 60, DAY_END) };
}

export function checkWeek(week) {
    const errors = {};
    const clean = normalizeWeek(week);
    for (const { day, slots } of clean) {
        const label = WEEKDAYS.find((d) => d.day === day).label;
        if (slots.length > MAX_SLOTS) errors[day] = `${label} can have up to ${MAX_SLOTS} times.`;
        else if (slots.some(({ start, end }) => !inDay(start) || !inDay(end))) errors[day] = `${label}'s times must be between midnight and midnight.`;
        else if (slots.some(({ start, end }) => end <= start)) errors[day] = `On ${label}, each time has to end after it starts.`;
        else if (slots.some((slot, i) => i > 0 && slot.start < slots[i - 1].end)) errors[day] = `${label} has times that overlap.`;
    }
    return { week: clean, errors };
}

function inDay(minutes) {
    return Number.isInteger(minutes) && minutes >= 0 && minutes <= DAY_END && minutes % 15 === 0;
}
