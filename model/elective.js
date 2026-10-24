import "server-only";
import data from "@/model/data/electives.json";

const code = (course) => `${course.subject} ${course.number}`;
const key = (courseCode) => courseCode.trim().replace(/\s+/g, " ").toLowerCase();

const typesByCode = new Map();
for (const type of data.types) {
    for (const course of type.courses) {
        const k = key(code(course));
        if (!typesByCode.has(k)) typesByCode.set(k, new Set());
        typesByCode.get(k).add(type.id);
    }
}

export const Elective = {
    calendar() {
        return { name: data.calendar, source: data.source, retrieved: data.retrieved };
    },

    types() {
        return data.types.map(({ id, name, description }) => ({ id, name, description }));
    },

    findByType(id) {
        const type = data.types.find((t) => t.id === String(id).toUpperCase());
        return type ? type.courses.map((course) => ({ ...course, code: code(course) })) : [];
    },

    typesOf(courseCode) {
        return [...(typesByCode.get(key(courseCode)) ?? [])];
    },
};
