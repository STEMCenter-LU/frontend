import "server-only";
import data from "@/model/data/electives.json";

// elective model => Lakehead's breadth elective lists (Type A–E) from the undergraduate calendar
// a fixed bank, not a backend call; rebuild it each year with `node scripts/fetch-electives.mjs`
// server-only: ~2,400 courses, too big to ship to the browser

const code = (course) => `${course.subject} ${course.number}`;
const key = (courseCode) => courseCode.trim().replace(/\s+/g, " ").toLowerCase();

// "anthropology 1032" => ["B", "C"], built once
const typesByCode = new Map();
for (const type of data.types) {
    for (const course of type.courses) {
        const k = key(code(course));
        if (!typesByCode.has(k)) typesByCode.set(k, new Set());
        typesByCode.get(k).add(type.id);
    }
}

export const Elective = {
    // e.g. "Lakehead 2026-2027", plus where and when the lists were copied from
    calendar() {
        return { name: data.calendar, source: data.source, retrieved: data.retrieved };
    },

    // [{ id: "A", name: "Humanities", description }], without the course lists
    types() {
        return data.types.map(({ id, name, description }) => ({ id, name, description }));
    },

    // courses that count as Type `id` ("A"–"E"), each { subject, number, title, code }
    findByType(id) {
        const type = data.types.find((t) => t.id === String(id).toUpperCase());
        return type ? type.courses.map((course) => ({ ...course, code: code(course) })) : [];
    },

    // a course can count for more than one type, e.g. "Anthropology 1032" => ["B", "C"]
    typesOf(courseCode) {
        return [...(typesByCode.get(key(courseCode)) ?? [])];
    },
};
