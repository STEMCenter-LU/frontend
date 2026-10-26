import "server-only";

const SCHOOLS = [{ id: "lakehead-university", name: "Lakehead University", domains: ["lakeheadu.ca"] }];

export const School = {
    all() {
        return SCHOOLS;
    },

    findById(id) {
        return SCHOOLS.find((school) => school.id === id) ?? null;
    },

    findByEmail(email) {
        const domain = String(email ?? "").split("@").pop().trim().toLowerCase();
        return SCHOOLS.find((school) => school.domains.includes(domain)) ?? null;
    },
};
