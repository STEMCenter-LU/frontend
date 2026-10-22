import "server-only";
import data from "@/model/data/electives.json";

const code = (course) => `${course.subject} ${course.number}`;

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
        const wanted = courseCode.trim().replace(/\s+/g, " ").toLowerCase();
        return data.types.filter((t) => t.courses.some((c) => code(c).toLowerCase() === wanted)).map((t) => t.id);
    },
};
